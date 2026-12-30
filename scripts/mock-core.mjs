/**
 * Local dev API server (port 8080) sharing the exact same handlers as Vercel
 * serverless functions in /api/* and standalone server.mjs.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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
if (lanFlag && !process.env.CORE_HOST) {
  process.env.CORE_HOST = "0.0.0.0";
}

const PORT = Number(process.env.CORE_MOCK_PORT || 8080);
const HOST = process.env.CORE_HOST || "127.0.0.1";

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
  import("../api/_store.js"),
  import("../api/config.js"),
  import("../api/group.js"),
  import("../api/auth/login.js"),
  import("../api/auth/register.js"),
  import("../api/health.js"),
  import("../api/listings.js"),
  import("../api/media/upload.js"),
  import("../api/messages.js"),
  import("../api/search/rank.js"),
]);

const ROUTES = {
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

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith("/api/media/files/")) {
    const filename = decodeURIComponent(url.pathname.slice("/api/media/files/".length));
    return serveUploadedFile(filename, res, req);
  }
  const handler = ROUTES[url.pathname];
  if (handler) return handler(req, res);
  return sendJson(res, 404, { message: "Not found" }, req);
});

server.listen(PORT, HOST, async () => {
  const settings = await getGroupSettings();
  const lan = HOST === "0.0.0.0";
  console.log(`\n┌──────────────────────────────────────────────────────────────┐`);
  console.log(`│  ${settings.collegeName.padEnd(59)} │`);
  console.log(`├──────────────────────────────────────────────────────────────┤`);
  console.log(`│  College ID   : ${settings.collegeId.padEnd(44)} │`);
  console.log(`│  Private Mode : ${(settings.privateMode ? "ON (Members Only)" : "OFF").padEnd(44)} │`);
  console.log(`│  Invite Code  : ${settings.inviteCode.padEnd(44)} │`);
  console.log(`│  Local API    : ${`http://localhost:${PORT}`.padEnd(44)} │`);
  if (lan) {
    for (const ip of getLanIps()) {
      console.log(`│  Wi-Fi LAN    : ${`http://${ip}:${PORT}`.padEnd(44)} │`);
    }
  } else {
    console.log(`│  Network      : Localhost only (use --lan for college Wi-Fi) │`);
  }
  console.log(`└──────────────────────────────────────────────────────────────┘\n`);
});
