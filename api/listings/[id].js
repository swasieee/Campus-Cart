import { readBody, requireAuth, saveState, sendJson } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "PATCH" && req.method !== "DELETE") {
    return sendJson(res, 405, { message: "Method not allowed" });
  }

  const ctx = requireAuth(req, res);
  if (!ctx) return;
  const { state, user } = ctx;

  const idParam = req.query?.id ?? new URL(req.url, "http://localhost").pathname.split("/").pop();
  const listingId = Number(idParam);
  if (!Number.isInteger(listingId) || listingId <= 0) {
    return sendJson(res, 400, { message: "Invalid listing id" });
  }

  const idx = state.listings.findIndex((l) => l.id === listingId);
  if (idx === -1) return sendJson(res, 404, { message: "Listing not found" });
  if (state.listings[idx].sellerId !== user.id) {
    return sendJson(res, 403, { message: "Not listing owner" });
  }

  if (req.method === "DELETE") {
    state.listings.splice(idx, 1);
    saveState(state);
    return sendJson(res, 204, null);
  }

  try {
    const body = await readBody(req);
    const status = String(body.status || "").trim().toUpperCase();
    if (!["AVAILABLE", "SOLD"].includes(status)) {
      return sendJson(res, 400, { message: "status must be AVAILABLE or SOLD" });
    }
    state.listings[idx].status = status;
    saveState(state);
    return sendJson(res, 200, state.listings[idx]);
  } catch (err) {
    return sendJson(res, 400, { message: err.message });
  }
}
