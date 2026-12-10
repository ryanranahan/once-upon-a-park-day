// Cloudflare Pages middleware: runs before every request.
// Sends www.onceuponaparkday.com and the main pages.dev address to
// onceuponaparkday.com with a permanent (301) redirect, keeping the path and
// query, so search engines and visitors only ever see one address for each
// page. Branch and preview addresses (<branch>.once-upon-a-park-day.pages.dev)
// are left alone so reviews keep working.
const CANONICAL_HOST = "onceuponaparkday.com";
const REDIRECT_HOSTS = new Set(["www." + CANONICAL_HOST, "once-upon-a-park-day.pages.dev"]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (REDIRECT_HOSTS.has(url.hostname)) {
    url.hostname = CANONICAL_HOST;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  if (url.pathname === "/sitemap-news.xml") return freshNewsSitemap(await next());
  return next();
}

// The news sitemap is written when the site is built, but Google News only
// wants articles from the last two days. Drop older entries on each request,
// so the file stays correct even when days pass between builds.
const NEWS_WINDOW_MS = 2 * 86400000;
async function freshNewsSitemap(response) {
  if (!response.ok) return response;
  const xml = await response.text();
  const now = Date.now();
  const kept = xml.replace(/\s*<url>[\s\S]*?<\/url>/g, (entry) => {
    const m = entry.match(/<news:publication_date>([^<]+)<\/news:publication_date>/);
    const published = m ? Date.parse(m[1]) : NaN;
    // A date with no time counts from the end of that day (UTC).
    const ends = m && m[1].length === 10 ? published + 86400000 : published;
    return isNaN(published) || now - ends < NEWS_WINDOW_MS ? entry : "";
  });
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "application/xml; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=900");
  headers.delete("Content-Length");
  return new Response(kept, { status: response.status, headers });
}
