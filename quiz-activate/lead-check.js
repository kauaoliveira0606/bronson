/* Phone + email checks for every opt-in. The same file runs in the browser and
   inside the n8n opt-in workflow (node "Check Lead"). Edit here, then update both. */
var LeadCheck = (function () {
  var BAD_PHONE = "That number isn't valid. Enter your real mobile number.";
  var TOLL = "Enter a mobile number, not a toll-free number.";
  var BAD_FORMAT = "That email doesn't look right. Check it and try again.";
  var JUNK_MSG = "Use your real email address so we can send your call details.";
  var NO_MAIL = "That email domain can't receive mail. Check it and try again.";
  var JUNK = /^(test|testing|tester|asdf|asdfasdf|asdfg|asdfgh|asdfghjkl|qwerty|qwertyuiop|fake|fakeemail|none|noemail|1234|12345|123456)\d*$/;
  var DISPOSABLE = "mailinator.com guerrillamail.com guerrillamail.info grr.la sharklasers.com 10minutemail.com tempmail.com temp-mail.org tempmailo.com yopmail.com throwawaymail.com trashmail.com getnada.com maildrop.cc dispostable.com fakeinbox.com mintemail.com mohmal.com emailondeck.com moakt.com mailnesia.com spam4.me example.com test.com".split(" ");
  var COMMON = ["gmail.com", "yahoo.com", "icloud.com", "hotmail.com", "outlook.com", "aol.com"];
  /* real providers that sit one letter away from a common one */
  var REAL = ["mail.com", "email.com", "ymail.com", "gmx.com", "aon.com", "aoc.com"];

  function run(d, len) {
    var up = 1, down = 1;
    for (var i = 1; i < d.length; i++) {
      var step = (d.charCodeAt(i) - d.charCodeAt(i - 1) + 10) % 10;
      up = step === 1 ? up + 1 : 1;
      down = step === 9 ? down + 1 : 1;
      if (up >= len || down >= len) return true;
    }
    return false;
  }
  function fail(error) { return { ok: false, error: error }; }

  /* US/Canada rules for 10 digits (or 11 starting with 1). Anything typed with
     + and another country code is checked as an international number. */
  function phone(raw) {
    var s = String(raw || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim();
    if (!/^\+?[\d\s().\-]+$/.test(s)) return fail(BAD_PHONE);
    var d = s.replace(/\D/g, "");
    var plus = s.charAt(0) === "+";
    if (/(\d)\1{6}/.test(d) || run(d, 9)) return fail(BAD_PHONE);
    if (plus && d.charAt(0) !== "1") {
      if (d.length < 9 || d.length > 15 || d.charAt(0) === "0") return fail(BAD_PHONE);
      return { ok: true, value: "+" + d };
    }
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    if (d.length !== 10) return fail(!plus && (d.length > 10 || d.charAt(0) === "0") ? BAD_PHONE + " Outside the US or Canada? Start with + and your country code." : BAD_PHONE);
    var area = d.slice(0, 3), mid = d.slice(3, 6);
    if (/^(800|833|844|855|866|877|888|900)$/.test(area)) return fail(TOLL);
    if (/^[01]/.test(area) || /^[01]/.test(mid)) return fail(BAD_PHONE);
    if (/^\d11$/.test(area) || area.charAt(1) === "9") return fail(BAD_PHONE);
    if (mid === "555" && d.slice(6, 8) === "01") return fail(BAD_PHONE);
    return { ok: true, value: "+1" + d };
  }

  /* live formatting: (XXX) XXX-XXXX. International and over-long input is left as typed. */
  function format(v) {
    var s = String(v || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "");
    var d = s.replace(/\D/g, "");
    var plus = s.trim().charAt(0) === "+";
    if (plus && d.charAt(0) !== "1") return s.replace(/[^\d+\s().\-]/g, "");
    if (d.charAt(0) === "1") {
      if (d.length !== 11) return s.replace(/[^\d+\s().\-]/g, "");
      d = d.slice(1);
    }
    if (d.length > 10 || d.charAt(0) === "0") return s.replace(/[^\d+\s().\-]/g, "");
    if (d.length <= 3) return d ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  /* one insert, delete, swap or neighbour transposition */
  function oneAway(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      return a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  /* format, junk name, throwaway domain, typo. mailDomain() runs last (needs the network). */
  function email(raw) {
    var s = String(raw || "").trim().toLowerCase();
    var m = /^([a-z0-9._%+'\-]+)@((?:[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?\.)+[a-z]{2,})$/.exec(s);
    if (!m || /^\.|\.$|\.\./.test(m[1])) return fail(BAD_FORMAT);
    var name = m[1], domain = m[2];
    if (JUNK.test(name.split("+")[0].replace(/[._\-]/g, ""))) return fail(JUNK_MSG);
    if (DISPOSABLE.indexOf(domain) > -1) return fail(JUNK_MSG);
    if (COMMON.indexOf(domain) === -1 && REAL.indexOf(domain) === -1) {
      var fixed = domain.replace(/\.(con|cmo|vom|comm|ocm)$/, ".com");
      for (var i = 0; i < COMMON.length; i++) {
        if (fixed === COMMON[i] || oneAway(fixed, COMMON[i])) {
          var sug = name + "@" + COMMON[i];
          return { ok: false, error: "Did you mean " + sug + "?", suggestion: sug };
        }
      }
    }
    return { ok: true, value: s, domain: domain };
  }

  /* Can the domain receive mail? get(url) resolves to DNS-over-HTTPS JSON.
     A lookup that fails for network reasons lets the lead through. */
  async function mailDomain(domain, get) {
    if (COMMON.indexOf(domain) > -1) return { ok: true };
    var base = "https://dns.google/resolve?name=" + encodeURIComponent(domain) + "&type=";
    try {
      var mx = await get(base + "MX");
      if (mx.Status === 3) return fail(NO_MAIL);
      if (mx.Status !== 0) return { ok: true };
      var recs = (mx.Answer || []).filter(function (r) { return r.type === 15; });
      if (recs.length) {
        return recs.some(function (r) { return !/^\d+\s+\.$/.test(r.data); }) ? { ok: true } : fail(NO_MAIL);
      }
      var a = await get(base + "A");
      if (a.Status === 0 && !(a.Answer || []).some(function (r) { return r.type === 1; })) return fail(NO_MAIL);
      return { ok: true };
    } catch (e) { return { ok: true }; }
  }

  /* everything, in order. Resolves to {ok, email, phone} or {ok:false, field, error, suggestion} */
  async function check(lead, get) {
    var e = email(lead.email);
    if (!e.ok) return { ok: false, field: "email", error: e.error, suggestion: e.suggestion };
    var p = phone(lead.phone);
    if (!p.ok) return { ok: false, field: "phone", error: p.error };
    var d = await mailDomain(e.domain, get);
    if (!d.ok) return { ok: false, field: "email", error: d.error };
    return { ok: true, email: e.value, phone: p.value };
  }

  function browserGet(url) {
    var c = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (c) c.abort(); }, 3000);
    return fetch(url, c ? { signal: c.signal } : {}).then(function (r) { clearTimeout(t); return r.json(); });
  }

  /* format the phone box while the lead types */
  function attach(input) {
    function apply(e) {
      var deleting = e && /^delete/.test(e.inputType || "");
      if (deleting || (e && input.selectionStart !== input.value.length)) return;
      input.value = format(input.value);
    }
    input.addEventListener("input", apply);
    input.addEventListener("change", function () { input.value = format(input.value); });
  }

  /* put an error (with a one-tap email fix) into box */
  function showError(box, result, emailInput) {
    box.textContent = "";
    if (!result.suggestion) { box.textContent = result.error; return; }
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = result.error + " Tap to fix";
    b.style.cssText = "background:none;border:0;padding:6px 0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer;width:100%";
    b.addEventListener("click", function () { emailInput.value = result.suggestion; box.textContent = ""; box.className = box.className.replace(/\berr\b/, ""); });
    box.appendChild(b);
  }

  return { phone: phone, format: format, email: email, mailDomain: mailDomain, check: check, browserGet: browserGet, attach: attach, showError: showError };
})();
