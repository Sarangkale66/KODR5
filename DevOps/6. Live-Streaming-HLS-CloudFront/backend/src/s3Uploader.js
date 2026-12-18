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
      // Ignore transient ENOENT if FFmpeg rotated/deleted the file mid-read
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
