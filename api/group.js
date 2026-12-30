import {
  authUserFromReq,
  getAdminGroupDetails,
  readJson,
  removeGroupMember,
  sendJson,
  updateGroupSettings,
} from "./_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null, req);

  const user = authUserFromReq(req);
  if (!user) return sendJson(res, 401, { message: "Please sign in first." }, req);
  if (user.role !== "ADMIN") {
    return sendJson(res, 403, { message: "Only the college group admin can manage group settings." }, req);
  }

  try {
    if (req.method === "GET") {
      return sendJson(res, 200, await getAdminGroupDetails(), req);
    }

    if (req.method === "PATCH") {
      const body = await readJson(req);
      return sendJson(res, 200, await updateGroupSettings(body), req);
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url, "http://localhost");
      const memberId = url.searchParams.get("memberId");
      return sendJson(res, 200, await removeGroupMember(memberId, user), req);
    }

    return sendJson(res, 405, { message: "Method not allowed" }, req);
  } catch (err) {
    return sendJson(res, 400, { message: err.message }, req);
  }
}
