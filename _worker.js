// Counts taps on Amazon links. Stores page, product and kind only: no cookies, no IP, no user data.
// Only /api/click reaches this Worker (see _routes.json); everything else is static.
const OK_ORIGINS = ["https://beforeitbreakshome.com", "https://www.beforeitbreakshome.com"];
const TAG = "beforeitbreak-20";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/click") return env.ASSETS.fetch(request);
    const quiet = { status: 204, headers: { "Cache-Control": "no-store" } };
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
    try {
      const origin = request.headers.get("Origin");
      const originOk = !origin || OK_ORIGINS.includes(origin) || /^https:\/\/[a-z0-9-]+\.before-it-breaks\.pages\.dev$/.test(origin);
      if (!originOk) return new Response(null, quiet);
      const raw = (await request.text()).slice(0, 2000);
      const body = JSON.parse(raw);
      let path = String(body.p || "");
      if (!/^\/[A-Za-z0-9/_.-]{0,100}$/.test(path)) return new Response(null, quiet);
      path = path.replace(/\.html$/, "").replace(/\/index$/, "/");
      if (path.length > 1) path = path.replace(/\/$/, "");
      const link = new URL(String(body.h || ""));
      if (!/(^|\.)amazon\.com$/.test(link.hostname) || link.searchParams.get("tag") !== TAG) return new Response(null, quiet);
      const product = (link.searchParams.get("k") || "").slice(0, 120);
      const kind = body.test === true ? "test" : "click";
      await env.DB.prepare("INSERT INTO clicks (page, product, href, kind) VALUES (?1, ?2, ?3, ?4)")
        .bind(path, product, (link.origin + link.pathname + link.search).slice(0, 300), kind)
        .run();
    } catch (e) {}
    return new Response(null, quiet);
  },
};
