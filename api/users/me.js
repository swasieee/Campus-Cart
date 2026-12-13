import { publicUser, readBody, requireAuth, saveState, sendJson } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { state, user } = ctx;

  if (req.method === "GET") {
    return sendJson(res, 200, publicUser(user));
  }
  if (req.method !== "PATCH") {
    return sendJson(res, 405, { message: "Method not allowed" });
  }

  try {
    const body = await readBody(req);
    if (body.name !== undefined) {
      const name = String(body.name || "").trim();
      if (!name) return sendJson(res, 400, { message: "name is required" });
      user.name = name;
    }
    if (body.department !== undefined) user.department = String(body.department || "Other").trim();
    if (body.semester !== undefined) {
      const sem = Number(body.semester);
      if (!(sem >= 1 && sem <= 8)) return sendJson(res, 400, { message: "semester must be between 1 and 8" });
      user.semester = sem;
    }
    if (body.phone !== undefined) {
      const phone = String(body.phone || "").replace(/\D/g, "");
      if (phone.length < 10 || phone.length > 15) {
        return sendJson(res, 400, { message: "Enter a valid WhatsApp number with country code (digits only)." });
      }
      user.phone = phone;
    }
    if (body.bio !== undefined) {
      const bio = String(body.bio || "").trim();
      if (bio.length > 240) return sendJson(res, 400, { message: "Bio must be 240 characters or fewer." });
      user.bio = bio;
    }
    if (body.avatarUrl !== undefined) {
      user.avatarUrl = String(body.avatarUrl || "").trim();
    }

    for (const l of state.listings) {
      if (l.sellerId === user.id) {
        l.sellerName = user.name;
        l.sellerPhone = user.phone;
      }
    }
    saveState(state);
    return sendJson(res, 200, publicUser(user));
  } catch (err) {
    return sendJson(res, 400, { message: err.message });
  }
}
