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

// Ensure local HLS directory exists
fs.mkdirSync(config.hlsOutputDir, { recursive: true });

// Local HLS static serving (useful for testing/demoing before CloudFront is attached)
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

// Health check endpoint (for ALB / monitoring / quick verification)
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    s3UploadEnabled: config.enableS3Upload,
    activeStreamCount: getActiveStreams().length,
  });
});

// List active live streams & their HLS playback URLs
app.get("/streams", (_req, res) => {
  res.json({
    streams: getActiveStreams(),
    obsIngestUrl: `rtmp://<YOUR-SERVER-IP>:${config.rtmpPort}/live`,
  });
});

// Start RTMP ingest, S3 watcher, and Express API
const nms = startRtmpServer();
const s3Watcher = startS3Watcher();

const server = app.listen(config.httpPort, () => {
  console.log(`[HTTP] API & local HLS debug server running on http://localhost:${config.httpPort}`);
  console.log(`[HTTP] Health check: http://localhost:${config.httpPort}/health`);
  console.log(`[HTTP] Active streams: http://localhost:${config.httpPort}/streams`);
});

// Graceful shutdown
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
