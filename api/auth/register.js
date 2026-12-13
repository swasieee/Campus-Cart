import { CAMPUS_EMAIL, createJwt, getState, hashPassword, publicUser, readBody, saveState, sendJson } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" });

  try {
    const body = await readBody(req);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const department = String(body.department || "Other").trim();
    const semester = Number(body.semester);
    const phone = String(body.phone || "").replace(/\D/g, "");

    if (!name) return sendJson(res, 400, { message: "name is required" });
    if (!CAMPUS_EMAIL.test(email)) return sendJson(res, 400, { message: "Use your campus email ending in @college.edu." });
    if (password.length < 8) return sendJson(res, 400, { message: "Password must be at least 8 characters." });
    if (!(semester >= 1 && semester <= 8)) return sendJson(res, 400, { message: "semester must be between 1 and 8" });
    if (phone.length < 10 || phone.length > 15) {
      return sendJson(res, 400, { message: "Enter a valid WhatsApp number with country code (digits only)." });
    }

    const state = getState();
    if (state.users.some((u) => u.email === email)) {
      return sendJson(res, 409, { message: "An account with this email already exists." });
    }

    const user = {
      id: state.nextUserId++,
      name,
      email,
      passwordHash: hashPassword(password),
      department,
      semester,
      phone,
      bio: "",
      avatarUrl: "",
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    saveState(state);
    const token = createJwt(user.id, user.email);
    return sendJson(res, 201, { token, user: publicUser(user) });
  } catch (err) {
    return sendJson(res, 400, { message: err.message });
  }
}
