// Nebkatum site behaviour: header (G01/G02), slider (B01), counters (B06), product galleries, tabs (L3), hotspots (L5).
// Plain JS, no libraries. Everything degrades gracefully: without JS the content is all there and readable.
(() => {
  "use strict";
  const doc = document.documentElement;
  doc.classList.add("js");
  const rtl = doc.dir === "rtl";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- G01 header: solid on scroll, hide on scroll down, show on scroll up ---------- */
  const hdr = $("#hdr");
  if (hdr) {
    let lastY = scrollY;
    let ticking = false;
    const setHeaderHeight = () => doc.style.setProperty("--hdr-cur", hdr.getBoundingClientRect().height + "px");
    const onScroll = () => {
      const y = scrollY;
      hdr.classList.toggle("is-solid", y > 80 || !hdr.classList.contains("hdr--over"));
      if (y > 240 && y > lastY + 4) hdr.classList.add("is-hidden");
      else if (y < lastY - 4 || y < 240) hdr.classList.remove("is-hidden");
      lastY = y;
      ticking = false;
      setHeaderHeight();
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    hdr.addEventListener("transitionend", setHeaderHeight);
    onScroll();
  }

  /* ---------- G01 logo motion: pulse signal on hover, focus or tap (the intro class is set in header.html) ---------- */
  const logo = $("#hdr .logo");
  if (logo && $(".lm", logo) && !reduceMotion) {
    let busy = logo.classList.contains("lm-intro");
    if (busy) setTimeout(() => { logo.classList.remove("lm-intro"); busy = false; }, 2400);
    const signal = () => {
      if (busy) return;
      busy = true;
      logo.classList.remove("lm-sig");
      void logo.offsetWidth;
      logo.classList.add("lm-sig");
      setTimeout(() => { logo.classList.remove("lm-sig"); busy = false; }, 1300);
    };
    logo.addEventListener("mouseenter", signal);
    logo.addEventListener("focus", signal);
    logo.addEventListener("touchstart", signal, { passive: true });
  }

  /* ---------- B03 cards: the teal light follows the pointer ---------- */
  if (!reduceMotion) {
    $$(".card").forEach((card) => card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    }));
  }

  /* ---------- B04 product bands: second picture on touch screens while the band is in view (mouse hover is CSS) ---------- */
  const hoverMedia = $$(".prod-band-media.has-hover");
  if (hoverMedia.length && !matchMedia("(hover: hover) and (pointer: fine)").matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      en.target.classList.toggle("is-open", en.isIntersecting);
    }), { rootMargin: "-35% 0px -35% 0px" });
    hoverMedia.forEach((el) => io.observe(el));
  }

  /* ---------- G02 navigation: sliding hover bar + mega menus ---------- */
  const nav = $("#nav");
  const desktop = matchMedia("(min-width: 1024px)");
  if (nav) {
    const ind = $(".nav-ind", nav);
    const items = $$(".nav-item", nav);
    const moveIndicator = (el) => {
      if (!ind || !desktop.matches) return;
      if (!el) { ind.style.opacity = "0"; return; }
      const navBox = nav.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const offset = rtl ? navBox.right - box.right : box.left - navBox.left;
      ind.style.width = box.width + "px";
      ind.style.transform = `translateX(${rtl ? -offset : offset}px)`;
      ind.style.opacity = "1";
    };
    let openItem = null;
    let closeTimer = 0;
    let openTimer = 0;
    const open = (item) => {
      if (openItem && openItem !== item) close(openItem);
      if (!item.classList.contains("has-mega")) return;
      item.classList.add("is-open");
      $(".nav-link", item).setAttribute("aria-expanded", "true");
      hdr.classList.add("mega-open");
      openItem = item;
    };
    const close = (item) => {
      if (!item) return;
      item.classList.remove("is-open");
      $(".nav-link", item)?.setAttribute("aria-expanded", "false");
      if (openItem === item) openItem = null;
      if (!openItem) hdr.classList.remove("mega-open");
    };
    items.forEach((item) => {
      const link = $(".nav-link", item);
      item.addEventListener("mouseenter", () => {
        if (!desktop.matches) return;
        clearTimeout(closeTimer);
        moveIndicator(link);
        // A short delay so sweeping the mouse across the bar doesn't flash every menu.
        clearTimeout(openTimer);
        openTimer = setTimeout(() => open(item), openItem ? 0 : 90);
      });
      item.addEventListener("mouseleave", () => {
        if (!desktop.matches) return;
        clearTimeout(openTimer);
        closeTimer = setTimeout(() => { close(item); moveIndicator(openItem && $(".nav-link", openItem)); }, 160);
      });
      if (item.classList.contains("has-mega")) {
        link.addEventListener("click", () => (item.classList.contains("is-open") ? close(item) : open(item)));
      }
      link.addEventListener("focus", () => moveIndicator(link));
    });
    nav.addEventListener("mouseleave", () => moveIndicator(openItem && $(".nav-link", openItem)));
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (openItem) { const l = $(".nav-link", openItem); close(openItem); l.focus(); }
      if (hdr.classList.contains("menu-open")) toggleMenu(false);
      closeSearch();
    });
    document.addEventListener("click", (e) => { if (openItem && !openItem.contains(e.target) && desktop.matches) close(openItem); });

    // Mobile: full-screen menu with a focus trap.
    const burger = $("#burger");
    const toggleMenu = (force) => {
      const on = force ?? !hdr.classList.contains("menu-open");
      hdr.classList.toggle("menu-open", on);
      burger.setAttribute("aria-expanded", String(on));
      document.body.style.overflow = on ? "hidden" : "";
      if (on) $(".nav-link", nav)?.focus();
    };
    burger?.addEventListener("click", () => toggleMenu());
    nav.addEventListener("keydown", (e) => {
      if (e.key !== "Tab" || !hdr.classList.contains("menu-open")) return;
      const focusables = $$("a, button", nav).filter((el) => el.offsetParent !== null);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    desktop.addEventListener("change", () => { toggleMenu(false); if (openItem) close(openItem); });
  }

  /* ---------- G05 search panel ---------- */
  const searchBtn = $("#searchBtn");
  const searchPanel = $("#searchPanel");
  function closeSearch() {
    if (!searchPanel || searchPanel.hidden) return;
    searchPanel.hidden = true;
    searchBtn.setAttribute("aria-expanded", "false");
  }
  searchBtn?.addEventListener("click", () => {
    const show = searchPanel.hidden;
    searchPanel.hidden = !show;
    searchBtn.setAttribute("aria-expanded", String(show));
    if (show) $("input", searchPanel).focus();
  });

  /* ---------- B01 hero slider ---------- */
  $$(".hero").forEach((hero) => {
    const slides = $$(".slide", hero);
    if (slides.length < 2) return;
    const dots = $$(".hero-dot", hero);
    const cur = $(".hero-cur", hero);
    const interval = (parseInt(hero.dataset.interval, 10) || 6) * 1000;
    hero.style.setProperty("--interval", interval / 1000 + "s");
    const fa = doc.lang === "fa";
    const fmt = (n) => { const s = String(n).padStart(2, "0"); return fa ? s.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]) : s; };
    let index = 0;
    let timer = 0;
    let paused = false;
    let started = 0;
    let remaining = interval;
    const go = (to) => {
      const next = (to + slides.length) % slides.length;
      hero.classList.add("has-moved");
      slides[index].classList.remove("is-active");
      slides[index].setAttribute("aria-hidden", "true");
      slides[index].inert = true;
      dots[index]?.classList.remove("is-active");
      dots[index]?.removeAttribute("aria-current");
      index = next;
      // Lazy images inside hidden slides: make sure the next one starts loading now.
      $$("img[loading=lazy]", slides[index]).forEach((img) => (img.loading = "eager"));
      slides[index].classList.add("is-active");
      slides[index].removeAttribute("aria-hidden");
      slides[index].inert = false;
      const dot = dots[index];
      if (dot) { dot.classList.remove("is-active"); void dot.offsetWidth; dot.classList.add("is-active"); dot.setAttribute("aria-current", "true"); }
      if (cur) cur.textContent = fmt(index + 1);
      schedule(true);
    };
    // Salman 2026-11-23: the timer used to restart from zero after every pause while the progress bar carried on,
    // so the bar sat full and the slide seemed stuck. Now a pause keeps the time left, and the bar and timer match.
    const schedule = (fresh) => {
      clearTimeout(timer);
      timer = 0;
      if (fresh) remaining = interval;
      if (paused || reduceMotion) return;
      started = Date.now();
      timer = setTimeout(() => go(index + 1), Math.max(remaining, 50));
    };
    const pause = (on) => {
      if (on === paused) return;
      if (on && timer) remaining -= Date.now() - started;
      paused = on;
      hero.classList.toggle("is-paused", on);
      schedule(false);
    };
    $(".hero-next", hero)?.addEventListener("click", () => go(index + 1));
    $(".hero-prev", hero)?.addEventListener("click", () => go(index - 1));
    dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
    // No pause on mouse-over (the slider fills the screen, so the cursor is nearly always on it, and phones fire
    // mouse-over on a tap without ever ending it). Only keyboard focus inside the slider pauses it.
    hero.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) pause(true); });
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget)) pause(false); });
    document.addEventListener("visibilitychange", () => pause(document.hidden));
    let startX = null;
    hero.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(index + ((dx < 0) !== rtl ? 1 : -1));
      startX = null;
    });
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") go(index + (rtl ? -1 : 1));
      if (e.key === "ArrowLeft") go(index + (rtl ? 1 : -1));
    });
    if (reduceMotion) dots.forEach((d) => d.classList.remove("is-active"));
    schedule(true);
  });

  /* ---------- B06 counters + scroll reveal ---------- */
  const fa = doc.lang === "fa";
  const toLocal = (n) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]) : String(n));
  const countUp = (el) => {
    const target = parseInt(el.dataset.count, 10);
    if (!target || reduceMotion) return;
    const t0 = performance.now();
    const dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = toLocal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  $$(".sec-head, .card, .prod-band, .process-step, .post-card, .prod-card, .variant, .case-body, .spot-body, .it-body").forEach((el) => el.setAttribute("data-reveal", ""));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        if (entry.target.dataset.count) countUp(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$("[data-reveal], [data-count]").forEach((el) => io.observe(el));
  } else {
    $$("[data-reveal]").forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Product gallery thumbnails (L1) ---------- */
  $$("[data-gallery]").forEach((g) => {
    const main = $(".pgal-main img", g);
    const sources = $$(".pgal-main source", g);
    $$(".pgal-thumbs button", g).forEach((b) => b.addEventListener("click", () => {
      sources.forEach((s) => s.remove());
      main.srcset = "";
      main.src = b.dataset.src;
      $$(".pgal-thumbs button", g).forEach((x) => x.classList.toggle("is-active", x === b));
    }));
  });

  /* ---------- Tabs (L3) ---------- */
  $$("[data-tabs]").forEach((tabs) => {
    const buttons = $$("[role=tab]", tabs);
    const select = (btn) => {
      buttons.forEach((b) => {
        const on = b === btn;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
      });
    };
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", (e) => {
        const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        const next = buttons[(i + (rtl ? -dir : dir) + buttons.length) % buttons.length];
        next.focus();
        select(next);
      });
    });
  });

  /* ---------- Hotspots (L5) ---------- */
  $$("[data-hotspot]").forEach((hs) => {
    const points = $$(".hs-pt", hs);
    const rows = $$(".hs-list li", hs);
    const show = (i) => {
      points.forEach((p, k) => p.setAttribute("aria-expanded", String(k === i)));
      rows.forEach((r, k) => r.classList.toggle("is-open", k === i));
    };
    points.forEach((p, i) => p.addEventListener("click", () => show(i)));
    rows.forEach((r, i) => $("button", r).addEventListener("click", () => show(i)));
    $$(".hs-toggle button", hs).forEach((b) => b.addEventListener("click", () => {
      hs.classList.toggle("is-exploded", b.dataset.view === "exploded");
      $$(".hs-toggle button", hs).forEach((x) => x.classList.toggle("is-active", x === b));
    }));
    if (points.length) show(0);
  });
})();

