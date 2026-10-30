# Phase 3 — Performance & Core Web Vitals

| | |
|---|---|
| **Status** | Not started |
| **Goal** | Public pages load fast on mid-range Android over mobile networks (the core audience): small JS, small HTML, cacheable responses, optimised images and fonts. Optionally, true SSR. |
| **Issues** | SEO-13, 17, 25, 26, SEO-01 step 3 (true SSR, D-1b) |
| **Depends on** | Phase 1 shipped. Decisions **D-8, D-9** (and **D-1b** for SSR). Benefits from Phase 5 for CDN caching (language in URL). |
| **Estimate** | 5–8 engineering days (+2–4 if SSR) |
| **Branch** | `seo/phase-3-performance` |

## Baseline (30 Oct 2026 — re-measure at the gate)

| Metric | Value |
|---|---|
| Assets preloaded on `/` | 71 files, 3.17 MB raw / 830 KB compressed |
| Largest public chunks | `mdx-editor` 1.2 MB, `app.css` 409 KB, `recharts` 368 KB, `lucide-dynamic` 235 KB, `react-vendor` 207 KB, `framer-motion` 134 KB, `dnd` 106 KB |
| HTML document | 209 KB (Ziggy routes ≈ 70 KB in `<head>` + 42 KB as a prop; translations 92 KB) |
| TTFB (uncached) | 0.55–0.66 s; `Cache-Control: no-cache, private`; CDN `DYNAMIC` |
| Hero images | 206 KB PNG + 326 KB JPEG; no `srcset`/dimensions |
| Fonts | 43 `@font-face` (TTF) via PHP `/fonts.css` + `fonts.bunny.net`; `favicon.svg` 280 KB |

**Targets:** public JS < 200 KB compressed on first load · HTML < 60 KB · TTFB < 200 ms for cached anonymous pages · Lighthouse mobile ≥ 85 · field LCP < 2.5 s, INP < 200 ms, CLS < 0.1 (p75).

## Pre-checks

- [ ] Re-measure the baseline after the design refresh (new WebP images, new Header/Footer, `MotionConfig` added to `PublicLayout`).
- [ ] Check the language-font refactor (`body_font_id`, `heading_font_id`, `ui_font_id`): where is `fonts.css` generated now, and which fonts are loaded per language?
- [ ] Install `rollup-plugin-visualizer` (dev, D-8) and generate a treemap for the public entry before changing anything. Save it to `mdfiles/seo-plan/baselines/`.

---

## Tasks

### P3-T1 · Stop shipping admin libraries to public pages (SEO-13)

- **Hypothesis (verify with the treemap):** the custom `manualChunks` in `vite.config.ts` forces any `node_modules` module into a named chunk. When a shared dependency (used by both the editor and public code) gets assigned to `mdx-editor` or `recharts`, every public page has to load that whole chunk.
- **Fix candidates, in order:**
  1. Remove `manualChunks` entirely and let Rollup split by dynamic imports. Keep only `react-vendor` if long-term caching matters.
  2. If kept, return a chunk name **only** for modules exclusively used by admin. Better: split by importer (the `getModuleInfo` / `importers` check) or use `output.advancedChunks` (Rolldown) groups with `test` plus a `minShareCount`.
  3. Make sure no public module imports from admin-only files (e.g. `components/ui/field-container-config.tsx` imports recharts or mdx). Grep the public tree for imports of `@/components/Mdx*`, `recharts`, `@hello-pangea/dnd`.
- **Lazy-load public extras:** `ChatWidget`, `CommentsSection`, the share sheet, `sonner` `Toaster` (render on first use) via `React.lazy` + `Suspense`, loaded after `requestIdleCallback`.
- **Icons:** `lucide-dynamic` (the whole icon map, 235 KB) is preloaded on public pages even though no public component imports `DynamicIcon` directly (checked 31 Oct). Use the treemap to find the importer (shared UI component, or the `manualChunks` rule for `dynamicIconImports`). Keep dynamic icons for the admin icon picker only.
- **framer-motion:** use `LazyMotion` + `domAnimation` (≈ 15 KB) instead of the full `motion` bundle on public pages, or CSS animations for simple fades.
- **Echo / Pusher bootstrap in `app.tsx`:** the top-level dynamic import runs on every public page and logs a lot to the console. Load it only for authenticated admin/chat contexts, and remove the debug `console.log`s.

**Acceptance:** the treemap for `Public/Home` shows no `@mdxeditor`, `recharts`, `@hello-pangea/dnd` or `lucide-react/dynamicIconImports`; first-load JS < 200 KB gzip.

### P3-T2 · Slim the HTML and shared props (SEO-13, 26)

