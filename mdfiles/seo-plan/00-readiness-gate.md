# 00 — Readiness Gate

**Purpose:** SEO work starts only once the codebase has stopped moving underneath it. Other sessions are currently upgrading the CMS and redesigning the public site. When they finish, this gate confirms which audit findings still hold, which were fixed or changed, and whether the prerequisites are in place.

**Owner:** the engineer starting Phase 1 · **Estimate:** 0.5–1 day · **Output:** the filled-in tables in §3 and §4, and an updated status board in [README.md](README.md)

---

## 1. Entry criteria (all must be true)

- [ ] The other sessions' work is **merged to `main`** (or explicitly abandoned), and `git status` is clean apart from build artefacts.
- [ ] `composer install`, `npm ci`, `npm run build`, `php artisan migrate --pretend` and `php artisan test` all pass on `main`.
- [ ] Production runs the same commit as `main` (see §5). The 30 Oct audit found production behind the repo (SEO-19).
- [ ] The owner has answered at least **D-2, D-6 and D-10** in [01-decisions.md](01-decisions.md) (needed by Phase 1). D-1 and D-3 can wait until Phases 3 and 5.
- [ ] Access exists to: Google Search Console (owner or full user), the GA4 property (or permission to create one), Hostinger hPanel (or someone who can change the docroot and read the root `.htaccess`), and a staging copy of the site if one exists.

## 2. In-flight work that overlaps SEO (snapshot 31 Oct 2026)

Uncommitted changes from other sessions touch these SEO-relevant areas. Re-read them once merged. Do **not** edit these files while the other sessions are active.

| Area / files | What the other work is doing | SEO phases affected | What to check after merge |
|---|---|---|---|
| `resources/js/layouts/PublicLayout.tsx` | Theme classes, `MotionConfig`, `<main id="main-content">` skip target | 1 (head tags live here), 3 | `<Head>` SEO block still present and unchanged? Phase 1 replaces it. |
| `resources/js/components/Public/Header.tsx`, `Footer.tsx` | Full redesign (~600 lines changed) | 1 (footer 404 links), 4 (nav, internal links) | Do `/privacy-policy` and `/terms-of-service` still link to 404s? Any `#` links left? |
| `resources/js/pages/Public/Home.tsx`, `components/Frontend/Home/*` | Section redesign | 4 (homepage linking), 3 (LCP) | Is `recentContent` rendered yet? Are fake fallback stats (50/25/10/100) still shown? |
| `public/images/sindh/**/*.webp` (new, 800 px variants) | WebP image set | 3 (SEO-17) | Are components using them with `srcset`, `width`/`height`, `loading`, `fetchpriority`? Mark SEO-17 partly done. |
| `resources/js/components/Frontend/PageHero.tsx`, `SectionHeading.tsx` (new) | Shared heading components | 4 (heading hierarchy) | Exactly one `<h1>` per page? Heading levels in order? |
| `app/Models/Language.php`, `LanguageController`, `TranslationController`, migration `2026_10_31_000000_simplify_language_fonts.php` | Language font columns replaced by font IDs | 3 (fonts), 5 (language model) | New columns (`body_font_id`, `heading_font_id`, `ui_font_id`); is `fonts.css` generation changed? Does `HandleInertiaRequests` still share `frontend_*_font_family`? |
| `resources/lang/en|sd/frontend.php` | New translation keys | 1 (SEO-06) | `seo_title` / `seo_description` keys still present per section? |
| `resources/css/app.css` | Theme tokens | 3 | CSS size (audit: 409 KB raw) |
| `resources/js/ziggy.js` | Regenerated route list | 3 (Ziggy payload) | Public vs admin routes still all exported? |
| "CMS audit and modernization plan" session | May restructure content types, admin editor, routes | 2, 5, 6 | Did content types, the `seo_settings` column, `ContentManagerController` save logic, or routes change? Re-map SEO-08, -10, -21. |

If the other work introduces new public routes, templates or content types, add them to the Phase 1 head-coverage test list and the Phase 2 sitemap scope.

## 3. Re-baseline every finding

Run each check against **staging (or local with production-like data)** and against **production**. Record the result. Base URL: `B=https://thesindh.com`. Use a normal browser UA unless noted: `UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/141.0 Safari/537.36"`.

