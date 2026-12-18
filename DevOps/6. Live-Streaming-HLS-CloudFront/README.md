# Highly Scalable Live Streaming Backend (OBS ➔ RTMP ➔ HLS ➔ S3 ➔ CloudFront)

Is guide mein hum **100% Backend-Only** (no frontend!) **Highly Scalable Live Streaming Application** banayenge. Students is `.md` file se **direct copy-paste** karke poora project khud bana sakte hain.

> **Architecture Goal:**  
> Ek **OBS Studio** stream ko **RTMP** par receive karna, usse **HLS (`.m3u8` + `.ts`)** mein convert karna, **Amazon S3** par upload karna, aur **Amazon CloudFront CDN** ke through poori duniya mein lakhs of viewers ko serve karna — bina hamare backend server par load daale!

---

## 1. Architecture Diagram & Why It Scales

```text
[ Broadcaster: OBS Studio ]
           │
           │  RTMP (Port 1935)
           │  rtmp://<EC2-PUBLIC-IP>:1935/live/demo
           ▼
┌──────────────────────────────────────────────────────────┐
│  EC2 Backend Server (Ubuntu + Node.js + FFmpeg)          │
│                                                          │
│  1. Node-Media-Server (:1935) ──► Receives RTMP stream   │
│  2. FFmpeg Transcoder         ──► Cuts into HLS chunks:  │
│                                   • index.m3u8 (Playlist)│
│                                   • segment_00001.ts     │
│                                   • segment_00002.ts     │
│  3. S3 Watcher (Chokidar)     ──► Uploads chunks to S3   │
│  4. Express API (:3000)       ──► /health & /streams     │
└──────────────────────────┬───────────────────────────────┘
                           │
                           │  AWS SDK (PutObject)
                           ▼
┌──────────────────────────────────────────────────────────┐
│  Amazon S3 Bucket (Origin Storage)                       │
│  s3://my-live-streaming-hls-bucket/hls/demo/             │
│    ├── index.m3u8        (Cache-Control: max-age=1)      │
│    ├── segment_00001.ts  (Cache-Control: max-age=31536000)│
│    └── segment_00002.ts                                  │
└──────────────────────────┬───────────────────────────────┘
                           │
                           │  Origin Access Control (OAC)
                           ▼
┌──────────────────────────────────────────────────────────┐
│  Amazon CloudFront (Global CDN - 600+ Edge Locations)    │
│  https://d123456abcdef.cloudfront.net/hls/demo/index.m3u8│
└──────┬───────────────────────┬───────────────────┬───────┘
       │                       │                   │
       ▼                       ▼                   ▼
  [ Viewer: India ]      [ Viewer: USA ]     [ Viewer: Europe ]
  (VLC / curl / Mobile)  (VLC / curl)        (VLC / curl)
```

### Yeh Architecture "Highly Scalable" Kyun Hai?
- **Viewer traffic EC2 par nahi aata!** Chahe 10 log dekhein ya **1,000,000 log**, saare viewers **CloudFront Edge Locations** se `.ts` aur `.m3u8` download karte hain.
- **EC2 sirf 1 stream handle karta hai** (OBS se lena aur S3 par bhejna).
- **Caching Magic:**
  - `.ts` video chunks kabhi change nahi hote (immutable), isliye CloudFront unhe **1 year** tak cache karta hai.
  - `.m3u8` playlist har 2 second me update hoti hai, isliye uspar `max-age=1` / `no-cache` lagaya jata hai taaki viewers ko hamesha latest chunk mile.

---

## 2. HLS (HTTP Live Streaming) Kaise Kaam Karta Hai? (Class Demo Concept)

OBS **RTMP** protocol use karta hai (low-latency push), lekin browsers/mobile/CDN **RTMP** ko scale nahi kar sakte. Isliye hum **HLS** use karte hain:

1. **FFmpeg** aapki live video ko **2-2 second ke chhote `.ts` (Transport Stream) files** me kaat deta hai:
   - `segment_00001.ts` (0s – 2s)
   - `segment_00002.ts` (2s – 4s)
   - `segment_00003.ts` (4s – 6s)
