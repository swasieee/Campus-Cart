import { authUserFromReq, getPublicConfig, sendJson } from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);
  if (req.method !== "GET") return sendJson(res, 405, { message: "Method not allowed" }, req);

  try {
    const user = authUserFromReq(req);
    return sendJson(res, 200, await getPublicConfig(user), req);
  } catch (err) {
    return sendJson(res, 500, { message: err.message }, req);
  }
}
