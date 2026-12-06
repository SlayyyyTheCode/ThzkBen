(function () {
  "use strict";

  var S = window.SITE;
  var IMG = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F";
  var ASSETS = {
    sky: IMG + "hf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=2400&q=88",
    painting: IMG + "hf_20261130_093759_e422d95f-ccf0-42a4-ad64-da55c989689a.png&w=2400&q=88",
    hand: IMG + "hf_20261130_094238_0cb8b41c-6868-49d6-b48c-0012d95b2932.png&w=900&q=90",
    statues: IMG + "hf_20261130_094339_21b17037-cb1b-43e1-9e92-030a5e55fb67.png&w=1400&q=88",
    night: IMG + "hf_20261130_094037_b5fcf34f-3245-4e3e-9e1d-9d2a2d441bf9.png&w=2400&q=88"
  };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* ---------------------------------------------------------------- shaders */
  var hint = $("#heroHint");
  new window.TearScene($("#heroCanvas"), {
    mode: "hero", host: $(".hero"),
    sky: ASSETS.sky, under: ASSETS.painting, hand: ASSETS.hand,
    tearLife: 2.8,
    onFirstMove: function () { hint.classList.add("is-gone"); }
  });
  new window.TearScene($("#nightCanvas"), {
    mode: "band", host: $("#connect"),
    sky: ASSETS.sky, under: ASSETS.night,
    tearLife: 3.6
  });

  /* ---------------------------------------------------------------- menu */
  var menuBtn = $("#menuBtn"), menu = $("#menuPanel");
  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  }
  menuBtn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(menu.hidden); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest(".brand-box")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* ---------------------------------------------------------------- marquee */
  var track = $("#marqueeTrack"), set = $(".marquee-set", track);
  for (var i = 0; i < 2; i++) {
    var c = set.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c);
  }

  /* ---------------------------------------------------------------- reveals */
  var io = "IntersectionObserver" in window && !reduced ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }) : null;

  function watch(root) {
    var els = (root || document).querySelectorAll("[data-reveal], .reveal-lines, .proof");
    Array.prototype.forEach.call(els, function (el) {
      if (el.classList.contains("in")) return;
      if (el.hasAttribute("data-reveal")) {
        var sibs = Array.prototype.filter.call(el.parentNode.children, function (n) { return n.hasAttribute("data-reveal"); });
        el.style.transitionDelay = (sibs.indexOf(el) * 70) + "ms";
      }
      if (io) io.observe(el); else el.classList.add("in");
    });
  }

  /* ---------------------------------------------------------------- careers */
  var grid = $("#companyGrid"), detail = $("#companyDetail"), tabbar = $("#tabbar"), slab = $("#tabSlab");
  var covers = { night: ASSETS.night, statues: ASSETS.statues, sky: ASSETS.sky };
  var ICONS = [
    '<svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>'
  ];
  var ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var PH_IMG = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';
  var PH_VID = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="14" height="14" rx="1"/><path d="M17 10l4-2.5v9L17 14"/></svg>';

  function coverUrl(c) { return covers[c] || c || ASSETS.statues; }

  grid.innerHTML = S.careers.map(function (job, i) {
    return '<button class="company-card" data-reveal data-id="' + esc(job.id) + '" aria-label="View details for ' + esc(job.company) + '">' +
      '<div class="card-art"><i style="background-image:url(\'' + esc(coverUrl(job.cover)) + '\')"></i>' +
      '<span class="card-index">0' + (i + 1) + '</span>' +
      '<span class="card-logo">' + (job.logo ? '<img src="' + esc(job.logo) + '" alt="' + esc(job.company) + ' logo">' : '<span>' + esc(job.short || job.company) + '</span>') + '</span></div>' +
      '<div class="card-body"><div><h3 class="card-name">' + esc(job.company) + '</h3>' +
      '<p class="card-sub">' + esc(job.role) + '</p><p class="card-period">' + esc(job.period) + '</p></div>' +
      '<span class="card-go">' + ARROW + '</span></div></button>';
  }).join("");

  tabbar.insertAdjacentHTML("beforeend", S.careers.map(function (job) {
    return '<button class="tab" role="tab" data-id="' + esc(job.id) + '" aria-selected="false">' + esc(job.short || job.company) + '</button>';
  }).join(""));

  grid.addEventListener("click", function (e) {
    var card = e.target.closest(".company-card");
    if (card) location.hash = "#careers/" + card.dataset.id;
  });
  $("#backBtn").addEventListener("click", function () { location.hash = "#careers"; });
  tabbar.addEventListener("click", function (e) {
    var tab = e.target.closest(".tab");
    if (!tab || tab.getAttribute("aria-selected") === "true") return;
    history.replaceState(null, "", "#careers/" + tab.dataset.id);
    showJob(tab.dataset.id, true);
  });

  function mediaSlot(m, featured) {
    m = m || { type: "image", src: "" };
    var body, ph = !m.src;
    if (ph) {
      body = '<div class="media-ph">' + (m.type === "video" || m.type === "youtube" ? PH_VID : PH_IMG) +
        '<b>' + esc(m.caption || (m.type === "video" ? "Video" : "Picture")) + '</b>' +
        '<small>Add a ' + (m.type === "image" ? "picture" : "video") + ' in js/content.js</small></div>';
    } else if (m.type === "video") {
      body = '<video src="' + esc(m.src) + '" controls playsinline preload="metadata"></video>';
    } else if (m.type === "youtube") {
      body = '<iframe src="' + esc(m.src) + '" title="' + esc(m.caption || "Video") + '" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    } else {
      body = '<img src="' + esc(m.src) + '" alt="' + esc(m.caption || "") + '" loading="lazy"' + (m.fit === "contain" ? ' class="fit-contain"' : '') + '>';
    }
    var cap = m.caption && !ph && m.type === "image" ? '<div class="media-cap"><span>' + esc(m.caption) + '</span></div>' : "";
    var slot = '<div class="media-slot' + (ph ? " is-placeholder" : "") + '">' + body + cap + '</div>';
    return featured ? '<div class="media-inner">' + slot + '</div>' : slot;
  }

  function fill(job) {
    $("#dMeta").textContent = [job.period, job.location, job.sector].filter(Boolean).join(" · ");
    $("#dRole").textContent = job.role;
    $("#dCompany").textContent = job.company;
    $("#dSummary").textContent = job.summary;
    $("#dHighlights").innerHTML = job.highlights.map(function (h, i) {
      return '<li>' + ICONS[i % ICONS.length] + '<b>' + esc(h.label) + '</b><span>' + esc(h.text) + '</span></li>';
    }).join("");
    var more = "";
    if (job.bullets && job.bullets.length) {
      more += '<div class="more-block"><h4 class="more-title">What I did</h4><ul class="duty-list">' +
        job.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join("") + '</ul></div>';
    }
    if (job.initiative) {
      var ini = job.initiative;
      more += '<div class="more-block initiative"><h4 class="more-title">Initiative</h4><div class="ini-body"><h5 class="ini-name">' + esc(ini.title) + '</h5>' +
        '<p class="ini-text">' + esc(ini.text) + '</p><ul class="ini-list">' +
        (ini.bullets || []).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join("") + '</ul></div></div>';
    }
    $("#detailMore").innerHTML = more;
    var media = job.media || [];
    $("#featureMedia").innerHTML = mediaSlot(media[0], true);
    $("#gallery").innerHTML = media.slice(1).map(function (m) { return mediaSlot(m, false); }).join("");
  }

  function moveSlab(id) {
    var tabs = tabbar.querySelectorAll(".tab"), idx = 0;
    Array.prototype.forEach.call(tabs, function (t, i) {
      var on = t.dataset.id === id;
      t.setAttribute("aria-selected", String(on));
      if (on) idx = i;
    });
    var t = tabs[idx];
    if (!t) return;
    slab.style.width = t.offsetWidth + "px";
    slab.style.transform = "translateX(" + (t.offsetLeft - 6) + "px)";
  }

  var currentId = null;
  function showJob(id, animate) {
    var job = S.careers.filter(function (j) { return j.id === id; })[0];
    if (!job) return;
    currentId = id;
    moveSlab(id);
    var swaps = detail.querySelectorAll(".swap");
    if (!animate || reduced) { fill(job); return; }
    Array.prototype.forEach.call(swaps, function (s) { s.classList.add("is-out"); });
    setTimeout(function () {
      fill(job);
      requestAnimationFrame(function () {
        Array.prototype.forEach.call(swaps, function (s) { s.classList.remove("is-out"); });
      });
    }, 380);
  }

  function route() {
    var m = location.hash.match(/^#careers\/([\w-]+)/);
    if (m) {
      var fromGrid = detail.hidden;
      grid.hidden = true;
      detail.hidden = false;
      showJob(m[1], !fromGrid);
      moveSlab(m[1]);
      if (fromGrid) $("#careers").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    } else if (!detail.hidden) {
      detail.hidden = true;
      grid.hidden = false;
      currentId = null;
      Array.prototype.forEach.call(grid.children, function (c) { c.classList.add("in"); });
    }
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", function () { if (currentId) moveSlab(currentId); });

  // featured media parallax (up to 10 px against the pointer)
  var fm = $("#featureMedia");
  fm.addEventListener("pointermove", function (e) {
    if (reduced) return;
    var r = fm.getBoundingClientRect(), inner = $(".media-inner", fm);
    if (!inner) return;
    var x = ((e.clientX - r.left) / r.width - 0.5) * -20, y = ((e.clientY - r.top) / r.height - 0.5) * -20;
    inner.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
  });
  fm.addEventListener("pointerleave", function () { var inner = $(".media-inner", fm); if (inner) inner.style.transform = ""; });

  /* ---------------------------------------------------------------- education & skills */
  $("#eduList").innerHTML = (S.education || []).map(function (e) {
    return '<article class="edu" data-reveal>' +
      '<div class="edu-logo">' + (e.logo ? '<img src="' + esc(e.logo) + '" alt="' + esc(e.school) + ' logo" loading="lazy">' : '') + '</div>' +
      '<div class="edu-main"><p class="edu-period">' + esc(e.period) + '</p><h3 class="edu-school">' + esc(e.school) + '</h3>' +
      '<p class="edu-degree">' + esc(e.degree) + '</p>' +
      '<ul class="edu-points">' + (e.points || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div></article>';
  }).join("");
  $("#skillGrid").innerHTML = (S.skills || []).map(function (g, i) {
    return '<div class="skill-card" data-reveal><span class="skill-num">' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span>' +
      '<h3 class="skill-group">' + esc(g.group) + '</h3><ul class="skill-tags">' +
      g.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
  }).join("");
  var DEPLOY_ICONS = [
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 17.5h7M17.5 14v7"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01M7 17h.01M11 7h6M11 17h6"/></svg>'
  ];
  $("#deployGrid").innerHTML = (S.deployment || []).map(function (d, i) {
    return '<article class="deploy-card" data-reveal>' +
      '<div class="deploy-top"><span class="deploy-icon">' + DEPLOY_ICONS[i % DEPLOY_ICONS.length] + '</span>' +
      '<div><h4 class="deploy-name">' + esc(d.name) + '</h4><p class="deploy-use">' + esc(d.use) + '</p></div></div>' +
      '<p class="deploy-label">Tools</p><ul class="skill-tags">' + d.tools.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>' +
      '<p class="deploy-label">Approach</p><ol class="deploy-steps">' +
      d.steps.map(function (st) { return '<li><span>' + esc(st) + '</span></li>'; }).join("") + '</ol></article>';
  }).join("");
  $("#certList").innerHTML = (S.certifications || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join("");

  /* ---------------------------------------------------------------- connect */
  var cn = S.connect || {};
  if (cn.email) $("#connectBtn").href = "mailto:" + cn.email;
  var socials = [];
  if (cn.linkedin) socials.push('<a href="' + esc(cn.linkedin) + '" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/></svg></a>');
  if (cn.github) socials.push('<a href="' + esc(cn.github) + '" target="_blank" rel="noopener" aria-label="GitHub"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7c-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg></a>');
  if (cn.portfolio) socials.push('<a href="' + esc(cn.portfolio) + '" target="_blank" rel="noopener" aria-label="Portfolio"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.4-3.6C8.9 5.5 8.4 6.7 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z"/></svg></a>');
  $("#socialLinks").innerHTML = socials.join("");

  /* ---------------------------------------------------------------- go */
  watch();
  route();
})();
