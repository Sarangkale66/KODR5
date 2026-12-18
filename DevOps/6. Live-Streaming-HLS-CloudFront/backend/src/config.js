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
