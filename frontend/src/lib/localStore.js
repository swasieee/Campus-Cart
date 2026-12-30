/**
 * Client-side persistence + smart image compression + resilient fallback store
 * so private single-college group features stay responsive even offline.
 */
const KEYS = {
  users: "cc_users_v2",
  listings: "cc_listings_v2",
  messages: "cc_messages_v1",
  settings: "cc_settings_v2",
};

const SEED_IMAGES = {
  101: ["/images/digital-design-book.jpg"],
  102: ["/images/dsa-notes.jpg"],
  103: ["/images/arduino-kit.jpg"],
  104: ["/images/casio-calculator.jpg"],
};

const SEED_SETTINGS = {
  collegeId: "campus-circle",
  collegeName: "Campus Circle",
  inviteCode: "CAMPUS-2026",
  allowedDomains: [],
  privateMode: true,
  strictCollegeLock: true,
  updatedAt: new Date().toISOString(),
};

const SEED_USERS = [
  {
    id: 1,
    name: "Aarav Sharma",
    email: "aarav@gmail.com",
    password: "campus1234",
    department: "CSE",
    semester: 5,
    phone: "919876543210",
    role: "ADMIN",
    verified: true,
    collegeId: "campus-circle",
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
];

const SEED_LISTINGS = [
  {
    id: 101,
    title: "Morris Mano Digital Design (5th Edition)",
    description: "Clean pages, no highlights. Great for Digital Logic in Sem 3.",
    price: 300,
    priceMin: 300,
    priceMax: 380,
    listingType: "SELL",
    category: "Books",
    semester: 3,
    department: "CSE",
    imageUrls: SEED_IMAGES[101],
    sellerName: "Aarav Sharma",
    sellerEmail: "aarav@gmail.com",
    sellerPhone: "919876543210",
    collegeId: "campus-circle",
    status: "AVAILABLE",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 102,
    title: "Data Structures & Algorithms Handwritten Notes",
    description: "Complete semester notes covering trees, graphs, DP, and past exam solutions.",
    price: 100,
    priceMin: 100,
    priceMax: 150,
    listingType: "SELL",
    category: "Notes",
    semester: 3,
    department: "IT",
    imageUrls: SEED_IMAGES[102],
    sellerName: "Diya Nair",
    sellerEmail: "diya.nair@gmail.com",
    sellerPhone: "919811223344",
    collegeId: "campus-circle",
    status: "AVAILABLE",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 103,
    title: "Arduino Uno + Breadboard Lab Kit",
    description: "Includes jumper wires, sensors, and USB cable. Willing to swap for Casio fx-991EX.",
    price: 450,
    priceMin: 450,
    priceMax: 600,
    listingType: "EXCHANGE",
    category: "Lab Equipment",
    semester: 2,
    department: "ECE",
    imageUrls: SEED_IMAGES[103],
    sellerName: "Rohan Verma",
    sellerEmail: "rohan.verma@gmail.com",
    sellerPhone: "919822334455",
    collegeId: "campus-circle",
    status: "AVAILABLE",
    createdAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 104,
    title: "Casio fx-991EX Scientific Calculator",
    description: "Original ClassWiz, barely used, working solar + battery.",
    price: 700,
    priceMin: 700,
    priceMax: 800,
    listingType: "SELL",
    category: "Electronics",
    semester: 1,
    department: "ME",
    imageUrls: SEED_IMAGES[104],
    sellerName: "Meera Iyer",
    sellerEmail: "meera.iyer@gmail.com",
    sellerPhone: "919833445566",
    collegeId: "campus-circle",
    status: "AVAILABLE",
    createdAt: new Date(Date.now() - 21600000).toISOString(),
  },
];

const SEED_MESSAGES = [
  {
    id: 151,
    listingId: 101,
    senderName: "Riya Patel",
    senderEmail: "riya.patel@gmail.com",
    text: "Is the Morris Mano book still available? Can we do ₹320 near the CSE block?",
    offerAmount: 320,
    offerStatus: "PENDING",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

function backfillSeedImages(items) {
  return items.map((item) => {
    if ((!Array.isArray(item.imageUrls) || item.imageUrls.length === 0) && SEED_IMAGES[item.id]) {
      return { ...item, imageUrls: SEED_IMAGES[item.id] };
    }
    return item;
  });
}

function readValue(key, seed) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return key === KEYS.listings && Array.isArray(parsed) ? backfillSeedImages(parsed) : parsed;
    }
  } catch {
    // ignore corrupted cache
  }
  writeValue(key, seed);
  return Array.isArray(seed) ? [...seed] : { ...seed };
}