| ID | Check | Command / method | 30 Oct result | Now | Still valid? |
|---|---|---|---|---|---|
| SEO-01 | Raw HTML has SEO tags and body text | `curl -s -A "$UA" $B/history \| grep -E '<title\|name="description"\|rel="canonical"\|ld\+json'`, and count text in `<body>` excluding scripts | Only `<title>The Sindh</title>`; body text 0 chars | | |
| SEO-01 | SSR running? | Look for rendered markup inside `<div id="app">`, or `php artisan inertia:check-ssr` on the server | No | | |
| SEO-02 | Published entries per section | Page JSON `historyItems.total` etc., or `select status,count(*) from content_history group by status` (repeat for culture, geography, post) | 0 / 0 / 0 / 0 | | |
| SEO-02 | Test entries live | `curl -o /dev/null -w '%{http_code}' $B/et-impedit-nemo-et` (also `/page-one`, `/sample-page`, `-copy-*`) | 200 | | |
| SEO-03 | Trailing slash | `curl -sI $B/history/ \| grep -i location` | 301 → `/public/history` | | |
| SEO-03 | `/public/` duplicate | `curl -o /dev/null -w '%{http_code}' $B/public/` | 200 | | |
| SEO-04 | Soft 404 | `curl -o /dev/null -w '%{http_code}' $B/a/b/c` | 200 | | |
| SEO-05 | `?lang=` behaviour and hreflang | `curl -sI "$B/?lang=en"`; browser: `document.querySelectorAll('link[hreflang]')` | 302; `hreflang="en_US"` | | |
| SEO-06 | Sindhi page metadata language | Browser on `/history` with default language: compare `document.title` to the H1 | English title, Sindhi H1 | | |
| SEO-07 | Title suffix | Browser `document.title` on `/history` | `… \| The Sindh \| The Sindh` | | |
| SEO-08 | Sitemap contents | `curl -s $B/sitemap.xml \| grep -c '<loc>'`; check every `<loc>` returns 200 | 12 URLs, 7 bad | | |
| SEO-08 | Post URL pattern | Setting `post_url_structure` vs route `/posts/{slug}` | `/blog/{slug}` (mismatch) | | |
| SEO-09 | Default OG image | `curl -o /dev/null -w '%{http_code}' $B/images/logo.png`; `site_logo` setting | 422; empty | | |
| SEO-10 | ID URL duplicate | Open `/history/{id}` for a published entry | 200, no redirect | | |
| SEO-12 | GA ID | Page JSON `frontendSettings.seo.google_analytics_id` | `G-XXXXXXXXXX` | | |
| SEO-13 | JS/CSS preload weight | Sum the sizes from the `Link:` header on `/` (script in §6) | 71 files, 3.17 MB raw / 830 KB gz | | |
| SEO-13 | HTML weight | `curl -s -A "$UA" $B/ \| wc -c` | 209 KB | | |
| SEO-13 | Cacheability | `curl -sI $B/ \| grep -iE 'cache-control\|set-cookie\|x-hcdn-cache-status'` | `no-cache, private`; 2 cookies; DYNAMIC | | |
| SEO-14 | Footer links | `curl -o /dev/null -w '%{http_code}' $B/privacy-policy` (and `/terms-of-service`) | 404 / 404 | | |
| SEO-16 | Signed media URLs | Media settings "protect media storage"; inspect an entry image URL for `?expires=&signature=` | Default on (prod value unknown) | | |
| SEO-17 | Hero image weight | DevTools Network → largest image on `/` | 206 KB PNG + 326 KB JPEG | | |
| SEO-19 | Prod = repo | Compare `/build/manifest.json` hash, or check `fonts.bunny.net` in prod `<head>` (removed in repo) | Drifted | | |
| SEO-20 | robots source | `curl -s $B/robots.txt` vs `RobotsController` output | Static file wins | | |
| SEO-23 | Googlebot access | GSC → URL Inspection → **Test live URL** on `/` and `/history` | Unknown (curl with Googlebot UA → 403) | | |

Copy the completed table into the Phase 1 doc's "Implementation notes" and adjust task scopes. A finding that no longer reproduces is closed with a note, not silently dropped.

## 4. Baseline capture (needed for measurement)

Record these before any SEO change ships, so improvements can be attributed later (Phase 7):

- [ ] GSC → Pages report: indexed / not-indexed counts and reasons (export CSV to `mdfiles/seo-plan/baselines/gsc-pages-YYYY-MM-DD.csv`).
- [ ] GSC → Performance: last 3 months of queries, pages, countries, devices (export).
- [ ] GSC → Sitemaps: status of `/sitemap.xml` and `/news-sitemap.xml`.
- [ ] GSC → Core Web Vitals report (likely "not enough data").
- [ ] Bing Webmaster Tools: import from GSC; record indexed count.
- [ ] Lighthouse (mobile) for `/`, `/history`, one entry page; save JSON reports.
- [ ] PageSpeed Insights field data (CrUX) for the origin, if available.
- [ ] Payload numbers from §3 (HTML size, JS/CSS weight, TTFB).

## 5. Deployment readiness (SEO-19)

The audit showed production running older templates than `main`. Before Phase 1:

- [ ] Write down the actual deploy procedure: git pull or upload, `composer install --no-dev`, `npm run build` (or committed `public/build`), `php artisan migrate --force`, `php artisan optimize:clear && php artisan config:cache && route:cache && view:cache`, queue restart.
- [ ] Confirm whether `route:cache` is used in production. `DynamicRouteServiceProvider` registers routes in a `booted` callback, and the new routes in Phase 2 must work with cached routes.
- [ ] Confirm the hosting layout: where the project lives, what the docroot is, and the contents of the root `.htaccess` (needed for P1-T4).
- [ ] Confirm there is a DB backup procedure before any data change (P1-T5).

## 6. Helper scripts (read-only)

Asset weight from the preload header:

```bash
B=https://thesindh.com; UA="Mozilla/5.0 (Macintosh) Chrome/141.0"
curl -s -D - -o /dev/null -A "$UA" "$B/" | grep -i '^link:' | tr ',' '\n' | grep -o 'https://[^>]*' |
while read a; do
  printf '%s %s\n' "$(curl -s -o /dev/null -w '%{size_download}' "$a")" \
                   "$(curl -s -H 'Accept-Encoding: gzip, br' -o /dev/null -w '%{size_download}' "$a")"
done | awk '{r+=$1; c+=$2} END {print "files="NR, "raw="r, "compressed="c}'
```

Sitemap health (every `<loc>` must return 200):

```bash
curl -s "$B/sitemap.xml" | grep -o '<loc>[^<]*' | sed 's/<loc>//' |
while read u; do echo "$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" "$u") $u"; done | sort | uniq -c -w3
```

## 7. Gate sign-off

| Item | Done | By | Date |
|---|---|---|---|
| Entry criteria (§1) met | | | |
| Overlap review (§2) done | | | |
| Re-baseline table (§3) filled | | | |
| Baselines (§4) captured | | | |
| Deploy procedure (§5) documented | | | |
| Phase 1 approved by owner | | | |