2. Saath hi ek text file **`index.m3u8`** (Playlist / Manifest) banti hai jo batati hai ki abhi kaun-kaun se chunks live hain:
   ```m3u8
   #EXTM3U
   #EXT-X-VERSION:3
   #EXT-X-TARGETDURATION:2
   #EXT-X-MEDIA-SEQUENCE:4
   #EXTINF:2.000000,
   segment_00004.ts
   #EXTINF:2.000000,
   segment_00005.ts
   ```
3. Viewer ka player (VLC / Browser) har 2 second me `index.m3u8` padhta hai aur naya `.ts` chunk download karke play karta hai!

---

## 3. Phase 1: Backend Project Setup (100% Copy-Paste)

> **Prerequisites (Local ya EC2 Ubuntu par):**
> - **Node.js v20+** (`node -v`)
> - **FFmpeg** (`ffmpeg -version`)
>   - **Ubuntu/EC2:** `sudo apt update && sudo apt install -y ffmpeg`
>   - **Windows:** `winget install Gyan.FFmpeg` (install ke baad terminal restart karein)

### Step 1: Folder & `package.json` Banayein

Apne terminal me yeh commands run karein:

```bash
mkdir live-streaming-backend
cd live-streaming-backend
mkdir src
```

Ab **`package.json`** file banayein aur yeh paste karein:

```json
{
  "name": "live-streaming-hls-backend",
  "version": "1.0.0",
  "description": "Highly scalable RTMP to HLS live streaming backend with S3 and CloudFront distribution",
  "main": "src/server.js",
  "type": "module",
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js"
  },
  "dependencies": {
    "@aws-sdk/client-s3": "^3.700.0",
    "chokidar": "^4.0.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.7",
    "express": "^4.21.2",
    "node-media-server": "^2.7.2"
  }
}
```

Packages install karein:

```bash
npm install
```

---

### Step 2: `.env` File Banayein

Project root me **`.env`** file banayein aur paste karein *(pehle local test ke liye `ENABLE_S3_UPLOAD=false` rakhein, AWS setup ke baad `true` karenge)*:

```env
# Server Ports
HTTP_PORT=3000
RTMP_PORT=1935

# Local HLS Output Directory
HLS_OUTPUT_DIR=./hls

# Allowed OBS Stream Keys (comma-separated, empty chhodne par koi bhi key chalegi)
ALLOWED_STREAM_KEYS=demo,class1

# AWS S3 & CloudFront Configuration
ENABLE_S3_UPLOAD=false
AWS_REGION=ap-south-1
S3_BUCKET_NAME=my-live-streaming-hls-bucket
CLOUDFRONT_DOMAIN=d123456abcdef.cloudfront.net

# Optional: Sirf local laptop se S3 test karne ke liye (EC2 par IAM Role use karein)
# AWS_ACCESS_KEY_ID=your-access-key
# AWS_SECRET_ACCESS_KEY=your-secret-key
```

---

### Step 3: `src/config.js` Banayein

`src/config.js` file create karke yeh code paste karein:

```js
import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

const allowedKeysRaw = process.env.ALLOWED_STREAM_KEYS || "";

export const config = {
  httpPort: Number(process.env.HTTP_PORT) || 3000,
  rtmpPort: Number(process.env.RTMP_PORT) || 1935,
  hlsOutputDir: path.resolve(process.env.HLS_OUTPUT_DIR || "./hls"),
  allowedStreamKeys: allowedKeysRaw
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean),
  enableS3Upload: process.env.ENABLE_S3_UPLOAD === "true",
  awsRegion: process.env.AWS_REGION || "ap-south-1",
  s3BucketName: process.env.S3_BUCKET_NAME || "",
  cloudfrontDomain: (process.env.CLOUDFRONT_DOMAIN || "")
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, ""),
};
```

---

### Step 4: `src/hlsTranscoder.js` Banayein

`src/hlsTranscoder.js` file create karke yeh code paste karein:

