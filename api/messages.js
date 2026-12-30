import {
  addMessage,
  authUserFromReq,
  listMessages,
  readJson,
  requireMemberIfPrivate,
  sendJson,
  updateOfferStatus,
} from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);

  try {
    if (req.method === "GET") {
      await requireMemberIfPrivate(req);
      const url = new URL(req.url, "http://localhost");
      const listingId = url.searchParams.get("listingId");
      return sendJson(res, 200, await listMessages(listingId), req);
    }

    if (req.method === "POST") {
      const user = authUserFromReq(req);
      if (!user) return sendJson(res, 401, { message: "Please log in to send a message or offer." }, req);
      const body = await readJson(req);
      return sendJson(res, 201, await addMessage(body, user), req);
    }

    if (req.method === "PATCH") {
      const user = authUserFromReq(req);
      if (!user) return sendJson(res, 401, { message: "Please log in first." }, req);
      const body = await readJson(req);
      return sendJson(res, 200, await updateOfferStatus(body, user), req);
    }

    return sendJson(res, 405, { message: "Method not allowed" }, req);
  } catch (err) {
    return sendJson(res, err.status || 400, { message: err.message }, req);
  }
}