/* G02 drop-down (option B): pointing at a link shows its picture and line on the right */
(function () {
  document.querySelectorAll(".mega").forEach(function (mega) {
    var links = mega.querySelectorAll(".mega-list a"), box = mega.querySelector(".mega-pics");
    function show(i, a) {
      links.forEach(function (x) { x.classList.toggle("is-on", x === a); });
      mega.querySelectorAll(".mega-pics .mp, .mega-cap").forEach(function (x) { x.classList.toggle("is-on", x.dataset.i === i); });
      if (box) { box.href = a.href; box.setAttribute("aria-label", a.textContent); }
    }
    links.forEach(function (a) {
      a.addEventListener("mouseenter", function () { show(a.dataset.i, a); });
      a.addEventListener("focus", function () { show(a.dataset.i, a); });
    });
  });
})();


/* Group 1 overview (services, industries): tabs on desktop (one item at a time, #slug opens that tab),
   on phones every item in a list with sticky chips that follow the scroll. Without JS everything shows as a list. */
(function () {
  var ov = document.querySelector("[data-ov]");
  if (!ov) return;
  var items = [].slice.call(ov.querySelectorAll(".ov-item")), tabs = [].slice.call(ov.querySelectorAll(".ov-tabs button")),
      chips = [].slice.call(ov.querySelectorAll(".ov-chips a")), desk = matchMedia("(min-width: 1024px)");
  ov.classList.add("is-tabs");
  function select(slug, focus) {
    var found = items.some(function (it) { return it.id === slug; });
    if (!found) slug = items[0].id;
    items.forEach(function (it) { it.classList.toggle("is-on", it.id === slug); });
    tabs.forEach(function (t) { var on = t.dataset.tab === slug; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    return slug;
  }
  // a new tab always starts at the top of the section, with the sticky tabs still in view (Salman, 2026-11-02)
  function toTop() {
    var hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdr-cur")) || 64;
    var top = ov.getBoundingClientRect().top + scrollY - hdr - 16;
    if (ov.getBoundingClientRect().top < hdr) scrollTo({ top: top, behavior: "smooth" });
  }
  function fromHash(scroll) {
    var slug = decodeURIComponent(location.hash.slice(1));
    if (!items.some(function (it) { return it.id === slug; })) return select(items[0].id);
    select(slug);
    if (scroll) { var el = desk.matches ? ov : document.getElementById(slug); setTimeout(function () { el.scrollIntoView({ block: "start" }); }, 30); }
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { history.replaceState(null, "", "#" + select(t.dataset.tab)); toTop(); });
    t.addEventListener("keydown", function (e) {
      var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      if (document.documentElement.dir === "rtl") d = -d;
      var n = tabs[(i + d + tabs.length) % tabs.length]; history.replaceState(null, "", "#" + select(n.dataset.tab, true)); e.preventDefault();
    });
  });
  ov.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      var i = items.indexOf(b.closest(".ov-item")) + Number(b.dataset.step), it = items[i]; if (!it) return;
      history.replaceState(null, "", "#" + select(it.id));
      toTop();
    });
  });
  addEventListener("hashchange", function () { fromHash(true); });
  fromHash(!!location.hash);
  // phones: highlight the chip of the item in view and keep it visible in the chip row
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || desk.matches) return;
        chips.forEach(function (c) {
          var on = c.getAttribute("href") === "#" + e.target.id; c.classList.toggle("is-on", on);
          if (on) c.parentElement.scrollTo({ left: c.offsetLeft - 24, behavior: "smooth" });
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    items.forEach(function (it) { io.observe(it); });
  }
})();

