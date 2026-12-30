import http from "node:http";
import os from "node:os";
import { spawn } from "node:child_process";
import connect from "./config/db.js";
connect()

const PORT = Number(process.env.PORT) || 3000;
const APP_TITLE = process.env.APP_TITLE || "KODR5 Kubernetes Demo";
const APP_ENV = process.env.APP_ENV || "local";
const APP_VERSION = process.env.APP_VERSION || "v1";
const API_KEY = process.env.API_KEY || "";

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload, null, 2));
}

function maskSecret(val) {
  if (!val) return "Not Configured";
  if (val.length <= 4) return "****";
  return `${val.slice(0, 2)}****${val.slice(-2)}`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const path = url.pathname;

  if (path === "/health" || path === "/api/health") {
    return sendJson(res, 200, {
      status: "ok",
      pod: os.hostname(),
      version: APP_VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  }

  if (path === "/api/info") {
    return sendJson(res, 200, {
      appTitle: APP_TITLE,
      environment: APP_ENV,
      version: APP_VERSION,
      podName: os.hostname(),
      apiKeyStatus: maskSecret(API_KEY),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  }

  if (path === "/stress" || path === "/api/stress") {
    const rawSec = Number.parseInt(url.searchParams.get("seconds") || "45", 10);
    const seconds = Number.isNaN(rawSec) ? 45 : Math.min(Math.max(rawSec, 5), 120);

    // Spawn a separate worker process so /health stays responsive during HPA CPU spike
    const workerCode = `const end = Date.now() + ${seconds * 1000}; while (Date.now() < end) { Math.sqrt(Math.random()); }`;
    const child = spawn(process.execPath, ["-e", workerCode], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();

    return sendJson(res, 200, {
      message: `CPU stress started on pod '${os.hostname()}' for ${seconds}s`,
      pod: os.hostname(),
      seconds,
    });
  }

  if (path === "/" || path === "/api") {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${APP_TITLE}</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; margin: 0; padding: 32px; }
    .card { max-width: 640px; margin: 0 auto; background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 24px; }
    h1 { margin-top: 0; color: #38bdf8; }
    .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #334155; }
    .label { color: #94a3b8; }
    .value { font-weight: 600; color: #f8fafc; font-family: monospace; }
    .links { margin-top: 20px; display: flex; gap: 12px; flex-wrap: wrap; }
    a { color: #38bdf8; text-decoration: none; border: 1px solid #38bdf8; padding: 6px 12px; border-radius: 6px; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${APP_TITLE}</h1>
    <div class="row"><span class="label">Served By Pod</span><span class="value">${os.hostname()}</span></div>
    <div class="row"><span class="label">Version</span><span class="value">${APP_VERSION}</span></div>
    <div class="row"><span class="label">Environment (ConfigMap)</span><span class="value">${APP_ENV}</span></div>
    <div class="row"><span class="label">API Key (Secret)</span><span class="value">${maskSecret(API_KEY)}</span></div>
    <div class="row"><span class="label">Uptime</span><span class="value">${Math.floor(process.uptime())}s</span></div>
    <div class="links">
      <a href="/api/health">/api/health</a>
      <a href="/api/info">/api/info</a>
      <a href="/api/stress?seconds=30">/api/stress?seconds=30</a>
    </div>
  </div>
</body>
</html>`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(html);
  }

  return sendJson(res, 404, { error: "Route not found", path });
});

server.listen(PORT, () => {
  console.log(`Demo app (${APP_VERSION}) listening on port ${PORT} on host ${os.hostname()}`);
});
