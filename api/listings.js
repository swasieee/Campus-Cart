import { getState, readBody, requireAuth, saveState, sendJson } from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);

  if (req.method === "GET") {
    const url = new URL(req.url, "http://localhost");
    const department = url.searchParams.get("department") || "";
    const semester = url.searchParams.get("semester") || "";
    const category = url.searchParams.get("category") || "";
    const sellerId = url.searchParams.get("sellerId") || "";

    const state = getState();
    const out = [...state.listings].reverse().filter((l) => {
      if (department && l.department !== department) return false;
      if (category && l.category !== category) return false;
      if (semester && Number(l.semester) !== Number(semester)) return false;
      if (sellerId && Number(l.sellerId) !== Number(sellerId)) return false;
      return true;
    });
    return sendJson(res, 200, out);
  }

  if (req.method === "POST") {
    const ctx = requireAuth(req, res);
    if (!ctx) return;
    const { state, user } = ctx;

    try {
      const body = await readBody(req);
      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();
      const listingType = String(body.listingType || "SELL").trim().toUpperCase();
      const category = String(body.category || "").trim();
      const department = String(body.department || "").trim();
      const semester = Number(body.semester);

      if (!title || !description || !category || !department) {
        return sendJson(res, 400, { message: "title, description, category, and department are required" });
      }
      if (!["SELL", "EXCHANGE"].includes(listingType)) {
        return sendJson(res, 400, { message: "listingType must be SELL or EXCHANGE" });
      }
      const price = listingType === "SELL" ? Number(body.price) : 0;
      if (listingType === "SELL" && (Number.isNaN(price) || price < 0)) {
        return sendJson(res, 400, { message: "price must be a non-negative number" });
      }
      if (!(semester >= 1 && semester <= 8)) {
        return sendJson(res, 400, { message: "semester must be between 1 and 8" });
      }

      const imageUrls = Array.isArray(body.imageUrls)
        ? body.imageUrls.map((u) => String(u || "").trim()).filter(Boolean)
        : [];

      const created = {
        id: state.nextListingId++,
        title,
        description,
        price,
        listingType,
        category,
        semester,
        department,
        imageUrls,
        sellerId: user.id,
        sellerName: user.name,
        sellerPhone: user.phone,
        status: "AVAILABLE",
        createdAt: new Date().toISOString(),
      };
      state.listings.push(created);
      saveState(state);
      return sendJson(res, 201, created);
    } catch (err) {
      return sendJson(res, 400, { message: err.message });
    }
  }

  return sendJson(res, 405, { message: "Method not allowed" });
}
