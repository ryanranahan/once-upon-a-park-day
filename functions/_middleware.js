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
  return next();
}