function writeValue(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors gracefully when caching large server data
  }
}

export function compressImageToDataUrl(file, maxDim = 840, quality = 0.74) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a valid image."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Progressive compression to stay snappy and safely under serverless limits
        let q = quality;
        let result = canvas.toDataURL("image/jpeg", q);
        while (result.length > 360 * 1024 && q > 0.42) {
          q -= 0.08;
          result = canvas.toDataURL("image/jpeg", q);
        }
        resolve(result);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function localGetConfig() {
  const settings = readValue(KEYS.settings, SEED_SETTINGS);
  return {
    collegeId: settings.collegeId || "campus-circle",
    collegeName: settings.collegeName,
    privateMode: settings.privateMode,
    strictCollegeLock: true,
    requiresInviteCode: true,
    allowedDomains: settings.allowedDomains || [],
    serverMode: "private-local",
    storage: "local-browser",
    listingCount: readValue(KEYS.listings, SEED_LISTINGS).length,
    memberCount: readValue(KEYS.users, SEED_USERS).length,
  };
}

export function localGetGroup() {
  const settings = readValue(KEYS.settings, SEED_SETTINGS);
  const members = readValue(KEYS.users, SEED_USERS).map(({ password: _, ...u }) => u);
  return {
    settings,
    serverMode: "private-local",
    storage: "local-browser",
    members,
  };
}

