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

  // FFmpeg arguments tuned for low-latency live HLS demonstration:
  // -c:v libx264 -preset veryfast -tune zerolatency -> fast real-time encoding
  // -g 60 -keyint_min 60 -> keyframe every 2s (at 30fps) so HLS cuts cleanly
  // -hls_time 2 -> each .ts chunk is 2 seconds long
  // -hls_list_size 6 -> keep last 6 segments in index.m3u8 (12-second sliding window)
  // -hls_flags delete_segments+independent_segments -> auto-delete old .ts files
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
    // Log only key lifecycle/error lines to keep console readable during class demo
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
