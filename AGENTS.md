# AGENTS.md

Guidance for AI coding agents and contributors working in this repository. It is tool agnostic; `CLAUDE.md` simply points here.

## Overview

Personal website for Brian Vermeer (brianvermeer.nl): a static, dependency-free single-page site. There is no build step, package manager, linter or test suite. Content is loaded from `data/*.json` with `fetch`, so the site must be served over HTTP (e.g. `python3 -m http.server` locally, GitHub Pages in production). Opening `index.html` via `file://` does not work because browsers block local JSON.

## Architecture

- `index.html`: one file holding every "page" as a `<section id="..." class="page">` (home, blog, speaking, publications, videos). The About content lives on the home page (`<div id="about">` below the hero); it is not a separate page. Only the section with the `active` class is shown. List containers (e.g. `#blog-posts`) are empty and filled by JS.
- `data/*.json`: all content. `posts.json` (blog), `talks.json` (speaking), `publications.json` and `videos.json`. A video with `"featured": true` shows in the homepage Featured Videos section. Stat cards, section subtitles and the footer year are computed from this data at load (`roundDownPlus`), so never hard-code "N+" counts in HTML.
- `js/app.js`: a single IIFE holding only logic, with no content:
  - **Content loading**: `loadContent()` fetches the four JSON files, then `renderContent()` renders everything. If a fetch fails, `showLoadError` writes a message into the page containers. `COMMUNITIES_LED` is the one content constant left in code.
  - **Hash-based routing**: `PAGES` lists the valid routes. `handleRoute()` reads `location.hash` and toggles the `active` page, and unknown hashes fall back to `home`. `#about` resolves to home and scrolls to the about section. Nav links use `data-page`, and in-page buttons use `data-nav`.
  - **Render functions** (`renderBlogPosts` with the All/Snyk/dev.to/Other filter bar from `initBlogFilters`, `renderTalks` with a sticky year jump bar, `renderPublications`, `renderVideos`, `renderFeaturedVideos`) that build HTML strings from the loaded data into containers by id, plus the mobile menu and scroll effects. `init()` wires up the UI and starts loading.
- `css/style.css`: all styling. Design tokens live in `:root` (dark theme, with the Dutch orange/red/blue palette). Responsive breakpoints are at 768px and 480px.

## Working here

- To add or change a blog post, talk, publication or video, edit the matching file in `data/`. Don't hand-edit rendered HTML in `index.html`. Talks are kept reverse-chronological and carry an optional `video` URL.
- To add a new page, change three places: a new `<section id="x" class="page">` in `index.html`, a nav link with `data-page="x"`, and the id in the `PAGES` array.
- Blog posts are primary dev.to posts plus Snyk-original posts (from snyk.io, tagged `tags: ["Snyk"]`). Only Snyk-mirror duplicates of posts already listed are deliberately left out of `posts.json`.
- The only external dependency is the Inter font from Google Fonts.

## Content conventions

- Dates use the Dutch order "D Month YYYY" (e.g. "22 April 2026"), never American order. Multi-day events add a `range` such as "22–24 April 2026". The year must stay the last token, because the code reads it with `split(" ")`/`.pop()`.
- Never use em dashes in site text, data or documentation. Use a colon, comma or parentheses instead (an en dash in date ranges is fine).
- Talk fields: `event`, `title`, `location` ("City (Country)"), `date`, `type` (Talk, Keynote, Panel, Workshop, Lab, Opening), optional `video`, `range`, `exact`. "Upcoming" is computed from the system clock in `isUpcoming()`.
- Video fields: `title`, `date`, `type`, `thumbnail` (`https://img.youtube.com/vi/ID/mqdefault.jpg`), `url`, optional `featured`. Keep newest first. Conference sessions belong in `talks.json` (with `video`), not in `videos.json`.

## Hosting

The site is deployed as static files (GitHub Pages), so no server code or build pipeline may be required.
