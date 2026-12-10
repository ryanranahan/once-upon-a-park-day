// Cloudflare Pages Function: POST /api/subscribe
// Adds a checklist signup to Ryan's Kit form. Used when site.newsletter.provider is "kit".
// Kit accepts a plain form post to https://app.kit.com/forms/<form id>/subscriptions
// (the same address its own embed code uses), so no API key is needed: only the form ID,
// which is public anyway. Set it here, or as the KIT_FORM_ID variable in Cloudflare Pages.
const KIT_FORM_ID = "10290456";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reply(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function onRequestPost({ request, env }) {
  const formId = String((env && env.KIT_FORM_ID) || KIT_FORM_ID).trim();
  if (!/^\d+$/.test(formId)) {
    return reply(503, { success: false, message: "Signups are paused for a moment. Please email hello@onceuponaparkday.com and I'll send the checklist." });
  }

  let data;
  try {
    data = await request.formData();
  } catch {
    return reply(400, { success: false, message: "Something went wrong. Please try again." });
  }

  // Bots tick the hidden box; pretend it worked and drop it.
  if (data.get("botcheck")) return reply(200, { success: true });

  const email = String(data.get("email") || "").trim();
  const firstName = String(data.get("first_name") || "").trim().slice(0, 100);
  if (!EMAIL.test(email) || email.length > 200) {
    return reply(400, { success: false, message: "Please check your email address." });
  }
  if (!data.get("consent")) {
    return reply(400, { success: false, message: "Please tick the box so I can email you." });
  }

  const body = new URLSearchParams({ email_address: email });
  if (firstName) body.set("fields[first_name]", firstName);
  const page = String(data.get("signup_page") || "");
  if (page.startsWith("/")) body.set("referrer", "https://onceuponaparkday.com" + page);

  try {
    const res = await fetch(`https://app.kit.com/forms/${formId}/subscriptions`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body,
      redirect: "manual",
    });
    let result = null;
    try { result = await res.json(); } catch { /* Kit may answer with a redirect or HTML */ }
    const ok = (res.status >= 200 && res.status < 400) && !(result && result.status && result.status !== "success");
    if (ok) return reply(200, { success: true });
    console.log("Kit signup failed", res.status, result && JSON.stringify(result).slice(0, 300));
  } catch (err) {
    console.log("Kit signup error", String(err));
  }
  return reply(502, { success: false, message: "Something went wrong. Please try again, or email hello@onceuponaparkday.com." });
}
