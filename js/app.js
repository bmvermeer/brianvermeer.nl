/* ==========================================================================
   Brian Vermeer - Personal Website
   App Logic: Routing, Rendering & Data
   ========================================================================== */

(function () {
  'use strict';






  // Number of communities Brian leads (NLJUG, Virtual JUG, DevSecCon, J-Fall/J-Spring, Foojay)
  const COMMUNITIES_LED = 5;

  // ==========================================================================
  // CONTENT - Loaded from data/*.json (edit those files, not this code)
  // ==========================================================================

  let ALL_POSTS = [];
  let ALL_TALKS = [];
  let PUBLICATIONS = [];
  let VIDEOS = [];

  function loadJson(name) {
    return fetch("data/" + name + ".json").then((res) => {
      if (!res.ok) throw new Error(name + ".json: HTTP " + res.status);
      return res.json();
    });
  }

  function loadContent() {
    return Promise.all([
      loadJson("posts"),
      loadJson("talks"),
      loadJson("publications"),
      loadJson("videos"),
    ]).then(([posts, talks, publications, videos]) => {
      ALL_POSTS = posts;
      ALL_TALKS = talks;
      PUBLICATIONS = publications;
      VIDEOS = videos;
    });
  }

  function showLoadError(err) {
    const msg = '<p class="no-results">Could not load the content (' + err.message +
      '). The site loads its content from data/*.json, so it has to be served over HTTP.</p>';
    ["featured-posts", "blog-posts", "speaking-talks", "publications-list", "videos-grid", "featured-videos"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = msg;
    });
  }

  // Round down to a "N+" figure: step of 10 above 20, else step of 5
  function roundDownPlus(n) {
    const step = n >= 20 ? 10 : 5;
    return Math.max(step, Math.floor(n / step) * step) + "+";
  }

  // ==========================================================================
  // ROUTING - Hash-based SPA navigation
  // ==========================================================================

  const PAGES = ["home", "blog", "publications", "videos", "speaking", "booking"];

  function navigateTo(pageId) {
    if (!PAGES.includes(pageId) && pageId !== "about") pageId = "home";
    window.location.hash = pageId;
  }

  function handleRoute() {
    const hash = decodeURIComponent(window.location.hash.slice(1)) || "home";
    const wantsAbout = hash === "about";
    const pageId = PAGES.includes(hash) ? hash : "home";

    document.querySelectorAll(".page").forEach((page) => {
      page.classList.toggle("active", page.id === pageId);
    });

    document.querySelectorAll(".nav-link[data-page]").forEach((link) => {
      link.classList.toggle("active", link.dataset.page === pageId);
    });

    closeMobileMenu();
    const about = wantsAbout && document.getElementById("about");
    if (about) {
      about.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }

  // ==========================================================================
  // RENDERING - Build HTML from data arrays
  // ==========================================================================

  function blogCard(post, i) {
    return `
      <article class="card" style="animation: slideUp 400ms ease forwards ${Math.min(i, 12) * 60}ms; opacity: 0;">
        <div class="card-meta">
          <span class="card-date">${post.date}</span>
          ${post.tags ? post.tags.map((t) => `<span class="card-tag">${t}</span>`).join("") : ""}
        </div>
        <h3 class="card-title">${post.title}</h3>
        <div class="card-footer">
          <a href="${post.url}" target="_blank" rel="noopener" class="read-more">Read article →</a>
          <span class="card-date">External</span>
        </div>
      </article>`;
  }

  function renderBlogPosts(containerId, posts, byYear) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!byYear) {
      el.innerHTML = posts.map(blogCard).join("");
      return;
    }
    if (!posts.length) {
      el.innerHTML = '<p class="no-results">No articles match your search.</p>';
      return;
    }
    const years = {};
    posts.forEach((p) => {
      const y = p.date.split(" ").pop();
      (years[y] = years[y] || []).push(p);
    });
    el.innerHTML = Object.keys(years).sort().reverse().map((y) => `
      <h3 class="year-label" id="posts-${y}">${y} <span class="filter-count">${years[y].length}</span></h3>
      <div class="grid">${years[y].map(blogCard).join("")}</div>`).join("");
  }

  function postCategory(post) {
    if ((post.tags || []).includes("Snyk")) return "snyk";
    return /(^|\.)dev\.to$/.test(new URL(post.url).hostname) ? "devto" : "other";
  }

  function initBlogFilters(containerId, barId, searchId) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    const search = document.getElementById(searchId);
    const status = document.getElementById("blog-search-status");
    const all = ALL_POSTS.map((p) => ({ ...p, tags: p.tags || [] }));
    const defs = [["all", "All"], ["snyk", "Snyk"], ["devto", "dev.to"], ["other", "Other"]];
    const count = (f) => (f === "all" ? all.length : all.filter((p) => postCategory(p) === f).length);
    let filter = "all";
    let query = "";

    bar.innerHTML = defs.map(([f, label]) =>
      `<button type="button" class="filter-btn${f === "all" ? " active" : ""}" data-filter="${f}" aria-pressed="${f === "all"}">${label} <span class="filter-count">${count(f)}</span></button>`
    ).join("");

    function apply() {
      const q = query.trim().toLowerCase();
      const shown = all.filter((p) =>
        (filter === "all" || postCategory(p) === filter) &&
        (!q || `${p.title} ${p.date} ${p.tags.join(" ")}`.toLowerCase().includes(q)));
      renderBlogPosts(containerId, shown, true);
      if (status) status.textContent = q || filter !== "all" ? `${shown.length} of ${all.length} articles` : "";
    }

    bar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      filter = btn.dataset.filter;
      bar.querySelectorAll(".filter-btn").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on);
      });
      apply();
    });
    if (search) {
      search.addEventListener("input", () => {
        query = search.value;
        apply();
      });
    }
    apply();
  }

  function youtubeId(url) {
    if (!url) return null;
    const m = url.match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/embed\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // A talk is upcoming when its date ("D Month YYYY") is today or later, by the visitor's system clock
  function isUpcoming(talk) {
    // Multi-day events stay upcoming until their last day ("6–8 May 2026" -> "8 May 2026")
    const last = (talk.range || talk.date).split("–").pop().trim();
    const [d, m, y] = last.split(" ");
    const when = new Date(Number(y), MONTHS.indexOf(m), Number(d));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return when >= today;
  }

  function renderTalks(containerId, talks) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!talks.length) {
      el.innerHTML = '<p class="no-results">No talks match your search.</p>';
      return;
    }

    // Group by year
    const years = {};
    talks.forEach((talk) => {
      const year = talk.date.split(" ")[2];
      if (!years[year]) years[year] = [];
      years[year].push(talk);
    });

    const yearKeys = Object.keys(years).sort().reverse();

    let html = `<nav class="year-nav" aria-label="Jump to year">${yearKeys
      .map((y) => `<a href="#speaking" class="year-nav-link" data-year="${y}">${y}</a>`)
      .join("")}</nav>`;
    yearKeys.forEach((year, yi) => {
      html += `<h3 class="year-label" id="talks-${year}">${year}</h3>`;
      html += '<div class="timeline">';
      // Group talks at the same conference within the year, keeping newest-first order
      const groups = [];
      const byKey = {};
      years[year].forEach((talk) => {
        const key = talk.event.toLowerCase().replace(/\b20\d\d\b/g, "").replace(/[^a-z0-9]/g, "");
        if (!byKey[key]) {
          byKey[key] = { event: talk.event, location: talk.location, date: talk.date, talks: [] };
          groups.push(byKey[key]);
        }
        byKey[key].talks.push(talk);
      });

      html += groups.map((group, gi) => {
        let content = `<div class="timeline-item" style="animation: slideUp 400ms ease forwards ${yi * 150 + gi * 40}ms; opacity: 0;">`;
        content += '<div class="talk-header">';
        content += `<span class="talk-date">${group.talks[0].range || group.talks[0].date}</span>`;
        content += `<span class="talk-location">→ ${group.location}</span>`;
        content += '</div>';
        content += `<div class="talk-event">${group.event}</div>`;
        group.talks.forEach((talk) => {
          const vid = youtubeId(talk.video);
          content += `<div class="talk-row${vid ? " has-video" : ""}">`;
          content += '<div class="talk-text">';
          content += `<h4 class="talk-title">${talk.title}</h4>`;
          content += '<div class="talk-meta">';
          if (talk.type) {
            content += `<span class="talk-type ${talk.type.toLowerCase()}">${talk.type}</span>`;
          }
          if (isUpcoming(talk)) {
            content += '<span class="talk-type upcoming">Upcoming</span>';
          }
          if (talk.exact) {
            content += `<span class="talk-location">${talk.date}</span>`;
          }
          content += '</div>';
          content += '</div>';
          if (vid) {
            const alt = `Watch: ${talk.title}`.replace(/"/g, "&quot;");
            content += `<a href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener" class="talk-thumb" aria-label="${alt}">` +
              `<img src="https://img.youtube.com/vi/${vid}/mqdefault.jpg" alt="${alt}" loading="lazy" width="320" height="180">` +
              '<span class="talk-thumb-play" aria-hidden="true">▶</span></a>';
          }
          content += '</div>';
        });
        content += '</div>';
        return content;
      }).join("");
      html += "</div>";
    });

    el.innerHTML = html;

    el.querySelectorAll(".year-nav-link").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById("talks-" + a.dataset.year);
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function initTalkSearch(containerId, searchId) {
    const search = document.getElementById(searchId);
    const status = document.getElementById("talk-search-status");
    if (!search) return;
    // Searchable text per talk: conference, title, place, dates, type and whether it has a video
    const haystack = (t) =>
      `${t.event} ${t.title} ${t.location} ${t.date} ${t.range || ""} ${t.type || ""} ${t.video ? "video" : ""} ${isUpcoming(t) ? "upcoming" : ""}`.toLowerCase();
    search.addEventListener("input", () => {
      const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = terms.length ? ALL_TALKS.filter((t) => terms.every((w) => haystack(t).includes(w))) : ALL_TALKS;
      renderTalks(containerId, shown);
      if (status) status.textContent = terms.length ? `${shown.length} of ${ALL_TALKS.length} talks` : "";
    });
  }

  function renderPublications(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    el.innerHTML = PUBLICATIONS.map((pub, i) => `
      <article class="card" style="animation: slideUp 400ms ease forwards ${i * 150}ms; opacity: 0;">
        <div class="card-meta">
          <span class="card-date">${pub.date}</span>
          <span class="card-tag">${pub.venue}</span>
        </div>
        <h3 class="card-title">${pub.title}</h3>
        <div class="card-footer">
          <a href="${pub.url}" target="_blank" rel="noopener" class="read-more">View publication →</a>
        </div>
      </article>
    `).join("");
  }

  function renderVideos(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    // Group by year
    const years = {};
    VIDEOS.forEach((vid) => {
      const year = vid.date.split(" ").pop();
      if (!years[year]) years[year] = [];
      years[year].push(vid);
    });

    let html = "";
    const yearKeys = Object.keys(years).sort().reverse();

    yearKeys.forEach((year) => {
      html += `<h3 class="year-label">${year}</h3>`;
      html += '<div class="grid">';
      html += years[year].map((vid) => `
        <a href="${vid.url}" target="_blank" rel="noopener" class="video-card" style="animation: slideUp 500ms cubic-bezier(0.4, 0, 0.2, 1) forwards;">
          <div class="video-thumb">
            <img src="${vid.thumbnail}" alt="${vid.title}">
            <span class="play-icon">▶</span>
          </div>
          <p class="video-title">${vid.type ? `<span class="talk-type video-type">${vid.type}</span>` : ""}${vid.title}</p>
        </a>
      `).join("");
      html += "</div>";
    });

    el.innerHTML = html;
  }

  function renderFeaturedVideos(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const vids = VIDEOS.filter((v) => v.featured);
    el.innerHTML = vids.map((vid) => `
      <a href="${vid.url}" target="_blank" rel="noopener" class="video-card">
        <div class="video-thumb">
          <img src="${vid.thumbnail}" alt="${vid.title}" loading="lazy">
          <span class="play-icon">▶</span>
        </div>
        <p class="video-title">${vid.title}</p>
      </a>
    `).join("");
  }

  // ==========================================================================
  // UI HELPERS - Mobile menu, scroll effects, animations
  // ==========================================================================

  let mobileMenuOpen = false;

  function initMobileMenu() {
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    if (!toggle || !links) return;

    toggle.addEventListener("click", () => {
      mobileMenuOpen = !mobileMenuOpen;
      toggle.classList.toggle("open", mobileMenuOpen);
      links.classList.toggle("open", mobileMenuOpen);
    });
  }

  function initScrollEffects() {
    const nav = document.querySelector(".nav");
    if (!nav) return;

    window.addEventListener(
      "scroll",
      () => {
        nav.classList.toggle("scrolled", window.scrollY > 20);
      },
      { passive: true },
    );
  }

  function closeMobileMenu() {
    if (!mobileMenuOpen) return;
    mobileMenuOpen = false;
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    if (toggle) toggle.classList.remove("open");
    if (links) links.classList.remove("open");
  }

  // ==========================================================================
  // INIT - Wire everything up
  // ==========================================================================

  function init() {
    // Route on load
    handleRoute();

    // Wire nav links
    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const pageId = link.getAttribute("href").slice(1);
        navigateTo(pageId);
      });
    });

    // Browser back/forward
    window.addEventListener("hashchange", handleRoute);

    // Mobile menu
    initMobileMenu();

    // Scroll effects
    initScrollEffects();

    setText("footer-year", new Date().getFullYear());

    loadContent().then(renderContent).catch(showLoadError);
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderContent() {
    // Dynamic numbers
    const postsN = roundDownPlus(ALL_POSTS.length);
    const talksN = roundDownPlus(ALL_TALKS.filter((t) => !isUpcoming(t)).length);
    setText("stat-articles", postsN);
    setText("stat-talks", talksN);
    setText("stat-communities", roundDownPlus(COMMUNITIES_LED));
    setText("blog-count-home", postsN);
    setText("blog-count", postsN);
    setText("talks-count", talksN);
    setText("about-talks-count", talksN);

    // Render all data
    const featured = ALL_POSTS.slice(0, 3).map((p) => ({ ...p, tags: p.tags || [], readTime: "Link" }));
    renderBlogPosts("featured-posts", featured);
    initBlogFilters("blog-posts", "blog-filters", "blog-search");
    renderTalks("speaking-talks", ALL_TALKS);
    initTalkSearch("speaking-talks", "talk-search");
    renderPublications("publications-list");
    renderVideos("videos-grid");
    renderFeaturedVideos("featured-videos");
  }

  // Boot when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
