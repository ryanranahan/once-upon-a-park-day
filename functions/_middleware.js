// Cloudflare Pages middleware: runs before every request.
// Sends www.onceuponaparkday.com to onceuponaparkday.com with a permanent
// (301) redirect, keeping the path and query, so search engines and visitors
// only ever see one address for each page.
const CANONICAL_HOST = "onceuponaparkday.com";

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === "www." + CANONICAL_HOST) {
    url.hostname = CANONICAL_HOST;
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