```js
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

// Track active FFmpeg processes by streamKey
const activeTranscoders = new Map();

/**
 * Starts an FFmpeg process that pulls the local RTMP stream from NodeMediaServer
 * and outputs HLS segments (.ts) and playlist (.m3u8).
 */
export function startHlsTranscoder(streamKey) {
  if (activeTranscoders.has(streamKey)) {
    console.log(`[FFmpeg] Transcoder already running for stream: ${streamKey}`);
    return;
  }

  const streamDir = path.join(config.hlsOutputDir, streamKey);
  fs.mkdirSync(streamDir, { recursive: true });

  const rtmpInputUrl = `rtmp://127.0.0.1:${config.rtmpPort}/live/${streamKey}`;
  const playlistPath = path.join(streamDir, "index.m3u8");
  const segmentPattern = path.join(streamDir, "segment_%05d.ts");

  const ffmpegArgs = [
    "-y",
    "-i",
    rtmpInputUrl,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-tune",
    "zerolatency",
    "-g",
    "60",
    "-keyint_min",
    "60",
    "-sc_threshold",
    "0",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-ar",
    "44100",
    "-f",
    "hls",
    "-hls_time",
    "2",
    "-hls_list_size",
    "6",
    "-hls_flags",
    "delete_segments+independent_segments",
    "-hls_segment_filename",
    segmentPattern,
    playlistPath,
  ];

  console.log(`[FFmpeg] Starting HLS transcoder for "${streamKey}" -> ${playlistPath}`);

  const ffmpeg = spawn("ffmpeg", ffmpegArgs, {
    stdio: ["ignore", "pipe", "pipe"],
  });

  activeTranscoders.set(streamKey, {
    process: ffmpeg,
    startedAt: new Date().toISOString(),
    streamDir,
  });

  ffmpeg.stderr.on("data", (chunk) => {
    const line = chunk.toString().trim();
    if (line.includes("Error") || line.includes("error") || line.includes("Opening")) {
      console.log(`[FFmpeg:${streamKey}] ${line}`);
    }
  });

  ffmpeg.on("error", (err) => {
    console.error(`[FFmpeg:${streamKey}] Failed to start FFmpeg:`, err.message);
    activeTranscoders.delete(streamKey);
  });

  ffmpeg.on("close", (code) => {
    console.log(`[FFmpeg:${streamKey}] Process exited with code ${code}`);
    activeTranscoders.delete(streamKey);
  });
}

export function stopHlsTranscoder(streamKey) {
  const entry = activeTranscoders.get(streamKey);
  if (!entry) return;

  console.log(`[FFmpeg] Stopping transcoder for "${streamKey}"...`);
  entry.process.kill("SIGTERM");
  activeTranscoders.delete(streamKey);
}

export function stopAllTranscoders() {
  for (const streamKey of activeTranscoders.keys()) {
    stopHlsTranscoder(streamKey);
  }
}

export function getActiveStreams() {
  return Array.from(activeTranscoders.entries()).map(([streamKey, info]) => ({
    streamKey,
    startedAt: info.startedAt,
    localHlsUrl: `http://localhost:${config.httpPort}/hls/${streamKey}/index.m3u8`,
    cloudfrontHlsUrl: config.cloudfrontDomain
      ? `https://${config.cloudfrontDomain}/hls/${streamKey}/index.m3u8`
      : null,
  }));
}
```

---

### Step 5: `src/s3Uploader.js` Banayein

`src/s3Uploader.js` file create karke yeh code paste karein:

```js
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import chokidar from "chokidar";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

/**
 * Watches the local HLS output directory and syncs .ts segments and .m3u8 playlists
 * to Amazon S3 in real time so CloudFront can distribute them globally.
 */
