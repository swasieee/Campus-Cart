import { loginUser, readJson, sendJson } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" }, req);
  try {
    const body = await readJson(req);
    return sendJson(res, 200, await loginUser(body), req);
  } catch (err) {
    return sendJson(res, 401, { message: err.message }, req);
  }
}