/* Slider of sample products and projects at the end of group 1 pages */
(function () {
  document.querySelectorAll(".ov-samples").forEach(function (sec) {
    var rail = sec.querySelector(".item-rail");
    sec.querySelectorAll("[data-slide]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = Number(b.dataset.slide) * (document.documentElement.dir === "rtl" ? -1 : 1);
        rail.scrollBy({ left: d * rail.clientWidth * 0.9, behavior: "smooth" });
      });
    });
  });
})();

/* Group 2 lists (products, projects): industry and service filters, all off at first. A #slug opens with that card lit. */
(function () {
  var list = document.querySelector("[data-filter-list]");
  if (!list) return;
  var cards = [].slice.call(list.querySelectorAll(".icard")), count = list.querySelector("[data-count]"), empty = list.querySelector(".flt-empty"),
      sel = { ind: "", svc: "" }, fa = document.documentElement.lang === "fa";
  function apply() {
    var n = 0;
    cards.forEach(function (c) {
      var ok = (!sel.ind || (" " + c.dataset.ind).indexOf(" " + sel.ind + " ") > -1) && (!sel.svc || (" " + c.dataset.svc).indexOf(" " + sel.svc + " ") > -1);
      c.hidden = !ok; if (ok) n++;
    });
    if (count) count.textContent = fa ? n.toLocaleString("fa-IR") : n;
    if (empty) empty.hidden = n > 0;
    list.querySelectorAll(".flt-row").forEach(function (row) {
      row.querySelectorAll(".fchip").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.val === sel[row.dataset.group]); });
    });
  }
  list.querySelectorAll(".flt-row .fchip").forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.closest(".flt-row").dataset.group; sel[g] = sel[g] === b.dataset.val ? "" : b.dataset.val; apply();
    });
  });
  var clear = list.querySelector("[data-clear]");
  if (clear) clear.addEventListener("click", function () { sel.ind = sel.svc = ""; apply(); });
  var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target && target.classList.contains("icard")) { target.classList.add("is-flash"); }
})();


