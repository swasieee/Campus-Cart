import { getState, publicSellerProfile, sendJson } from "../_store.js";

export default function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "GET") return sendJson(res, 405, { message: "Method not allowed" });

  const idParam = req.query?.id ?? new URL(req.url, "http://localhost").pathname.split("/").pop();
  const sellerId = Number(idParam);
  if (!Number.isInteger(sellerId) || sellerId <= 0) {
    return sendJson(res, 400, { message: "Invalid user id" });
  }

  const state = getState();
  const user = state.users.find((u) => u.id === sellerId);
  if (!user) return sendJson(res, 404, { message: "User not found" });

  const listings = [...state.listings].reverse().filter((l) => l.sellerId === sellerId);
  return sendJson(res, 200, { user: publicSellerProfile(user), listings });
}