export function startS3Watcher() {
  if (!config.enableS3Upload) {
    console.log("[S3] Upload disabled (ENABLE_S3_UPLOAD=false). Serving HLS locally only.");
    return null;
  }

  if (!config.s3BucketName) {
    console.error("[S3] ERROR: ENABLE_S3_UPLOAD=true but S3_BUCKET_NAME is empty!");
    return null;
  }

  fs.mkdirSync(config.hlsOutputDir, { recursive: true });

  const s3Client = new S3Client({ region: config.awsRegion });

  const uploadFile = async (filePath) => {
    const ext = path.extname(filePath);
    if (ext !== ".ts" && ext !== ".m3u8") return;

    const relativePath = path.relative(config.hlsOutputDir, filePath).replace(/\\/g, "/");
    const s3Key = `hls/${relativePath}`;

    // Crucial CDN caching headers:
    // - .ts segments are immutable chunks -> cache for 1 year at CloudFront edge
    // - .m3u8 playlist changes every 2 seconds -> never cache long (max-age=1)
    const isPlaylist = ext === ".m3u8";
    const contentType = isPlaylist ? "application/vnd.apple.mpegurl" : "video/MP2T";
    const cacheControl = isPlaylist
      ? "no-cache, no-store, must-revalidate, max-age=1"
      : "public, max-age=31536000, immutable";

    try {
      const body = await fs.promises.readFile(filePath);
      await s3Client.send(
        new PutObjectCommand({
          Bucket: config.s3BucketName,
          Key: s3Key,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
        })
      );
      console.log(`[S3] Uploaded: s3://${config.s3BucketName}/${s3Key}`);
    } catch (err) {
      if (err.code !== "ENOENT") {
        console.error(`[S3] Upload failed for ${s3Key}:`, err.message);
      }
    }
  };

  const deleteFile = async (filePath) => {
    // Only delete expired .ts segments; never delete .m3u8 on atomic rename/unlink
    const ext = path.extname(filePath);
    if (ext !== ".ts") return;

    const relativePath = path.relative(config.hlsOutputDir, filePath).replace(/\\/g, "/");
    const s3Key = `hls/${relativePath}`;

    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: config.s3BucketName,
          Key: s3Key,
        })
      );
      console.log(`[S3] Deleted expired segment: ${s3Key}`);
    } catch (err) {
      console.error(`[S3] Delete failed for ${s3Key}:`, err.message);
    }
  };

  const watcher = chokidar.watch(config.hlsOutputDir, {
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 200,
      pollInterval: 50,
    },
  });

  watcher.on("add", uploadFile);
  watcher.on("change", uploadFile);
  watcher.on("unlink", deleteFile);

  console.log(`[S3] Watching "${config.hlsOutputDir}" -> s3://${config.s3BucketName}/hls/`);
  return watcher;
}
```

---
### Step 6: `src/rtmpServer.js` Banayein

`src/rtmpServer.js` file create karke yeh code paste karein:

```js
import NodeMediaServer from "node-media-server";
import { config } from "./config.js";
import { startHlsTranscoder, stopHlsTranscoder } from "./hlsTranscoder.js";

function extractStreamKey(streamPath) {
  const parts = (streamPath || "").split("/").filter(Boolean);
  const rawKey = parts[parts.length - 1] || "";
  return rawKey.replace(/[^a-zA-Z0-9_-]/g, "");
}

export function startRtmpServer() {
  const nmsConfig = {
    logType: 2,
    rtmp: {
      port: config.rtmpPort,
      chunk_size: 60000,
      gop_cache: true,
      ping: 30,
      ping_timeout: 60,
    },
  };

  const nms = new NodeMediaServer(nmsConfig);

  nms.on("prePublish", (id, StreamPath) => {
    const streamKey = extractStreamKey(StreamPath);
    console.log(`[RTMP] OBS connecting -> StreamPath: ${StreamPath} (key: ${streamKey})`);

    if (!streamKey) {
      console.warn(`[RTMP] Rejected empty/invalid stream key (session: ${id})`);
      const session = nms.getSession(id);
      if (session) session.reject();
      return;
    }

    if (
      config.allowedStreamKeys.length > 0 &&
      !config.allowedStreamKeys.includes(streamKey)
    ) {
      console.warn(`[RTMP] Rejected unauthorized stream key "${streamKey}" (session: ${id})`);
      const session = nms.getSession(id);
      if (session) session.reject();
      return;
    }

    setTimeout(() => {
      startHlsTranscoder(streamKey);
    }, 1000);
  });

  nms.on("donePublish", (_id, StreamPath) => {
    const streamKey = extractStreamKey(StreamPath);
    console.log(`[RTMP] OBS disconnected -> StreamPath: ${StreamPath}`);
    if (streamKey) {
      stopHlsTranscoder(streamKey);
    }
  });

  nms.run();
  console.log(`[RTMP] Ingest server listening on rtmp://0.0.0.0:${config.rtmpPort}/live`);
  return nms;
}
```

---

### Step 7: `src/server.js` Banayein

`src/server.js` file create karke yeh code paste karein:

```js
import cors from "cors";
import express from "express";
import fs from "node:fs";
import { config } from "./config.js";
import { getActiveStreams, stopAllTranscoders } from "./hlsTranscoder.js";
import { startRtmpServer } from "./rtmpServer.js";
import { startS3Watcher } from "./s3Uploader.js";

const app = express();

app.use(cors());
app.use(express.json());

