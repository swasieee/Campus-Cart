import {
  authUserFromReq,
  createItem,
  deleteItem,
  listItems,
  readJson,
  requireMemberIfPrivate,
  sendJson,
  updateListingStatus,
} from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);

  try {
    if (req.method === "GET") {
      await requireMemberIfPrivate(req);
      const url = new URL(req.url, "http://localhost");
      const items = await listItems({
        department: url.searchParams.get("department") || "",
        semester: url.searchParams.get("semester") || "",
        category: url.searchParams.get("category") || "",
        minPrice: url.searchParams.get("minPrice") || "",
        maxPrice: url.searchParams.get("maxPrice") || "",
      });
      return sendJson(res, 200, items, req);
    }

    if (req.method === "POST") {
      const user = authUserFromReq(req);
      if (!user) return sendJson(res, 401, { message: "Please log in first." }, req);
      const body = await readJson(req);
      const created = await createItem(body, user);
      return sendJson(res, 201, created, req);
    }

    if (req.method === "PATCH") {
      const user = authUserFromReq(req);
      if (!user) return sendJson(res, 401, { message: "Please log in first." }, req);
      const body = await readJson(req);
      return sendJson(res, 200, await updateListingStatus(body, user), req);
    }

    if (req.method === "DELETE") {
      const user = authUserFromReq(req);
      if (!user) return sendJson(res, 401, { message: "Please log in first." }, req);
      const url = new URL(req.url, "http://localhost");
      const id = url.searchParams.get("id");
      return sendJson(res, 200, await deleteItem(id, user), req);
    }

    return sendJson(res, 405, { message: "Method not allowed" }, req);
  } catch (err) {
    return sendJson(res, err.status || 400, { message: err.message }, req);
  }
}
