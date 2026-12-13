import crypto from "node:crypto";
import { sendJson } from "../_store.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_BYTES = 5 * 1024 * 1024;

function detectImageMime(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

function extractMultipartFile(bodyBuf, contentType) {
  const match = /boundary=([^;]+)/i.exec(contentType || "");
  if (!match) return null;
  const boundary = match[1].trim().replace(/^"|"$/g, "");
  const sep = Buffer.from(`--${boundary}`);
  const headerEndMarker = Buffer.from("\r\n\r\n");

  let pos = bodyBuf.indexOf(sep);
  while (pos !== -1) {
    const partStart = pos + sep.length;
    if (bodyBuf.subarray(partStart, partStart + 2).toString("ascii") === "--") break;
    const headerStart = partStart + 2; // skip \r\n
    const headerEnd = bodyBuf.indexOf(headerEndMarker, headerStart);
    if (headerEnd === -1) break;
    const headers = bodyBuf.subarray(headerStart, headerEnd).toString("utf8");
    const nextBoundary = bodyBuf.indexOf(sep, headerEnd + 4);
    if (nextBoundary === -1) break;
    if (/filename=/i.test(headers)) {
      return bodyBuf.subarray(headerEnd + 4, nextBoundary - 2);
    }
    pos = nextBoundary;
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" });

  try {
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_BYTES + 8192) {
        return sendJson(res, 413, { detail: "Image is larger than 5 MB." });
      }
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks);
    const fileBuf = extractMultipartFile(raw, req.headers["content-type"]) || raw;
    if (fileBuf.length > MAX_BYTES) {
      return sendJson(res, 413, { detail: "Image is larger than 5 MB." });
    }
    const mime = detectImageMime(fileBuf);
    if (!mime) {
      return sendJson(res, 415, { detail: "File is not a valid JPEG, PNG or WebP image." });
    }
    const id = crypto.randomUUID().replace(/-/g, "");
    const secureUrl = `data:${mime};base64,${fileBuf.toString("base64")}`;
    return sendJson(res, 200, { secure_url: secureUrl, public_id: id });
  } catch (err) {
    return sendJson(res, 400, { detail: err.message });
  }
}
