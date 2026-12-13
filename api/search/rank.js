import { readBody, sendJson } from "../_store.js";

function scoreTitle(query, title) {
  const q = String(query || "").toLowerCase();
  const t = String(title || "").toLowerCase();
  if (!q || !t) return 0;

  let prev = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= q.length; i++) {
    const curr = [i];
    for (let j = 1; j <= t.length; j++) {
      curr.push(Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (q[i - 1] !== t[j - 1] ? 1 : 0)));
    }
    prev = curr;
  }
  let score = 1 - prev[t.length] / Math.max(q.length, t.length);
  if (t.includes(q)) {
    score = Math.max(score, 0.85 + (0.15 * q.length) / t.length);
  }
  return score;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 204, null);
  if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" });

  try {
    const body = await readBody(req);
    const query = String(body.query || "");
    const items = Array.isArray(body.items) ? body.items : [];
    const minScore = typeof body.min_score === "number" ? body.min_score : 0;

    const ranked = items
      .map((item) => ({ id: item.id, score: Math.round(scoreTitle(query, item.title) * 10000) / 10000 }))
      .filter((s) => s.score >= minScore)
      .sort((a, b) => b.score - a.score);

    return sendJson(res, 200, {
      ranked,
      ids: ranked.map((r) => r.id),
      engine: "vercel-js",
    });
  } catch (err) {
    return sendJson(res, 400, { message: err.message });
  }
}
