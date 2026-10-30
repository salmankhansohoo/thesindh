# Phase 1 — Critical Crawl, Render & Index Fixes

| | |
|---|---|
| **Status** | Not started |
| **Goal** | Every public URL returns the right status code, a single clean URL, and complete SEO tags **in the raw HTML**. Test content leaves the index and measurement starts. |
| **Issues** | SEO-01 (head + body fallback), 02 (cleanup), 03, 04, 05 (stop-gap), 06, 07, 08 (cleanup), 09, 12, 14 (footer 404s), 19 |
| **Depends on** | [00-readiness-gate.md](00-readiness-gate.md) passed; decisions **D-1(a), D-2, D-6, D-10** |
| **Estimate** | 4–6 engineering days + owner time for hosting and data steps |
| **Branch** | `seo/phase-1-critical-fixes` |

---

## Pre-checks (re-verify before coding)

- [ ] Re-baseline rows SEO-01, 02, 03, 04, 06, 07, 09, 12, 14 from the gate table are still reproducible.
- [ ] `PublicLayout.tsx` `<Head>` SEO block is unchanged after the design refresh (it's replaced in P1-T1).
- [ ] `resources/js/app.tsx` / `ssr.tsx` `createInertiaApp` calls are unchanged.
- [ ] List every public Inertia component in use (`grep -rn "Inertia::render('Public\|Inertia::render('Frontend" app`). Every one must be covered by P1-T1 tests.

---

## Tasks

### P1-T1 · Server-rendered SEO head using Inertia `serverHead` (SEO-01, 07)

**Why:** without SSR, all SEO tags exist only after JavaScript runs. Inertia 3.9 (installed) supports `serverHead`: the server sends ready-made head tags as a page prop, and the client head manager adopts and updates them on navigation. Blade can print the same strings into the initial HTML, so no Node process is needed.

**Design**

1. **New service `app/Services/Seo/SeoHeadBuilder.php`.** Input: the existing SEO payload array from `SeoService::page()` / `forEntry()`. Output: `list<string>` of HTML tags, each with a stable `data-inertia` key so the client replaces rather than duplicates them:
   - `<title data-inertia="title">…</title>` (final, already-suffixed title)
   - `meta[name=description]` → key `description`; `meta[name=robots]` → `robots` (always emitted; default `index, follow, max-image-preview:large`)
   - `link[rel=canonical]` → `canonical`
   - OG: `og:type`, `og:url`, `og:title`, `og:description`, `og:image` (+ `og:image:width/height/alt` when known), `og:site_name`, `og:locale` → keys `og-*`
   - Twitter: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` → keys `tw-*`
   - Article: `article:published_time`, `article:modified_time`, `article:author` (only when `type=article`)
   - JSON-LD: `<script type="application/ld+json" data-inertia="schema">` using `json_encode(..., JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG)`. `JSON_HEX_TAG` prevents `</script>` injection from editor content.
   - All attribute values escaped with `e()`. Descriptions trimmed to ~160 characters on a word boundary; titles warned (logged) above 60 characters.
   - **hreflang is not emitted in Phase 1** (see P1-T8).
2. **Expose it to pages.** Add `SeoService::props(array $seo): array` returning `['seo' => $seo, 'head' => $builder->build($seo)]`, and use it in every `FrontendController` method instead of `'seo' => …` (home, history, culture, geography, blogs, blogShow, showContentManager, publicCollectionEntry, authorShow). `showContentManagerListing` and `showContentManagerCollection` currently pass **no** SEO; give them a listing SEO payload.
3. **Shared default.** In `HandleInertiaRequests::share()`, for non-admin requests add a lazy `head` default built from `SeoService::page()` (site defaults) **with `robots: noindex, follow`** for pages that don't provide their own (auth pages, account pages). Page props override shared props with the same key, so real pages win.
4. **Error pages.** In `bootstrap/app.php` `respond()` (renders `Error`), pass `'head' => SeoHeadBuilder::forError($status)`: title "Page not found | The Sindh" and robots `noindex`.
5. **Blade.** In `resources/views/app.blade.php`, replace `<title data-inertia>{{ config('app.name') }}</title>` with:
   ```blade
   @foreach (($page['props']['head'] ?? []) as $tag)
       {!! $tag !!}
   @endforeach
   ```
   Keep `@inertiaHead` (it outputs nothing without SSR and stays correct if SSR is enabled later).
6. **Client.** In `resources/js/app.tsx` and `resources/js/ssr.tsx`:
   - add `serverHead: true` to `createInertiaApp({...})`
   - make the title callback idempotent so admin pages still get a suffix but server titles aren't doubled:
     `title: (t) => (!t ? appName : t.endsWith(appName) ? t : \`${t} | ${appName}\`)`
     Use the same separator (` | `) in both files.
7. **`PublicLayout.tsx`.** Remove the `<title>`, meta, canonical, hreflang, OG, Twitter and JSON-LD elements from `<Head>` (now server-driven). Keep the `seo` prop on the component for any non-head uses (share buttons). Move GA/Pixel out (P1-T9).
8. **Remove the duplicate site-name suffix at its source.** Decide one place that appends `| {site name}`. **Recommendation:** `SeoHeadBuilder` appends it when missing. Remove manual suffixes from `SeoService::forEntry()`, `blogShow`, `authorShow`, and the `seo_title` strings in `resources/lang/*/frontend.php` (or let the builder detect them; the idempotent check covers both).

**Files:** `app/Services/Seo/SeoHeadBuilder.php` (new), `app/Services/SeoService.php`, `app/Http/Controllers/Frontend/FrontendController.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `bootstrap/app.php`, `resources/views/app.blade.php`, `resources/js/app.tsx`, `resources/js/ssr.tsx`, `resources/js/layouts/PublicLayout.tsx`, `resources/js/types/index.d.ts` (add `head?: string[]` to shared props), and the legacy `resources/js/pages/Frontend/Page.tsx`, `Post.tsx`, `Home.tsx`. They build their own `<Head>` and loaded the GA script, but **no controller renders them** (checked 31 Oct; only `Frontend/404` is referenced). Re-check after the CMS work, then delete them so they can't reintroduce duplicate tags.

**Tests (`tests/Feature/Seo/HeadTagsTest.php`)**
- For each public route with seeded content: the response body contains exactly one `<title`, one `meta name="description"`, one `rel="canonical"`, `og:title`, `og:image`, and a valid JSON-LD block (`json_decode` succeeds).
- The title doesn't contain the site name twice.
- An auth page (`/login`) contains `noindex`.
- A 404 response contains `noindex` and has status 404.
- JSON-LD escaping: an entry whose title contains `</script>` doesn't break out (assert `</script` is present).

**Manual verification**
- `curl -s $B/history | grep -c '<title'` returns 1, and the full tag set is present in raw HTML.
- In the browser, navigate Home → History → an entry → Back: `document.head` has no duplicated tags and the title updates (Inertia replaces the `data-inertia` keys).
- Facebook Sharing Debugger and the X card validator show the title, description and image.

**Risks and mitigations**
- *Duplicate tags after client navigation* — keys must match exactly between server and client. Covered by the manual navigation check above.
- *Admin titles changing* — the idempotent callback preserves "X | The Sindh" for admin pages.
- *Payload growth* — about 2–4 KB per page; acceptable, and reduced elsewhere in Phase 3.

---

### P1-T2 · Server-rendered fallback body (spike, go/no-go) (SEO-01)

**Why:** Google renders JavaScript, but Bing (partly), social scrapers and AI crawlers often don't. Without SSR, they see no H1, text or links.

**Approach**
- Replace `@inertia` in `app.blade.php` with the same output plus fallback content *inside* the root element. React `createRoot(el).render()` (used in `app.tsx` `setup`) replaces the children on boot:
  ```blade
  <script data-page="app" type="application/json">{!! json_encode($page, JSON_HEX_TAG) !!}</script>
  <div id="app">@includeWhen(isset($page['props']['seoBody']), 'seo.fallback-body', ['body' => $page['props']['seoBody'] ?? null])</div>
  ```
  Only when SSR is *not* responding. Keep `@inertia` when SSR is enabled; wrap the logic in a tiny Blade component.
- `seoBody` prop (built server-side, small): breadcrumb trail, H1, intro/excerpt, sanitised article HTML (entries), item links with titles (listings), primary navigation links. The **same content** the React page shows; this is not cloaking.
- Fallback styling: minimal inline CSS so the swap doesn't jump much (reserve header height, same max-width container).

**Go/no-go criteria (measure on staging)**
- CLS on `/history` and an entry page with the fallback: **≤ 0.1** (Lighthouse mobile, and the Performance panel's layout-shift track).
- No visible "flash" longer than one frame on a mid-range device (Moto G Power throttling profile).
- If either fails: ship P1-T1 only, and treat full SSR (D-1b, Phase 3) as the path to body HTML.

**Files:** `resources/views/app.blade.php`, `resources/views/seo/fallback-body.blade.php` (new), `FrontendController` (add `seoBody`), `app/Services/Seo/SeoBodyBuilder.php` (new).
**Tests:** a feature test asserting the raw HTML contains the entry title inside `<h1>` and at least N `<a href>` links on listing pages.

---

### P1-T3 · Correct translated SEO strings (SEO-06)

**Why:** `__('frontend.home.seo_title', [], 'The Sindh — …')` passes the English sentence as the **locale** argument, so SEO strings always come from `en`.

- Replace every `__($key, [], 'fallback')` in `app/` (16 calls at 31 Oct, mostly `FrontendController`) with `__($key)`. If a "default text" is wanted, use a helper: `trans_or($key, $default)` → `Lang::has($key) ? __($key) : $default`.
- Review the Sindhi strings: `resources/lang/sd/frontend.php` `home.seo_title` / `seo_description` describe "latest news and politics", which is off-message. Ask the owner or editor for corrected Sindhi copy. Add the missing `sd` keys for `blogs.seo_*` if absent. Urdu only once Urdu is active.
- Grep the whole app for the same misuse: `grep -rnE "__\('[^']+',\s*\[\],\s*'" app`.

**Tests:** with the frontend default language `sd`, `/history` HTML `<title>` equals the `sd` translation; with `en` set in the session, it equals the English one.

---

### P1-T4 · Fix `/public/*` duplicates and trailing-slash redirects (SEO-03) — hosting change, D-2

**Option (a), recommended:** set the website root to `<project>/public` in hPanel (or replace `public_html` with a symlink to it).
1. Back up the current root `.htaccess` and record its contents in "Implementation notes" below.
2. Change the docroot in a maintenance window; run `php artisan storage:link` if storage links break.
3. Verify the checks below, then remove the old root rewrite file.

**Option (b), fallback:** root `.htaccess` (before the rewrite into `public/`):
```apache
RewriteEngine On
# 1) Never expose /public/ in URLs
RewriteCond %{THE_REQUEST} \s/public/([^\s?]*) [NC]
RewriteRule ^ /%1 [R=301,L,NE]
# 2) Strip trailing slash (not for real directories)
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.+)/$ /$1 [R=301,L]
# 3) Internal rewrite into public/
RewriteRule ^(.*)$ public/$1 [L]
```
Also remove the trailing-slash rule from `public/.htaccess` if the root rule handles it (avoids the double pass that adds `/public`).

**Verify (both options)**
- `curl -sI $B/history/` → `301` → `Location: https://thesindh.com/history`
- `curl -sI $B/public/history` → `301` → `/history` (or 404)
- `curl -sI $B/public/` → `301` → `/`
- `curl -sI $B/.env` → 403/404 (sanity)
- Assets, `/media/*`, `/storage/*` and `/build/*` still load.

**Rollback:** restore the backed-up `.htaccess` or the docroot setting (keep instructions in notes).

---

### P1-T5 · Remove test and placeholder content from the index (SEO-02, 08) — data change, D-6

1. Take a DB backup (record the file name and time in notes).
2. Set `status = 'draft'` for: `content_page` entries `page-one`, `sample-page`, `et-impedit-nemo-et`, and every `*-copy-*` row; and the `about_us` entry behind `/about_us/aboutustitle`. Do it through the admin UI (keeps the audit log) or a reviewed one-off artisan command, never raw SQL on production without review.
3. Decide on the test "Page" content type (D-6): disable `is_frontend_enabled` until it's rebuilt in Phase 4.
4. Return **410 Gone** for the removed URLs (fast de-indexing): add them to a temporary `config/seo.php` `gone` list checked by middleware, or as the first rows of the Phase 2 `redirects` table with status 410.
5. In GSC, use Removals → temporary removal for the test URLs (optional, speeds things up).

**Verify:** the URLs return 410, they're absent from `/sitemap.xml`, and the admin can still view them as drafts in preview.

---

### P1-T6 · Real 404s instead of soft 404s (SEO-04)

- `app/Services/DynamicRouteService.php::registerCatchAllRoute()`: replace `Inertia::render('Frontend/404', …)` with `abort(404)`. The existing `withExceptions()->respond()` in `bootstrap/app.php` already renders the `Error` page with the correct status code. Delete `resources/js/pages/Frontend/404.tsx` if unused afterwards (grep first).
- Find why `/about_us/{slug}` falls through to the fallback while appearing in the sitemap: `SeoService::publicEntryUrl()` default branch vs `DynamicRouteService::registerContentTypeRoutes()` (`safelyMatchRoute` may treat the pattern as taken by `/{collection}/{identifier}` or `/{identifier}`). Record the finding; the full fix is P2-T1 (a single URL resolver).
- Fix `showContentManager()` query precedence: `where('api_id', …)->orWhere('frontend_slug', …)->where('is_frontend_enabled', true)` should be grouped, so a disabled type can't be served by `api_id`.
- Make sure the `Error` page is wrapped in public navigation (Header/Footer) for the public context, so users and crawlers can continue (internal linking).

**Tests (`tests/Feature/Seo/StatusCodesTest.php`):** `/a/b/c` → 404; `/history/does-not-exist` → 404; `/posts/does-not-exist` → 404; a published entry → 200; a draft entry (anonymous) → 404; error pages contain `noindex`.

---

### P1-T7 · Default social image and logo (SEO-09)

- Owner supplies: a 1200×630 default share image (JPG/WebP, < 200 KB) and a square logo (≥ 512×512 PNG). Store them in `public/images/brand/` (versioned in git) or upload them via settings.
- `SeoService::logoUrl()`: fall back to the real asset instead of the missing `/images/logo.png`. Add `defaultShareImageUrl()` for `og:image`; `logoUrl()` stays for JSON-LD `logo`.
- Add `og:image:width`, `og:image:height` and `og:image:alt` for the default image.
- Admin: confirm the `site_logo` setting upload works and is used (Settings → General).

**Verify:** `curl -sI` on the og:image URL → 200 `image/*`; the Facebook debugger shows the image.

---

### P1-T8 · hreflang stop-gap (SEO-05)

The current hreflang tags are invalid (`en_US`, alternates that redirect). Until Phase 5 introduces language URLs:
- **Remove** all `<link rel="alternate" hreflang>` output (they're harmful as they are). P1-T1 already doesn't emit them; make sure `PublicLayout` doesn't either.
- Keep `<html lang>` correct per the response (already in Blade).
- Note in the Phase 5 doc that hreflang is reintroduced there.

---

### P1-T9 · Analytics and Search Console (SEO-12)

- Owner provides the real GA4 Measurement ID (or GTM container) → set `google_analytics_id` in settings. Add validation in the settings form: `/^G-[A-Z0-9]{6,}$/`, and reject the placeholder.
- Move GA loading from `PublicLayout` `<Head>` into Blade (`resources/views/partials/analytics.blade.php`), output only when a valid ID is set, only on public (non-admin) pages, and only in production (`app()->environment('production')`).
- Send page views on Inertia navigation: in `app.tsx`, `router.on('navigate', e => window.gtag?.('event', 'page_view', { page_location: location.href, page_title: document.title }))`, with `send_page_view: false` in the initial config to avoid double counting.
- Facebook Pixel: same treatment, or remove if unused (owner decision).
- Verify GSC with a DNS TXT record (covers all protocols and subdomains). Submit `/sitemap.xml` after P1-T5. Import into Bing Webmaster Tools.
- Consent: if EU/UK traffic matters, add Consent Mode v2 defaults (denied until accepted). Owner decision; note it in D-10.

**Verify:** GA4 Realtime shows page views for an initial load and two client-side navigations.

---

### P1-T10 · Footer and broken internal links (SEO-14 partial)

- After the design refresh lands, list every link in Header and Footer and check each status (script in the gate doc).
- `/privacy-policy` and `/terms-of-service` are still linked in the redesigned (uncommitted) `Footer.tsx` as of 31 Oct: create real pages (via the Pages type once rebuilt) or remove the links until they exist. Legal pages also support trust signals.
- Replace `href="#"` placeholders (social icons with empty URLs) with conditional rendering: hide the icon when the URL setting is empty.

---

### P1-T11 · Deploy and post-deploy checks (SEO-19)

- Deploy following the procedure documented in the gate (§5). Clear and rebuild caches.
- Post-deploy smoke test (scripted): status codes, head tags, sitemap, a GA4 hit.
- GSC: URL Inspection → Live test on `/`, `/history`, one entry → "View tested page" shows full head tags and the rendered body. Request indexing for the home page and section pages.

---

## Acceptance criteria

- [ ] Raw HTML (no JS) of every public template has: one title (no duplicated site name), meta description, robots, canonical, OG/Twitter with a working image, valid JSON-LD. Verified by `HeadTagsTest` and curl.
- [ ] Client-side navigation doesn't duplicate head tags (manual check recorded).
- [ ] Sindhi pages have Sindhi titles and descriptions; English pages English ones.
- [ ] `/x/y/z` → 404 with `noindex`; `/history/` → 301 `/history`; `/public/*` → 301 to the clean path.
- [ ] Test entries return 410 and are absent from the sitemap; the sitemap contains only 200, indexable URLs.
- [ ] No `hreflang` tags until Phase 5.
- [ ] GA4 records page views including Inertia navigations; GSC is verified and the sitemap submitted.
- [ ] Footer has no links to 404s or `#`.
- [ ] (If P1-T2 is a go) the raw HTML body contains the H1, intro and links for listing and entry pages, with CLS ≤ 0.1.
- [ ] `php artisan test` is green, including the new `tests/Feature/Seo/*`.

## Regression checklist

Admin login and dashboard · content create/edit/publish/preview (draft preview still `noindex`) · language switcher (session-based still works) · comments and chat widget on entries · page-builder pages · media display on entries · dark mode · RTL layout.

## Rollback

Each task is a separate commit; revert per task. Hosting (P1-T4): restore `.htaccess` or the docroot from notes. Data (P1-T5): set status back to `published`, or restore from the backup taken in step 1.

## Measuring impact (2–6 weeks after release)

GSC Pages report: "Soft 404" → 0; "Duplicate without user-selected canonical" falling; "Crawled – currently not indexed" falling. URL Inspection shows full head tags. Social shares show rich previews. GA4 starts producing the traffic baseline.

## Implementation notes

_Record re-baseline results, hosting details, backup references and deviations from this plan here._