export function localUpdateGroup(patch) {
  const current = readValue(KEYS.settings, SEED_SETTINGS);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = (n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  const next = {
    ...current,
    collegeName: patch.collegeName !== undefined ? String(patch.collegeName).trim() || current.collegeName : current.collegeName,
    inviteCode: patch.regenerateCode
      ? `CLG-${rand(4)}-${rand(4)}`
      : patch.inviteCode !== undefined
      ? String(patch.inviteCode).trim().toUpperCase().replace(/[^A-Z0-9-]/g, "")
      : current.inviteCode,
    allowedDomains:
      patch.allowedDomains !== undefined
        ? String(patch.allowedDomains)
            .split(",")
            .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
            .filter(Boolean)
        : current.allowedDomains,
    privateMode: typeof patch.privateMode === "boolean" ? patch.privateMode : current.privateMode,
    strictCollegeLock: true,
    updatedAt: new Date().toISOString(),
  };
  writeValue(KEYS.settings, next);
  return localGetGroup();
}

export function localRemoveMember(memberId) {
  const users = readValue(KEYS.users, SEED_USERS).filter((u) => Number(u.id) !== Number(memberId));
  writeValue(KEYS.users, users);
  return localGetGroup();
}

export function mergeServerListings(serverItems) {
  const merged = backfillSeedImages([...serverItems]).sort((a, b) => Number(b.id) - Number(a.id));
  writeValue(KEYS.listings, merged);
  return merged;
}

export function cacheListing(item) {
  const local = readValue(KEYS.listings, SEED_LISTINGS);
  writeValue(KEYS.listings, [item, ...local.filter((i) => i.id !== item.id)]);
}

export function localGetListings({ department, semester, category } = {}) {
  const items = readValue(KEYS.listings, SEED_LISTINGS);
  return items.filter((item) => {
    if (department && item.department !== department) return false;
    if (semester && String(item.semester) !== String(semester)) return false;
    if (category && item.category !== category) return false;
    return true;
  });
}

export function localCreateListing(payload, user) {
  const items = readValue(KEYS.listings, SEED_LISTINGS);
  const created = {
    id: Date.now(),
    ...payload,
    sellerName: user?.name || "Student",
    sellerEmail: user?.email || "",
    sellerPhone: user?.phone || "",
    status: "AVAILABLE",
    createdAt: new Date().toISOString(),
  };
  writeValue(KEYS.listings, [created, ...items]);
  return created;
}

export function localUpdateListingStatus({ id, status }) {
  const items = readValue(KEYS.listings, SEED_LISTINGS);
  const next = items.map((i) => (Number(i.id) === Number(id) ? { ...i, status } : i));
  writeValue(KEYS.listings, next);
  return next.find((i) => Number(i.id) === Number(id));
}

export function localDeleteListing(id) {
  const items = readValue(KEYS.listings, SEED_LISTINGS).filter((i) => Number(i.id) !== Number(id));
  writeValue(KEYS.listings, items);
  return { deleted: true, id: Number(id) };
}

export function localRegister(payload) {
  const settings = readValue(KEYS.settings, SEED_SETTINGS);
  const submittedCode = String(payload.inviteCode || "").trim().toUpperCase();
  if (submittedCode !== String(settings.inviteCode).trim().toUpperCase()) {
    throw new Error("Invalid college group invite code. Ask your group admin for the code.");
  }

  const email = String(payload.email || "").trim().toLowerCase();
  const allowedDomains = settings.allowedDomains || [];
  if (allowedDomains.length > 0) {
    const domain = email.split("@")[1] || "";
    const ok = allowedDomains.some((d) => domain === d || domain.endsWith(`.${d}`));
    if (!ok) {
      throw new Error(`Only verified college email domains are allowed: ${allowedDomains.map((d) => `@${d}`).join(", ")}`);
    }
  }

  const users = readValue(KEYS.users, SEED_USERS);
  if (users.some((u) => u.email === email)) {
    throw new Error("An account with this email already exists. Please log in.");
  }
  const user = {
    id: Date.now(),
    name: payload.name || email.split("@")[0],
    email,
    password: payload.password,
    department: payload.department || "CSE",
    semester: Number(payload.semester) || 3,
    phone: String(payload.phone || "").replace(/\D/g, ""),
    role: users.length === 0 ? "ADMIN" : "MEMBER",
    verified: true,
    collegeId: settings.collegeId,
    createdAt: new Date().toISOString(),
  };
  writeValue(KEYS.users, [...users, user]);
  const { password: _, ...safeUser } = user;
  return { token: `local-${user.id}`, user: safeUser };
}

export function localLogin(payload) {
  const users = readValue(KEYS.users, SEED_USERS);
  const email = String(payload.email || "").trim().toLowerCase();
  const found = users.find((u) => u.email === email && u.password === payload.password);
  if (!found) throw new Error("Invalid email or password.");
  const { password: _, ...safeUser } = found;
  return { token: `local-${found.id}`, user: safeUser };
}

export function mergeServerMessages(listingId, serverMsgs) {
  const all = readValue(KEYS.messages, SEED_MESSAGES);
  const byId = new Map(all.map((m) => [m.id, m]));
  for (const m of serverMsgs) byId.set(m.id, m);
  const merged = [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id));
  writeValue(KEYS.messages, merged);
  return merged.filter((m) => Number(m.listingId) === Number(listingId));
}

export function localGetMessages(listingId) {
  const all = readValue(KEYS.messages, SEED_MESSAGES);
  return all.filter((m) => Number(m.listingId) === Number(listingId));
}

export function localSendMessage({ listingId, text, offerAmount }, user) {
  const all = readValue(KEYS.messages, SEED_MESSAGES);
  const msg = {
    id: Date.now(),
    listingId: Number(listingId),
    senderName: user?.name || "Student",
    senderEmail: user?.email || "",
    text: text || `Offered ₹${offerAmount}`,
    offerAmount: offerAmount !== undefined && offerAmount !== null && offerAmount !== "" ? Number(offerAmount) : null,
    offerStatus: offerAmount !== undefined && offerAmount !== null && offerAmount !== "" ? "PENDING" : null,
    createdAt: new Date().toISOString(),
  };
  writeValue(KEYS.messages, [...all, msg]);
  return msg;
}

export function localUpdateOffer({ messageId, offerStatus }) {
  const all = readValue(KEYS.messages, SEED_MESSAGES);
  const next = all.map((m) => (Number(m.id) === Number(messageId) ? { ...m, offerStatus } : m));
  writeValue(KEYS.messages, next);
  return next.find((m) => Number(m.id) === Number(messageId));
}
