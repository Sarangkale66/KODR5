import NodeMediaServer from "node-media-server";
import { config } from "./config.js";
import { startHlsTranscoder, stopHlsTranscoder } from "./hlsTranscoder.js";

function extractStreamKey(streamPath) {
  // streamPath from OBS looks like "/live/demo"
  const parts = (streamPath || "").split("/").filter(Boolean);
  const rawKey = parts[parts.length - 1] || "";
  // Allow only safe alphanumeric, dash, and underscore characters
  return rawKey.replace(/[^a-zA-Z0-9_-]/g, "");
}

export function startRtmpServer() {
  const nmsConfig = {
    logType: 2, // 2 = errors + normal logs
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

    // Small delay ensures RTMP stream is actively receiving frames before FFmpeg pulls it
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
