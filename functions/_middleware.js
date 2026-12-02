// Host-aware redirects for the domain switch. Do not enable this on main
// until Ryan says to go live at onceuponaparkday.com.
//
// - once-upon-a-park-day.pages.dev (production Pages hostname only)
//   301s to the same path on https://onceuponaparkday.com
// - Preview hosts such as launch-prep.once-upon-a-park-day.pages.dev are left alone
// - www → apex is handled by a Cloudflare Redirect Rule in the domain zone
//   (see /workspace/audit/domain-switch-plan.md). A _redirects backup is also shipped.

const PRODUCTION_PAGES_DEV = "once-upon-a-park-day.pages.dev";
const CANONICAL_ORIGIN = "https://onceuponaparkday.com";

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === PRODUCTION_PAGES_DEV) {
    const dest = new URL(url.pathname + url.search, CANONICAL_ORIGIN);
    return Response.redirect(dest.toString(), 301);
  }
  return context.next();
}
