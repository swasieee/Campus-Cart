import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".campus-exchange-vercel-db.json");
const JWT_SECRET = process.env.JWT_SECRET || "campus-exchange-dev-secret-change-in-prod";
const CAMPUS_EMAIL = /^[A-Za-z0-9._%+-]+@college\.edu$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("base64");
  const hash = crypto.pbkdf2Sync(password, Buffer.from(salt, "base64"), 65536, 32, "sha256").toString("base64");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, expected] = stored.split(":", 2);
  const actual = crypto.pbkdf2Sync(password, Buffer.from(salt, "base64"), 65536, 32, "sha256");
  const expectedBuf = Buffer.from(expected, "base64");
  return actual.length === expectedBuf.length && crypto.timingSafeEqual(actual, expectedBuf);
}

export function createJwt(userId, email) {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const input = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: userId, email, iat: now, exp: now + 7 * 86400 })}`;
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(input).digest("base64url");
  return `${input}.${sig}`;
}

export function verifyJwt(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const expected = crypto.createHmac("sha256", JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest();
    const actual = Buffer.from(parts[2], "base64url");
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return typeof payload.sub === "number" ? payload.sub : null;
  } catch {
    return null;
  }
}

function seedState() {
  let nextUserId = 1;
  let nextListingId = 1;
  const users = [];
  const listings = [];
  const now = new Date().toISOString();

  const addUser = (name, email, password, department, semester, phone, bio) => {
    const u = {
      id: nextUserId++,
      name,
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      department,
      semester,
      phone,
      bio,
      avatarUrl: "",
      createdAt: now,
    };
    users.push(u);
    return u;
  };

  const addListing = (seller, title, description, price, listingType, category, semester, department, imageUrls) => {
    listings.push({
      id: nextListingId++,
      title,
      description,
      price,
      listingType,
      category,
      semester,
      department,
      imageUrls,
      sellerId: seller.id,
      sellerName: seller.name,
      sellerPhone: seller.phone,
      status: "AVAILABLE",
      createdAt: now,
    });
  };

  const aarav = addUser("Aarav Sharma", "aarav@college.edu", "campus1234", "CSE", 5, "919876543210",
    "CSE undergrad selling clean textbooks, electronics, and organized semester notes.");
  const diya = addUser("Diya Nair", "diya@college.edu", "campus1234", "ECE", 4, "919812345678",
    "Hardware tinkerer in ECE. Open to swapping microcontrollers and lab gear.");
  const rohan = addUser("Rohan Verma", "rohan@college.edu", "campus1234", "ME", 6, "919823456789",
    "Mechanical student passing on 1st-year drafting sets, physics books, and lab coats.");
  const ananya = addUser("Ananya Iyer", "ananya@college.edu", "campus1234", "EEE", 4, "919834567890",
    "EEE student trading multimeters, soldering stations, and tabbed exam binders.");

  addListing(rohan, "Fundamentals of Physics (Halliday & Resnick) + Handouts",
    "Hardcover edition with clean pages plus printed mechanics and electromagnetism course handouts.",
    380, "SELL", "Books", 1, "ME", ["/images/physics-textbook.jpg"]);
  addListing(rohan, "White Cotton Lab Coat (Size M, Clean)",
    "Full-sleeve cotton lab coat worn for one semester of Chemistry & Workshop labs.",
    260, "SELL", "Other", 1, "Other", ["/images/lab-coat.jpg"]);
  addListing(diya, "Casio fx-991EX Classwiz Scientific Calculator",
    "Authentic Casio scientific calculator in great condition, solar + battery both working.",
    650, "SELL", "Lab Equipment", 2, "ECE", ["/images/casio-calculator.jpg"]);
  addListing(rohan, "Precision Drafting Compass Set + Technical Ruler",
    "Complete engineering drawing instruments with metal dividers, ruler, and scales.",
    320, "SELL", "Stationery", 2, "ME", ["/images/drafting-kit.jpg"]);
  addListing(aarav, "Data Structures & Algorithms Spiral Notes",
    "Handwritten spiral-bound lecture notes covering trees, graphs, and DP with solved PYQs.",
    120, "SELL", "Notes", 3, "CSE", ["/images/spiral-notes.jpg"]);
  addListing(rohan, "Rechargeable LED Study Desk Lamp",
    "Compact cordless LED table lamp with warm & bright modes for late-night hostel study.",
    340, "SELL", "Other", 3, "Other", ["/images/desk-lamp.jpg"]);
  addListing(diya, "Arduino Uno + Breadboard & Jumper Wires",
    "Mounted Arduino Uno R3 on acrylic base with full breadboard and jumper wire bundle. Tested.",
    0, "EXCHANGE", "Electronics", 4, "ECE", ["/images/arduino-kit.jpg", "/images/jumper-wires.jpg"]);
  addListing(ananya, "ANENG AN870 Digital Multimeter + Probes & Case",
    "True-RMS auto-ranging multimeter with zip carrying pouch, test leads, and alligator clips.",
    480, "SELL", "Lab Equipment", 4, "EEE", ["/images/multimeter-1.jpg", "/images/multimeter-2.jpg"]);
  addListing(ananya, "Ring Binder with Tabbed Exam Prep Notes",
    "Thick D-ring binder organized with yellow section dividers for Structural & Circuit prep.",
    140, "SELL", "Notes", 4, "CE", ["/images/study-binder.jpg"]);
  addListing(ananya, "Hakko 936 ESD Soldering Station + Iron Stand",
    "Temperature-controlled soldering station with iron holder and sponge tray. Works reliably.",
    850, "SELL", "Lab Equipment", 5, "EEE", ["/images/soldering-station.jpg"]);
  addListing(aarav, "Logitech M705 Wireless Mouse + Unifying Receiver",
    "Ergonomic wireless mouse with hyper-fast scroll wheel and USB nano receiver included.",
    550, "SELL", "Electronics", 5, "CSE", ["/images/logitech-mouse.jpg"]);
  addListing(aarav, "Raspberry Pi 4 Model B (4GB RAM, Boxed)",
    "Lightly used for an IoT mini-project, comes in original retail box.",
    2400, "SELL", "Electronics", 6, "CSE", ["/images/raspberry-pi-4.jpg"]);
  addListing(ananya, "Wacom Intuos Pen Drawing Tablet + Stylus",
    "Great for CAD sketching, circuit annotations, and digital note-taking. USB cable attached.",
    1850, "SELL", "Stationery", 6, "CE", ["/images/wacom-tablet.jpg"]);
  addListing(aarav, "Split Ergonomic Mechanical Keyboard (Bamboo Case)",
    "Custom wired split keyboard with tactile switches. Open to swapping for an SSD or monitor.",
    0, "EXCHANGE", "Electronics", 7, "CSE", ["/images/ergo-keyboard.jpg"]);
  addListing(diya, "Logitech G903 Lightspeed Wireless Mouse + Receiver",
    "Responsive wireless mouse with USB dongle, great for CAD and final-year project setups.",
    1600, "SELL", "Electronics", 7, "ECE", ["/images/logitech-g903.jpg"]);
  addListing(aarav, "SanDisk Extreme Portable SSD (1TB, USB-C)",
    "Rugged external NVMe SSD used for capstone ML datasets, wiped and tested healthy.",
    3200, "SELL", "Electronics", 8, "CSE", ["/images/sandisk-ssd.jpg"]);
  addListing(rohan, "The C Programming Language (Kernighan & Ritchie, 2nd Ed.)",
    "Classic ANSI C reference paperback (Spanish/Intl edition), crisp pages for interview prep.",
    290, "SELL", "Books", 8, "CSE", ["/images/c-book.jpg"]);

  return { nextUserId, nextListingId, users, listings };
}

let memoryState = null;

export function getState() {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(DB_PATH)) {
      memoryState = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
      return memoryState;
    }
  } catch {
    /* ignore corrupt tmp file */
  }
  memoryState = seedState();
  saveState(memoryState);
  return memoryState;
}

export function saveState(state) {
  memoryState = state;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state), "utf8");
  } catch {
    /* read-only fs fallback uses memoryState */
  }
}

export const publicUser = ({ passwordHash: _, ...rest }) => rest;
export const publicSellerProfile = ({ passwordHash: _, email: __, ...rest }) => rest;

export function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

export function sendJson(res, status, data) {
  setCors(res);
  if (status === 204) {
    res.status(204).end();
    return;
  }
  res.status(status).json(data);
}

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

export function requireAuth(req, res) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) {
    sendJson(res, 401, { message: "Authentication required." });
    return null;
  }
  const userId = verifyJwt(auth.slice(7).trim());
  if (!userId) {
    sendJson(res, 401, { message: "Invalid or expired token." });
    return null;
  }
  const state = getState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    sendJson(res, 401, { message: "User no longer exists." });
    return null;
  }
  return { state, user };
}

export { CAMPUS_EMAIL, hashPassword, verifyPassword };
