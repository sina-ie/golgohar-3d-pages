/* Shows Persian to Iranian visitors and remembers each visitor's own choice.
   - A click on the language switch saves that choice (cookie nbk_lang); from then on every page follows it.
   - With no saved choice, an English page moves to its Persian twin when any of these is true:
     clock on Tehran time, browser lists Persian, Iranian IP (asked from /lang-hint/, see core/geo.py).
   - Persian pages are never moved to English unless the visitor chose English. Search bots are left alone. */
(function () {
  var d = document, KEY = "nbk_lang", HINT = "nbk_hint", lang = d.documentElement.lang;

  function getCookie(name) {
    var m = d.cookie.match("(?:^|; )" + name + "=([^;]*)");
    return m ? m[1] : null;
  }
  function setCookie(name, value, days) {
    d.cookie = name + "=" + value + "; path=/; max-age=" + days * 86400 + "; samesite=lax" +
      (location.protocol === "https:" ? "; secure" : "");
  }

  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".lang a[hreflang], a.lang-m[hreflang]");
    if (a) setCookie(KEY, a.getAttribute("hreflang"), 365);
  }, true);

  if (navigator.webdriver || /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless/i.test(navigator.userAgent)) return;  // webdriver: automated browsers (Lighthouse, AI agents)
  // Inside the review panel's preview (/review/) each language must stay as chosen there.
  try { if (window.top !== window && window.top.location.pathname.indexOf("/review/") === 0) return; } catch (e) {}

  function goTo(code) {
    if (code === lang) return;
    var link = d.querySelector('link[rel="alternate"][hreflang="' + code + '"]');
    if (!link) return; // this page has no twin in that language: stay
    var path = new URL(link.href, location.href).pathname;
    location.replace(path + location.search + location.hash);
  }

  var saved = getCookie(KEY);
  if (saved === "fa" || saved === "en") return goTo(saved);
  if (lang !== "en") return;

  var tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var langs = (navigator.languages || [navigator.language || ""]).join(",");
  if (tz === "Asia/Tehran" || tz === "Iran" || /(^|,)fa(-|,|$)/i.test(langs)) return goTo("fa");

  var hint = getCookie(HINT); // the IP answer, kept for a day so we ask once
  if (hint) { if (hint === "fa") goTo("fa"); return; }
  if (!window.fetch) return;
  fetch("/lang-hint/", { credentials: "same-origin" })
    .then(function (r) { return r.json(); })
    .then(function (j) { setCookie(HINT, j.fa ? "fa" : "en", 1); if (j.fa) goTo("fa"); })
    .catch(function () {});
})();
