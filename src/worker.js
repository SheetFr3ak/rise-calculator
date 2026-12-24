/*
  R.I.S.E. — Rebuild & Army Size Estimator
  Made By Project Sheet/Fr3aks, KS ID Number: 58403730
  File: src/worker.js   Version: v.1.0.0 "Phoenix"

  This handles Load and Save. It only answers for one exact KS ID at a time.
  There is no way to list or search IDs.
*/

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

// Keep only the fields the page uses, in the shapes it expects.
function clean(p) {
  const num = (v) => Math.max(0, Math.min(999999999, Math.floor(Number(v)) || 0));
  const text = (v) => String(v ?? "").slice(0, 12);
  const isRatio = (r) => Array.isArray(r) && r.length === 3 &&
    r.every((v) => Number.isInteger(v) && v >= 0) && r[0] + r[1] + r[2] === 100;

  return {
    size: num(p.size),
    marches: [3, 4, 5, 6].includes(p.marches) ? p.marches : 6,
    mode: p.mode === "even" ? "even" : "lean",
    have: [0, 1, 2].map((i) => num(p.have?.[i])),
    camps: [0, 1, 2].map((i) => {
      const c = p.camps?.[i] ?? {};
      return { batch: text(c.batch), hours: text(c.hours), mins: text(c.mins), speed: text(c.speed) };
    }),
    perDay: text(p.perDay),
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