fs.mkdirSync(config.hlsOutputDir, { recursive: true });

// Local HLS static serving (for local testing before CloudFront is connected)
app.use(
  "/hls",
  express.static(config.hlsOutputDir, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".m3u8")) {
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      } else if (filePath.endsWith(".ts")) {
        res.setHeader("Content-Type", "video/MP2T");
      }
    },
  })
);

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    s3UploadEnabled: config.enableS3Upload,
    activeStreamCount: getActiveStreams().length,
  });
});

app.get("/streams", (_req, res) => {
  res.json({
    streams: getActiveStreams(),
    obsIngestUrl: `rtmp://<YOUR-SERVER-IP>:${config.rtmpPort}/live`,
  });
});

const nms = startRtmpServer();
const s3Watcher = startS3Watcher();

const server = app.listen(config.httpPort, () => {
  console.log(`[HTTP] API & local HLS debug server running on http://localhost:${config.httpPort}`);
  console.log(`[HTTP] Health check: http://localhost:${config.httpPort}/health`);
  console.log(`[HTTP] Active streams: http://localhost:${config.httpPort}/streams`);
});

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down cleanly...`);
  stopAllTranscoders();
  if (s3Watcher) await s3Watcher.close();
  if (nms && typeof nms.stop === "function") nms.stop();
  server.close(() => {
    console.log("[Server] Closed.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
```

Server start karein:
```bash
npm start
```

---

## 4. Phase 2: AWS Console Setup (S3 + CloudFront + EC2)

### Step 1: Amazon S3 Bucket Banayein
1. **AWS Console** ➔ Search **S3** ➔ Click **Create bucket**.
2. **Bucket name:** `my-live-streaming-hls-bucket` *(unique naam rakhein)*.
3. **AWS Region:** `ap-south-1` (Mumbai) ya apna nearest region.
4. **Block Public Access:** **ON** rehne dein *(CloudFront OAC ke through secure access dega)*.
5. Click **Create bucket**.
6. Bucket kholein ➔ **Permissions** tab ➔ **Cross-origin resource sharing (CORS)** ➔ **Edit** ➔ yeh paste karein:
```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

---

### Step 2: Amazon CloudFront Distribution Banayein
1. **AWS Console** ➔ Search **CloudFront** ➔ Click **Create distribution**.
2. **Origin domain:** Apna S3 bucket select karein (`my-live-streaming-hls-bucket.s3.ap-south-1.amazonaws.com`).
3. **Origin access:** Select **Origin access control settings (recommended)** ➔ Click **Create new OAC** ➔ **Create**.
   *(Distribution banne ke baad top banner me **"Copy policy"** button aayega — usse S3 Bucket Policy me paste karna mat bhulein!)*
4. **Default cache behavior:**
   - **Viewer protocol policy:** `Redirect HTTP to HTTPS`
   - **Allowed HTTP methods:** `GET, HEAD, OPTIONS`
   - **Cache key and origin requests:**
     - **Cache policy:** Select **`CachingOptimized`** *(S3 origin ke liye yeh zaroori hai; yeh `Host` header forward nahi karta aur hamare backend ke `max-age=1` for `.m3u8` aur `max-age=31536000` for `.ts` headers ko respect karta hai!)*
   - **Response headers policy:** Select **`SimpleCORS`** *(taaki koi bhi player bina CORS error ke stream chala sake)*.
5. **Web Application Firewall (WAF):** `Do not enable security protections` *(cost bachane ke liye)*.
6. Click **Create distribution**.
7. **Distribution domain name** copy karein (e.g. `d123456abcdef.cloudfront.net`).

---

### Step 3: EC2 Instance & Security Group Setup
1. **AWS Console** ➔ **EC2** ➔ **Launch instance**:
   - **OS:** `Ubuntu Server 24.04 LTS`
   - **Instance type:** `t3.small` ya `t3.medium` *(FFmpeg encoding ke liye kam se kam 2 vCPU recommended)*.
2. **Security Group Inbound Rules:**
   - **Port `22` (SSH):** `0.0.0.0/0` (ya My IP)
   - **Port `1935` (Custom TCP - RTMP):** `0.0.0.0/0` *(OBS yahan stream bhejega)*
   - **Port `3000` (Custom TCP - API):** `0.0.0.0/0` *(`/health` aur `/streams` check karne ke liye)*
3. **IAM Role (Best Practice):**
   - EC2 ko ek **IAM Role** attach karein jisme `AmazonS3FullAccess` (ya is bucket par `s3:PutObject`, `s3:DeleteObject`) ki permission ho. Isse `.env` me Access Keys dalne ki zaroorat nahi padegi!
4. EC2 me SSH karke Node.js, FFmpeg aur PM2 install karein:
   ```bash
   sudo apt update
   sudo apt install -y ffmpeg curl
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   sudo npm install -g pm2
   ```
5. Apna project EC2 par copy/clone karein, `.env` me `ENABLE_S3_UPLOAD=true`, `S3_BUCKET_NAME=...`, `CLOUDFRONT_DOMAIN=...` set karein aur **PM2** se background me run karein:
   ```bash
   npm install
   pm2 start src/server.js --name live-streaming
   pm2 save
   pm2 logs live-streaming
   ```

---

## 5. Phase 3: OBS Studio Connect Karein & Go Live!

1. Apne laptop par **OBS Studio** open karein.
2. **Settings** ➔ **Stream** par jayein:
   - **Service:** `Custom...`
   - **Server:** `rtmp://<EC2-PUBLIC-IP>:1935/live` *(local test ke liye `rtmp://localhost:1935/live`)*
   - **Stream Key:** `demo`