/* Service live examples (Salman, 2026-11-03): previews scaled to their card; a click opens the full version in a window. */
(function () {
  var cards = document.querySelectorAll("[data-ex-open]");
  if (!cards.length) return;
  var fa = document.documentElement.lang === "fa";
  var fit = function (win) { var f = win.querySelector("iframe"); if (f && win.clientWidth) f.style.setProperty("--ex-s", (win.clientWidth / 1440).toFixed(4)); };
  var ro = "ResizeObserver" in window ? new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); }) : null;
  cards.forEach(function (c) { var w = c.querySelector(".ex-win"); if (!w) return; if (ro) ro.observe(w); else fit(w); });
  var dlg = document.createElement("dialog");
  dlg.className = "ex-dlg";
  dlg.innerHTML = '<div class="ex-dlg-bar"><b></b><a target="_blank" rel="noopener" href="' + cards[0].dataset.exOpen.replace(/"/g, "&quot;") + '">' + (fa ? "باز کردن در زبانه جدید" : "Open in a new tab") + '</a><button type="button" data-close>' + (fa ? "بستن ✕" : "Close ✕") + '</button></div><iframe title=""></iframe>';
  document.body.appendChild(dlg);
  var frame = dlg.querySelector("iframe");
  var close = function () { dlg.close(); };
  dlg.querySelector("[data-close]").addEventListener("click", close);
  dlg.addEventListener("close", function () { frame.src = "about:blank"; document.documentElement.style.overflow = ""; });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
  cards.forEach(function (c) {
    c.addEventListener("click", function () {
      var url = c.dataset.exOpen;
      if (typeof dlg.showModal !== "function") { window.open(url, "_blank", "noopener"); return; }
      dlg.querySelector("b").textContent = c.dataset.exTitle || "";
      dlg.querySelector("a").href = url;
      frame.src = url; frame.title = c.dataset.exTitle || "";
      document.documentElement.style.overflow = "hidden";
      dlg.showModal();
    });
  });
})();