- **Ziggy:** create `config/ziggy.php` (it doesn't exist yet) with groups (`public` = `home`, `public.*`, `sitemap.*`, `api.comments.*`, `api.chat.*`, `login`, `register`, …; `admin` = everything else). In `app.blade.php`, use `@routes('public')` for non-admin requests and full routes for admin. Remove the duplicate `ziggy` shared prop if only `location` and `query` are needed (share just those).
- **Shared props (`HandleInertiaRequests::share`):**
  - Admin-only keys (`accountStatuses`, `suspendedContentVisibilities`, `defaultSuspendedContentVisibility`, `unreadChatCount`, `pendingCommentsCount`, `pendingUsersCount`, `sidebarOpen`) only when `$isAdmin`.
  - Drop `quote` (an `Inspiring` quote on every request) unless used.
  - `translations.frontend`: send only the namespaces the page needs (e.g. `common`, `nav`, `footer`, plus the page's own namespace), or load per-page translations lazily. Target < 15 KB.
  - `frontendSettings`: cache the whole array (`Cache::remember('frontend_settings', …)`, busted on settings save) instead of ~25 `GlobalSetting::getSetting()` calls per request. **Confirmed:** `GlobalSetting::getSetting()` runs `where('key', …)->first()` with no caching, so each call is a DB query (more in `SeoService`). Add a request-level memo plus a cached map of all settings, busted in `setSetting()`.
- **Remove `public/build/manifest.json` from the web** (748 KB; information disclosure) via an `.htaccess` deny, or move the build manifest outside the docroot (`build_directory` config).

**Acceptance:** HTML of `/` < 60 KB; no admin route names in public HTML.

### P3-T3 · Cacheable anonymous responses (SEO-13) — D-9

**Step 1 (before Phase 5):** response cache in Laravel.
- Middleware `CachePublicResponse` for GET/HEAD on public routes, for guests (no auth cookie), status 200. Key = full URL + language code (from the session until Phase 5) + asset version. TTL 10 minutes; tag-based busting on content save/publish/delete and settings save.
- Skip when: authenticated; `?preview`; flash messages present; `X-Inertia` partial reloads (or key them separately with the `X-Inertia` header in the key).
- The `view_count` increment (SEO-25) must move out of the request path anyway: queue it, or batch it via `Cache::increment` with a scheduled flush, and skip known bots (user-agent check).

**Step 2 (after Phase 5 puts the language in the URL):** CDN caching.
- A sessionless middleware group for public pages: no `StartSession`, no `VerifyCsrfToken` cookie, no `XSRF-TOKEN`, so responses carry no `Set-Cookie`. Comments and chat obtain CSRF via `/sanctum/csrf-cookie` on interaction.
- `Cache-Control: public, max-age=0, s-maxage=600, stale-while-revalidate=86400` and `Vary: Accept-Encoding` (not `Cookie`). Purge the Hostinger CDN on publish (API or hPanel "flush cache"; investigate the API availability).
- **Risk:** CSRF, the language switcher, flash messages and the "FloatingEditButton" for staff all depend on the session today. Staff see uncached pages (cookie present → bypass).

**Acceptance:** repeat anonymous request TTFB < 200 ms (step 1, server timing) and `x-hcdn-cache-status: HIT` (step 2).

### P3-T4 · Image pipeline (SEO-17)

- **Reuse the design session's new WebP set** (`public/images/sindh/**/*.webp`, `-800` variants). Build a `<ResponsiveImage>` component (or extend an existing one if the design refresh added it) that:
  - outputs `<picture>` / `srcset` (`-800`, full size), `sizes`, explicit `width`/`height` (or `aspect-ratio`)
  - `loading="lazy"` + `decoding="async"` by default; `fetchpriority="high"` and **no** lazy for the LCP hero
  - requires `alt` (TypeScript prop is required; empty string allowed only for decorative images)
- **CMS uploads:** extend `ProcessMediaUpload` (Intervention Image 3 is already a dependency) to generate WebP (and optionally AVIF) variants at 480/800/1200/1600 px, and store their dimensions in `media` metadata. The presenter exposes `srcset` data to the frontend.
- **Fix mislabeled assets:** `images/sindh/history/indus-valley.png` is actually a JPEG; rename or convert.
- **OG images:** make sure the default and per-entry `og:image` are 1200×630 JPEG/WebP < 300 KB.
- **Favicon:** `favicon.svg` is 280 KB (probably embedded raster); replace it with an optimised SVG (< 5 KB) or rely on the PNG and ICO set.

**Acceptance:** LCP image < 120 KB on mobile; no CLS from images; all content images have dimensions and alt text (axe / Lighthouse audit).

### P3-T5 · Fonts (SEO-17)

- Convert the used Sindhi/Arabic-script fonts to **WOFF2**, subset to the needed Unicode ranges (Arabic + Sindhi extensions U+0600–06FF, U+0750–077F, U+FB50–FDFF, U+FE70–FEFF, plus Latin basic for numerals and punctuation). The admin already has a font conversion service (`FontConversionService` / `PurePHPFontConversionService`); confirm it can produce WOFF2 or do it at build time with `fonttools`.
- Only emit `@font-face` for fonts **assigned to active languages** (after the font-ID refactor this should be straightforward), not all 43 in the library.
- Serve the generated font CSS as a **static, versioned file** (written on settings save to `public/fonts/generated-{hash}.css`) instead of the PHP route `/fonts.css` on every page view. Long cache headers.
- `font-display: swap` (or `optional` for body text to avoid layout shifts), and `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the 1–2 fonts used above the fold of the current language.
- Remove the `fonts.bunny.net` request if Instrument Sans isn't used on public pages (the production head still has it; the repo template doesn't).

**Acceptance:** ≤ 2 font files on first view; total font bytes < 150 KB for the Sindhi UI; no render-blocking font CSS from PHP.

### P3-T6 · Database and server work per request

- Laravel Debugbar / Telescope on staging: count queries for `/`, `/history`, and an entry. Targets: < 15 queries, no N+1.
- Known hot spots:
  - `Schema::hasTable` / `hasColumn` calls in controllers on every request: cache the schema checks or resolve them once per content type.
  - `ContentType` lookups repeated per request: memoise.
  - `ContentManagerFrontendPresenter::buildMergedFieldMap()` loads fields and translations per entry: eager-load for listings.
  - `GlobalSetting::getSetting` per key (P3-T2).
  - `DynamicRouteService::safelyMatchRoute()` runs `Route::getRoutes()->match()` for every content type at boot on every request when routes aren't cached; confirm `route:cache` in production, or cache the registration result.
- Add indexes if missing: `(status, published_at)` and `slug` (unique) on each `content_*` table. Check `ContentTypeService` table creation.

### P3-T7 · True SSR (optional, D-1b)

Only if the owner approves a Node-capable host.
- Make the SSR bundle a deploy artefact (`npm run build:ssr`; stop ignoring it in deploy, or build on the server).
- Run `php artisan inertia:start-ssr` under supervisor/pm2; health check with `php artisan inertia:check-ssr`; set `INERTIA_SSR_URL`.
- Fix SSR-unsafe code: `window`, `document`, `localStorage`, `matchMedia` at module scope or during render (`app.tsx` Echo bootstrap, `use-appearance`, `LanguageContext`, `FontProvider`, `ChatWidget`). Guard with `typeof window !== 'undefined'` or move into `useEffect`.
- Switch the client from `createRoot` to `hydrateRoot` when SSR markup is present (Inertia 3 handles this when `setup` uses the provided helper; adjust the custom `setup` in `app.tsx`).
- Retire the Phase 1 fallback body (`seo/fallback-body.blade.php`), since SSR provides the real body.
- Set `INERTIA_SSR_THROW_ON_ERROR=false` in production, log `SsrRenderFailed` events, and alert when the fallback rate exceeds 1%.

**Acceptance:** raw HTML equals the hydrated DOM for public pages (no hydration warnings in the console); TTFB with SSR < 400 ms uncached.

---

## Acceptance criteria (phase)

- [ ] Targets in the baseline table met and recorded (before and after) in Implementation notes.
- [ ] Lighthouse mobile ≥ 85 for `/`, `/history`, an entry, `/posts`.
- [ ] No admin libraries in public chunks (treemap attached).
- [ ] Anonymous repeat views served from cache.
- [ ] No functional regressions (list below).

## Regression checklist

Chat widget, comments (CSRF), language switcher, dark mode, RTL, staff floating edit button, admin editor (MDX, page builder, drag-and-drop, charts on the dashboard), image uploads and conversions, font settings screens.

## Rollback

Every optimisation is its own commit. The response cache has a kill switch (`SEO_RESPONSE_CACHE=false`). The CDN cache headers live behind a config flag. SSR is controlled by `INERTIA_SSR_ENABLED`.

## Measuring impact

GSC Core Web Vitals report (field data needs traffic; may stay "insufficient data" at first). RUM via `web-vitals` → GA4 (Phase 7). Lighthouse CI in the pipeline. Crawl stats in GSC: average response time should drop.

## Implementation notes

_Before/after numbers, treemap links, and decisions taken during implementation._
