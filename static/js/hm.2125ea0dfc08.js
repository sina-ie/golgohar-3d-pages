// Click and scroll recorder for the admin's Heatmaps and Visitors tabs (heatmap/ app). Visitors only: admins
// never get this file. Sends small beacons (soon after a click, and when the page is left or hidden): clicks
// (page position plus the clicked element and the spot inside it), how far
// down the page was seen, and how long it was on screen. An anonymous visitor id (random, kept in localStorage,
// no cookie) lets the admin see one visitor's path and whether they came back; the server adds the IP.
(() => {
  "use strict";
  const url = document.currentScript && document.currentScript.dataset.url;
  if (!url || !navigator.sendBeacon || window.top !== window) return;
  const w = window.innerWidth;
  const device = w < 768 ? "m" : w < 1100 ? "t" : "d";
  const root = document.documentElement;
  const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
  let visitor = "";
  try {
    visitor = localStorage.getItem("nbk_vid") || "";
    if (!/^[a-z0-9]{8,16}$/i.test(visitor)) { visitor = rand(); localStorage.setItem("nbk_vid", visitor); }
  } catch { visitor = ""; /* storage blocked: the view is still counted, without a visitor */ }
  const view = rand();
  let clicks = [];
  let seen = 0;
  let counted = false;
  let sent = "";                       // seen + seconds of the last beacon, to skip repeats with nothing new
  let shown = 0;                       // ms on screen so far
  let since = document.visibilityState === "visible" ? Date.now() : 0;

  const look = () => { seen = Math.max(seen, Math.round(window.scrollY + window.innerHeight)); };
  look();
  window.addEventListener("scroll", look, { passive: true });
  // Clicks are sent soon after they happen, not only when the page is left: a click on a link starts loading the
  // next page, and a beacon sent while the page is going away can get lost (it did on the live site).
  let timer = 0;
  const flushSoon = (ms) => { clearTimeout(timer); timer = setTimeout(() => send(), ms); };
  // The clicked element as a short CSS path ("#id>div:nth-of-type(2)>a:nth-of-type(1)"), so the admin heatmap can
  // draw the click on the same element even when the preview is wider or narrower than the visitor's screen.
  const share = (v) => +Math.min(1, Math.max(0, v)).toFixed(3);
  const pathOf = (el) => {
    if (el && el.ownerSVGElement) { while (el.ownerSVGElement) el = el.ownerSVGElement; }   // a click on an icon: use the whole icon
    const parts = [];
    while (el && el.nodeType === 1 && el !== document.body && el !== root && parts.length < 14) {
      if (el.id && /^[A-Za-z][\w-]*$/.test(el.id)) { parts.unshift("#" + el.id); break; }
      let i = 1;
      for (let s = el.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === el.tagName) i++;
      parts.unshift(`${el.tagName.toLowerCase()}:nth-of-type(${i})`);
      el = el.parentElement;
    }
    if (!parts.length) return "";
    const sel = (parts[0][0] === "#" ? "" : "body>") + parts.join(">");
    return sel.length <= 300 && /^[A-Za-z0-9#>:()_-]+$/.test(sel) ? sel : "";
  };
  const record = (e) => {
    if (clicks.length >= 200 || e.pageX === undefined) return;
    const width = root.scrollWidth || w || 1;
    const click = [share(e.pageX / width), Math.max(0, Math.round(e.pageY))];
    const target = e.target && e.target.nodeType === 1 ? e.target : null;
    const sel = target ? pathOf(target) : "";
    if (sel) {
      let el = target;
      if (el.ownerSVGElement) { while (el.ownerSVGElement) el = el.ownerSVGElement; }
      const b = el.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) {
        click.push(sel, share((e.clientX - b.left) / b.width), share((e.clientY - b.top) / b.height), Math.round(b.width));
      }
    }
    clicks.push(click);
    const link = e.target && e.target.closest && e.target.closest("a[href], button, [role=button]");
    if (link) send(); else flushSoon(3000);
  };
  // Pointer events on window, capture phase: they come before any page script can stop a click. A press counts
  // when it is released close to where it started (a swipe or scroll on a phone is not a click).
  let down = null;
  window.addEventListener("pointerdown", (e) => {
    down = e.isPrimary !== false && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
  }, { capture: true, passive: true });
  window.addEventListener("pointercancel", () => { down = null; }, { capture: true, passive: true });
  window.addEventListener("pointerup", (e) => {
    if (down && Math.abs(e.clientX - down.x) < 12 && Math.abs(e.clientY - down.y) < 12) record(e);
    down = null;
  }, { capture: true, passive: true });

  const send = () => {
    clearTimeout(timer);
    if (since) { shown += Date.now() - since; since = 0; }
    const state = `${seen}:${Math.round(shown / 1000)}`;
    if (counted && !clicks.length && state === sent) return;
    const body = JSON.stringify({
      p: location.pathname, d: device, h: root.scrollHeight, s: seen, c: clicks, v: counted ? 0 : 1,
      k: view, u: visitor, t: Math.round(shown / 1000), r: counted ? "" : document.referrer.slice(0, 300),
    });
    if (navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }))) { counted = true; clicks = []; sent = state; }
    if (document.visibilityState === "visible" && !since) since = Date.now();   // still on the page: keep timing
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") send();
    else if (!since) since = Date.now();
  });
  window.addEventListener("pagehide", send);
})();
