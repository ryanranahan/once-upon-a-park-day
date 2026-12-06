// Checklist email signup. Every form marked [data-signup] gets this behavior.
// data-provider="web3forms": the browser posts to Web3Forms, which emails the signup to Ryan.
// data-provider="kit": the browser posts to /api/subscribe (functions/api/subscribe.js), which adds the person to the Kit form.
// On success the form is swapped for a thank-you panel with the PDF download link.
(function () {
  if (window.__checklistSignup) return;
  window.__checklistSignup = true;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params);
  }

  function setup(form) {
    var box = form.closest(".checklist-signup");
    var done = box.querySelector(".signup-done");
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var label = button.textContent;
    var email = form.querySelector('input[type="email"]');
    var consent = form.querySelector('input[name="consent"]');
    var provider = form.getAttribute("data-provider");
    var location = form.getAttribute("data-location") || "";
    var tried = false;

    function setError(input, message) {
      var err = document.getElementById(input.id + "-error");
      var wrap = input.closest(".field");
      if (err) { err.hidden = !message; err.textContent = message || ""; }
      if (wrap) wrap.classList.toggle("is-invalid", !!message);
      if (message) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
      return !message;
    }
    function checkEmail() {
      var v = email.value.trim();
      return setError(email, !v ? "Please enter your email address." : (!EMAIL.test(v) ? "Please check your email address." : ""));
    }
    function checkConsent() {
      return setError(consent, consent.checked ? "" : "Please tick the box so I can email you.");
    }
    function showStatus(type, text) {
      status.hidden = !text;
      status.className = "form-status " + type;
      status.textContent = text;
    }

    email.addEventListener("input", function () { if (tried) checkEmail(); });
    consent.addEventListener("change", function () { if (tried) checkConsent(); });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      tried = true;
      var okEmail = checkEmail();
      var okConsent = checkConsent();
      if (!okEmail || !okConsent) {
        showStatus("error", "Please fix the highlighted fields and try again.");
        (okEmail ? consent : email).focus();
        return;
      }
      button.disabled = true;
      button.textContent = "Sending…";
      showStatus("pending", "");

      var data = new FormData(form);
      data.set("email", email.value.trim());
      var request;
      if (provider === "kit") {
        request = fetch("/api/subscribe", { method: "POST", body: data, headers: { Accept: "application/json" } });
      } else {
        // Web3Forms uses replyto so Ryan can reply straight to the subscriber.
        data.set("replyto", email.value.trim());
        request = fetch("https://api.web3forms.com/submit", { method: "POST", body: data, headers: { Accept: "application/json" } });
      }
      request
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; }); })
        .then(function (r) {
          if (r.ok && r.body && r.body.success !== false) {
            track("generate_lead", { lead_source: "first_trip_checklist", form_location: location });
            form.hidden = true;
            box.querySelector(".signup-copy").hidden = true;
            done.hidden = false;
            done.focus();
          } else {
            throw new Error((r.body && r.body.message) || "");
          }
        })
        .catch(function (err) {
          showStatus("error", (err && err.message) || "Something went wrong. Please try again, or email hello@onceuponaparkday.com.");
          button.disabled = false;
          button.textContent = label;
        });
    });
  }

  document.querySelectorAll("form[data-signup]").forEach(setup);
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("[data-checklist-download]");
    if (link) track("file_download", { file_name: "first-disney-trip-checklist.pdf", link_url: link.href });
  });
})();
