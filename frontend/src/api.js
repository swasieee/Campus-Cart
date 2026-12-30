import {
  cacheListing,
  compressImageToDataUrl,
  localCreateListing,
  localDeleteListing,
  localGetConfig,
  localGetGroup,
  localGetListings,
  localGetMessages,
  localLogin,
  localRegister,
  localRemoveMember,
  localSendMessage,
  localUpdateGroup,
  localUpdateListingStatus,
  localUpdateOffer,
  mergeServerListings,
  mergeServerMessages,
} from "./lib/localStore.js";

const CORE = (import.meta.env.VITE_CORE_API_URL || "").replace(/\/$/, "");
const ENGINE = (import.meta.env.VITE_ENGINE_API_URL || "").replace(/\/$/, "");

export const getToken = () => localStorage.getItem("token");
export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

async function request(base, path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;

  const res = await fetch(base + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let msg;
    try {
      const data = await res.json();
      const d = data.detail ?? data.message ?? data.error;
      msg = typeof d === "string" ? d : d ? JSON.stringify(d) : undefined;
    } catch {
      /* non-JSON error body */
    }
    const err = new Error(msg || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

function isNetworkOrUnavailable(err) {
  return !err.status || err.status >= 500 || err.status === 404;
}

// ---- Private group config & admin ----
export async function getConfig() {
  try {
    return await request(CORE, "/api/config", { auth: Boolean(getToken()) });
  } catch {
    return localGetConfig();
  }
}

export async function getGroupDetails() {
  try {
    return await request(CORE, "/api/group", { auth: true });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localGetGroup();
    throw err;
  }
}

export async function updateGroupSettings(payload) {
  try {
    return await request(CORE, "/api/group", { method: "PATCH", body: payload, auth: true });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localUpdateGroup(payload);
    throw err;
  }
}

export async function removeGroupMember(memberId) {
  try {
    return await request(CORE, `/api/group?memberId=${encodeURIComponent(memberId)}`, {
      method: "DELETE",
      auth: true,
    });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localRemoveMember(memberId);
    throw err;
  }
}

// ---- Auth ----
export async function register(payload) {
  try {
    return await request(CORE, "/api/auth/register", { method: "POST", body: payload });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localRegister(payload);
    throw err;
  }
}

export async function login(payload) {
  try {
    return await request(CORE, "/api/auth/login", { method: "POST", body: payload });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localLogin(payload);
    throw err;
  }
}

// ---- Listings ----
export async function getListings({ department, semester, category } = {}) {
  const params = new URLSearchParams();
  if (department) params.set("department", department);
  if (semester) params.set("semester", semester);
  if (category) params.set("category", category);
  const qs = params.toString();

  try {
    const serverItems = await request(CORE, `/api/listings${qs ? `?${qs}` : ""}`, { auth: true });
    return mergeServerListings(serverItems);
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return localGetListings({ department, semester, category });
  }
}

export async function createListing(payload) {
  try {
    const created = await request(CORE, "/api/listings", { method: "POST", body: payload, auth: true });
    cacheListing(created);
    return created;
  } catch (err) {
    if (isNetworkOrUnavailable(err)) {
      return localCreateListing(payload, getStoredUser());
    }
    throw err;
  }
}

export async function updateListingStatus(id, status) {
  try {
    return await request(CORE, "/api/listings", { method: "PATCH", body: { id, status }, auth: true });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localUpdateListingStatus({ id, status });
    throw err;
  }
}

export async function deleteListing(id) {
  try {
    return await request(CORE, `/api/listings?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    });
  } catch (err) {
    if (isNetworkOrUnavailable(err)) return localDeleteListing(id);
    throw err;
  }
}

// ---- Media upload (unified relative URL storage via CORE server) ----
export async function uploadImages(files) {
  return Promise.all(
    [...files].map(async (file) => {
      const dataUrl = await compressImageToDataUrl(file);
      try {
        const res = await request(CORE, "/api/media/upload", {
          method: "POST",
          body: { filename: file.name, contentType: "image/jpeg", dataUrl },
          auth: true,
        });
        return res.secure_url || dataUrl;
      } catch {
        return dataUrl;
      }
    }),
  );
}

// ---- Search ranking ----
export async function rankTitles(query, items) {
  const payload = { query, items: items.map((l) => ({ id: l.id, title: l.title })), min_score: 0.25 };
  try {
    return await request(CORE, "/api/search/rank", { method: "POST", body: payload, auth: true });
  } catch {
    return request(ENGINE, "/api/search/rank", { method: "POST", body: payload, auth: true });
  }
}

// ---- Chat & Negotiation ----
export async function getMessages(listingId) {
  try {
    const serverMsgs = await request(CORE, `/api/messages?listingId=${encodeURIComponent(listingId)}`, {
      auth: true,
    });
    return mergeServerMessages(listingId, serverMsgs);
  } catch (err) {
    if (err.status === 401 || err.status === 403) throw err;
    return localGetMessages(listingId);
  }
}

export async function sendMessage(payload) {
  try {
    const created = await request(CORE, "/api/messages", { method: "POST", body: payload, auth: true });
    mergeServerMessages(payload.listingId, [created]);
    return created;
  } catch (err) {
    if (isNetworkOrUnavailable(err)) {
      return localSendMessage(payload, getStoredUser());
    }
    throw err;
  }
}

export async function updateOfferStatus(payload) {
  try {
    const updated = await request(CORE, "/api/messages", { method: "PATCH", body: payload, auth: true });
    mergeServerMessages(updated.listingId, [updated]);
    return updated;
  } catch (err) {
    if (isNetworkOrUnavailable(err)) {
      return localUpdateOffer(payload);
    }
    throw err;
  }
}
