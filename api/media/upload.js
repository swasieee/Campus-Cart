import { readJson, requireMemberIfPrivate, sendJson, uploadToStorage } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" }, req);

  try {
    await requireMemberIfPrivate(req);
    const body = await readJson(req);
    const result = await uploadToStorage(body);
    return sendJson(res, 200, result, req);
  } catch (err) {
    return sendJson(res, err.status || 400, { message: err.message }, req);
  }
}
