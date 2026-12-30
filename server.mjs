/**
 * Dedicated standalone self-hosted server for ONE college only.
 * Serves both the built React frontend (frontend/dist) and all private /api/*
 * endpoints with persistent local disk storage (data/college-db.json + data/uploads/).
 *
 * Usage:
 *   npm run build && npm start          # local PC only (127.0.0.1:3000)
 *   npm run build && npm run start:lan  # share on college Wi-Fi / hotspot (0.0.0.0:3000)
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));

function loadDotEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const lanFlag = process.argv.includes("--lan");
const PORT = Number(process.env.PORT || 3000);
const HOST = lanFlag ? "0.0.0.0" : process.env.HOST || "127.0.0.1";
process.env.HOST = HOST;

const DIST_DIR = path.join(ROOT, "frontend", "dist");

const [
  { sendJson, serveUploadedFile, getGroupSettings },
  configMod,
  groupMod,
  loginMod,
  registerMod,
  healthMod,
  listingsMod,
  uploadMod,
  messagesMod,
  rankMod,
] = await Promise.all([
  import("./api/_store.js"),
  import("./api/config.js"),
  import("./api/group.js"),
  import("./api/auth/login.js"),
  import("./api/auth/register.js"),
  import("./api/health.js"),
  import("./api/listings.js"),
  import("./api/media/upload.js"),
  import("./api/messages.js"),
  import("./api/search/rank.js"),
]);

const API_ROUTES = {
  "/api/health": healthMod.default,
  "/api/config": configMod.default,
  "/api/group": groupMod.default,
  "/api/auth/login": loginMod.default,
  "/api/auth/register": registerMod.default,
  "/api/listings": listingsMod.default,
  "/api/messages": messagesMod.default,
  "/api/media/upload": uploadMod.default,
  "/api/search/rank": rankMod.default,
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

function serveStatic(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Frontend build not found. Run `npm run build` first.");
    return;
  }

  const safePath = path.normalize(decodeURIComponent(reqPath)).replace(/^(\.\.(\/|\\|$))+/, "");
  let target = path.join(DIST_DIR, safePath);

  if (target.endsWith(path.sep) || (fs.existsSync(target) && fs.statSync(target).isDirectory())) {
    target = path.join(target, "index.html");
  }

  if (!target.startsWith(DIST_DIR) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
    // SPA fallback for client routes
    target = path.join(DIST_DIR, "index.html");
  }

  const ext = path.extname(target).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
  if (ext !== ".html") {
    res.setHeader("Cache-Control", "public, max-age=604800");
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname.startsWith("/api/media/files/")) {
    const filename = decodeURIComponent(url.pathname.slice("/api/media/files/".length));
    return serveUploadedFile(filename, res, req);
  }

  const handler = API_ROUTES[url.pathname];
  if (handler) return handler(req, res);

  if (url.pathname.startsWith("/api/")) {
    return sendJson(res, 404, { message: "API route not found" }, req);
  }

  return serveStatic(url.pathname, res);
});

server.listen(PORT, HOST, async () => {
  const settings = await getGroupSettings();
  const isLan = HOST === "0.0.0.0";
  console.log(`\n╔════════════════════════════════════════════════════════════════╗`);
  console.log(`║  DEDICATED PRIVATE COLLEGE SERVER (SINGLE-COLLEGE LOCKED)      ║`);
  console.log(`╠════════════════════════════════════════════════════════════════╣`);
  console.log(`║  College Name : ${settings.collegeName.padEnd(46)} ║`);
  console.log(`║  College ID   : ${settings.collegeId.padEnd(46)} ║`);
  console.log(`║  Private Mode : ${(settings.privateMode ? "ON (Members Only)" : "OFF").padEnd(46)} ║`);
  console.log(`║  Invite Code  : ${settings.inviteCode.padEnd(46)} ║`);
  console.log(`║  Storage      : ${"data/college-db.json + data/uploads/".padEnd(46)} ║`);
  console.log(`║  Local URL    : ${`http://localhost:${PORT}`.padEnd(46)} ║`);
  if (isLan) {
    for (const ip of getLanIps()) {
      console.log(`║  College LAN  : ${`http://${ip}:${PORT}`.padEnd(46)} ║`);
    }
  } else {
    console.log(`║  Network      : ${"Local PC only (use npm run start:lan for Wi-Fi)".padEnd(46)} ║`);
  }
  console.log(`╚════════════════════════════════════════════════════════════════╝\n`);
});
