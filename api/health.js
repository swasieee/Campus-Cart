import { getPublicConfig, sendJson } from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);
  const cfg = await getPublicConfig(null);
  return sendJson(
    res,
    200,
    {
      status: "ok",
      storage: cfg.storage,
      privateMode: cfg.privateMode,
      serverMode: cfg.serverMode,
      collegeName: cfg.collegeName,
    },
    req,
  );
}
