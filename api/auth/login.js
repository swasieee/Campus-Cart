import { createJwt, getState, publicUser, readBody, sendJson, verifyPassword } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" });

  try {
    const body = await readBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const state = getState();
    const user = state.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, { message: "Invalid email or password." });
    }
    const token = createJwt(user.id, user.email);
    return sendJson(res, 200, { token, user: publicUser(user) });
  } catch (err) {
    return sendJson(res, 400, { message: err.message });
  }
}
