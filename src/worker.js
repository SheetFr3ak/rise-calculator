/*
  R.I.S.E. — Rebuild & Army Size Estimator
  Made By Project Sheet/Fr3aks, KS ID Number: 58403730
  File: src/worker.js   Version: v.3.4.0 "Flare"

  This handles Load and Save. It only answers for one exact KS ID at a time.
  There is no way to list or search IDs.
*/

// Save limits for one visitor. Change the numbers here.
const SAVES_PER_HOUR = 20;
const SAVES_PER_DAY = 60;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/profile\/(\d{1,20})$/);

    // Anything that is not Load/Save is a normal web page file.
    if (!match) {
      if (url.pathname.startsWith("/api/")) return reply({ error: "Not found." }, 404);
      return env.ASSETS.fetch(request);
    }
    const id = match[1];

    try {
      if (request.method === "GET") {
        const row = await env.DB.prepare("SELECT data, updated FROM profiles WHERE ks_id = ?").bind(id).first();
        return reply(row ? { profile: JSON.parse(row.data), updated: row.updated } : { profile: null });
      }

      if (request.method === "PUT") {
        if (await tooMany(request, env, id)) {
          return reply({ error: "Too many saves. The limit is " + SAVES_PER_HOUR + " an hour and " +
            SAVES_PER_DAY + " a day. Try again later." }, 429);
        }
        const text = await request.text();
        if (text.length > 5000) return reply({ error: "That save is too large." }, 413);
        let profile;
        try { profile = clean(JSON.parse(text)); }
        catch { return reply({ error: "That save could not be read." }, 400); }

        await env.DB.prepare(
          "INSERT INTO profiles (ks_id, data, updated) VALUES (?1, ?2, ?3) " +
          "ON CONFLICT(ks_id) DO UPDATE SET data = ?2, updated = ?3"
        ).bind(id, JSON.stringify(profile), new Date().toISOString()).run();
        return reply({ ok: true });
      }

      return reply({ error: "Not allowed." }, 405);
    } catch (err) {
      console.error(err);
      return reply({ error: "The database did not answer. Check the setup steps in ReadMe.md." }, 500);
    }
  }
};

// Counts save attempts per visitor. The internet address is scrambled before it is stored.
async function tooMany(request, env, id) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("rise:" + ip));
  const who = [...new Uint8Array(hash)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = new Date();
  const hour = now.toISOString().slice(0, 13);
  const day = hour.slice(0, 10);
  const oldest = new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);

  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS save_limits (who TEXT NOT NULL, period TEXT NOT NULL, " +
    "count INTEGER NOT NULL, last_id TEXT NOT NULL, PRIMARY KEY (who, period))"
  ).run();

  const add = env.DB.prepare(
    "INSERT INTO save_limits (who, period, count, last_id) VALUES (?1, ?2, 1, ?3) " +
    "ON CONFLICT(who, period) DO UPDATE SET count = count + 1, last_id = ?3 RETURNING count"
  );
  const [byHour, byDay] = await env.DB.batch([
    add.bind(who, hour, id),
    add.bind(who, day, id),
    env.DB.prepare("DELETE FROM save_limits WHERE period < ?").bind(oldest)
  ]);

  const over = byHour.results[0].count > SAVES_PER_HOUR || byDay.results[0].count > SAVES_PER_DAY;
  if (over) console.warn("Save limit hit by " + who + " on KS ID " + id);
  return over;
}

// Keep only the fields the page uses, in the shapes it expects.
function clean(p) {
  const num = (v) => Math.max(0, Math.min(999999999, Math.floor(Number(v)) || 0));
  const text = (v) => String(v ?? "").slice(0, 12);
  const isRatio = (r) => Array.isArray(r) && r.length === 3 &&
    r.every((v) => Number.isInteger(v) && v >= 0) && r[0] + r[1] + r[2] === 100;

  const pick = (v, list) => (list.includes(v) ? v : "");
  const tiers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
  const tgs = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

  return {
    size: num(p.size),
    marches: [3, 4, 5, 6].includes(p.marches) ? p.marches : 6,
    mode: p.mode === "even" ? "even" : "lean",
    lead: p.lead === true,
    leadSize: num(p.leadSize),
    // One row per troop level. A page that only sends one number per type still saves.
    groups: [0, 1, 2].map((i) => {
      const list = Array.isArray(p.groups?.[i]) ? p.groups[i] : [{ count: p.have?.[i] }];
      return list.slice(0, 20).map((g) => ({ tier: pick(g?.tier, tiers), tg: pick(g?.tg, tgs), count: num(g?.count) }));
    }),
    camps: [0, 1, 2].map((i) => {
      const c = p.camps?.[i] ?? {};
      return { batch: text(c.batch), hours: text(c.hours), mins: text(c.mins), pct: text(c.pct), tier: tiers.includes(c.tier) ? c.tier : "10" };
    }),
    // One shared speedup pool. Older pages sent one number per camp.
    speed: text(p.speed ?? ([0, 1, 2].reduce((t, i) => t + (parseFloat(p.camps?.[i]?.speed) || 0), 0) || "")),
    batch: text(p.batch),
    perDay: text(p.perDay),
    timing: p.timing === "calc" ? "calc" : "screen",
    buffs: {
      mobilize: p.buffs?.mobilize === true,
      kvk: p.buffs?.kvk === true,
      minister: pick(p.buffs?.minister, ["chief", "noble"])
    },
    maxTier: [0, 1, 2].map((i) => (tiers.includes(p.maxTier?.[i]) && p.maxTier[i] !== "12" ? p.maxTier[i] : "10")),
    tab: p.tab === "other" ? "other" : "bear",
    active: isRatio(p.active) ? p.active : [1, 10, 89],
    custom: (Array.isArray(p.custom) ? p.custom : [])
      .filter((c) => c && isRatio(c.r))
      .slice(-5)
      .map((c) => ({ tab: c.tab === "other" ? "other" : "bear", r: c.r }))
  };
}

function reply(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