3. Click **Apply** ➔ **OK**.
4. Ek source add karein (Display Capture ya Webcam) aur **Start Streaming** button par click karein!
5. Backend terminal me aapko logs dikhenge:
   - `[RTMP] OBS connecting -> StreamPath: /live/demo`
   - `[FFmpeg] Starting HLS transcoder for "demo"`
   - `[S3] Uploaded: s3://.../hls/demo/segment_00001.ts`
   - `[S3] Uploaded: s3://.../hls/demo/index.m3u8`

---

## 6. Phase 4: HLS Live Demonstration (Without Frontend!)

Class me students ko bina frontend ke HLS dikhane ke 3 best tareeke:

### 1. Terminal me `curl` se Live `.m3u8` Playlist Dikhayein
Har 2 second me yeh command run karein (ya `watch -n 2`):
```bash
curl https://d35m7pfo5upsr2.cloudfront.net/hls/demo/index.m3u8
```
Students ko dikhega ki `#EXT-X-MEDIA-SEQUENCE` aur `segment_XXXXX.ts` filenames har 2 second me badal rahe hain!

### 2. Backend API se Active Streams Check Karein
```bash
curl http://<EC2-PUBLIC-IP>:3000/streams
```

### 3. VLC Media Player me Global CloudFront Stream Play Karein
1. **VLC Media Player** open karein.
2. **Media** ➔ **Open Network Stream** (`Ctrl + N`).
3. URL paste karein:
   ```text
   https://<YOUR-CLOUDFRONT-DOMAIN>/hls/demo/index.m3u8
   ```
4. Click **Play** — aapka OBS live stream CloudFront CDN ke through play ho jayega!


# After Demo here is the short package explaination
---
- ***@aws-sdk/client-s3:*** Official AWS SDK v3 client for S3. Used in s3Uploader.js to upload .ts segments and index.m3u8 playlists (PutObjectCommand with CacheControl and ContentType headers) and delete expired .ts segments (DeleteObjectCommand).

  
- ***chokidar:*** Reliable cross-platform file watcher. Used in s3Uploader.js to watch the local hls/ directory for add, change, and unlink events as FFmpeg writes new HLS chunks, triggering real-time S3 uploads/deletes.

  
- ***cors:*** Express middleware that adds Access-Control-Allow-Origin headers. Used in server.js so external players or tools can fetch /health, /streams, and the local /hls debug endpoint without browser CORS blocks.

  
- ***dotenv:*** Loads environment variables from .env into process.env. Used in config.js to configure ports, allowed stream keys, S3 bucket name, and CloudFront domain.

  
- ***express:*** Lightweight HTTP web framework. Used in server.js to expose the GET /health check, GET /streams API, and the local /hls static route for testing before connecting CloudFront.

  
- ***node-media-server:*** Node.js RTMP ingest server. Used in rtmpServer.js to listen on port 1935, accept OBS Studio's RTMP stream, validate stream keys (prePublish), and start/stop the FFmpeg HLS transcoder (donePublish).