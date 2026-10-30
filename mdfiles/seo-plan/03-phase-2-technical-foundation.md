# Phase 2 — Technical SEO Foundation

| | |
|---|---|
| **Status** | Not started |
| **Goal** | One source of truth for public URLs. Accurate sitemaps, consistent canonical and robots rules, a truthful entity graph, durable redirects, and crawlable topic hubs. |
| **Issues** | SEO-08, 10, 11, 14 (hubs), 15 (partial), 16, 18 (redirects), 20, 24 |
| **Depends on** | Phase 1 shipped (head builder in place); decisions **D-4, D-5, D-7** |
| **Estimate** | 6–8 engineering days |
| **Branch** | `seo/phase-2-foundation` |

---

## Pre-checks

- [ ] Content types, table names and the `seo_settings` column are unchanged after the CMS modernisation work (`ContentTypeService` columns list).
- [ ] Is `route:cache` used in production (gate §5)? Affects P2-T1 / P2-T5 route registration.
- [ ] Current `post_url_structure`, `page_url_structure` and `blog_url_pattern` settings in production (audit: `/blog/{slug}`, `/{slug}`, `/blog`).
- [ ] Which taxonomy system is authoritative? Posts read `data['category']` / `data['tags']` (JSON strings); collections use the `content_categories` / `content_tags` pivots with the `categories` / `tags` tables. Record the finding; P2-T6 needs one.

---

## Tasks

### P2-T1 · `PublicUrlResolver` — one source of truth for public URLs (SEO-08, 10)

**Problem:** URLs are built in three places that disagree: route definitions (`routes/web.php`, `DynamicRouteService`), `SeoService::publicEntryUrl()` (sitemap, canonical), and `UrlStructureService` (settings patterns). Result: the sitemap emits `/blog/{slug}` while the route is `/posts/{slug}`, and `/about_us/{slug}` resolves to the fallback.

**Design:** `app/Services/Seo/PublicUrlResolver.php`
- `entryUrl(ContentType $type, object $entry, ?string $locale = null): ?string` returns the canonical absolute URL, or `null` if the type has no public route (which also means: not in the sitemap, no canonical).
- `sectionUrl(ContentType $type, ?string $locale = null): ?string`
- `taxonomyUrl(string $kind, object $term, ?ContentType $type = null): string` (P2-T6)
- `matches(Request $request, string $canonical): bool` (used by the redirect-to-canonical middleware)
- Internally uses **named routes** (`route('public.collection.show', …)`, `route('public.blogs.show', …)`, `route("content.{$apiId}.show", …)`), so a URL can only be produced if the route exists. Remove hard-coded paths from `SeoService::publicEntryUrl()` and `SitemapController::news()`.
- Locale parameter reserved for Phase 5 (no-op until then).
- **Settings clean-up:** the post URL setting must match the registered route. Either register the post route from `post_url_structure`, or make `/posts/{slug}` authoritative and hide or disable the post permalink setting in admin. **Recommendation:** `/posts/{slug}` fixed; keep `UrlStructureService` patterns only for content types that actually route through `DynamicRouteService`.

**Tests:** for every frontend-enabled content type with a published entry: `GET resolver->entryUrl()` → 200, and the canonical tag equals that URL.

### P2-T2 · Canonical, robots and redirect-to-canonical policy (SEO-10)

| URL pattern | Response |
|---|---|
| `/history/{id}` (numeric, slug exists) | **301** → `/history/{slug}` |
| `/posts/{id}`, `/{page-id}` | 301 → slug URL |
| Wrong letter case `/History` | 301 → lowercase (middleware; only for known prefixes) |
| `?page=1` | 301 → URL without `page` |
| `?page=n` (n>1) | 200, **self-canonical** including `?page=n`, `robots: index, follow` |
| `?page=n` beyond last page | 404 |
| `?search=`, `?from=`, `?to=` | 200, `robots: noindex, follow`, canonical → base listing |
| `?category=`, `?tag=` on listings | 301 → taxonomy hub URL (P2-T6) |
| Unknown query params (`utm_*`, `fbclid`) | 200, canonical strips them |
| `?preview`, `admin_token` | `noindex, nofollow` (already for drafts; extend to all preview responses) |

Implementation:
- `app/Services/Seo/CanonicalPolicy.php`: given the request and the resolver URL, returns `['canonical' => …, 'robots' => …, 'redirect' => ?string]`.
- Use it in `FrontendController` (listing and detail methods) and `SeoService::page()` instead of `url()->current()` and hard-coded `url('/history')`.
- Add `rel="prev"` / `rel="next"` links (still useful for Bing; harmless) via the head builder.
- **Fix the blog filters:** tag and category filtering currently runs in memory after pagination (`FrontendController::blogs`), giving wrong counts and pages. Move it into SQL (JSON query or pivots, per P2-T6) before `paginate()`.

**Tests:** `CanonicalPolicyTest` (unit) for every row above; feature tests for the 301s.

### P2-T3 · Sitemaps rebuilt (SEO-08)

- `/sitemap.xml` becomes a **sitemap index** pointing to:
  - `/sitemaps/pages.xml` (home, section landings, static pages)
  - `/sitemaps/{section}.xml` per public collection (`history`, `culture`, `geography`, `posts`, and other enabled types). Paginate at 5,000 URLs per file (`/sitemaps/history-2.xml`).
  - `/sitemaps/topics.xml` (taxonomy hubs with at least 1 published item, P2-T6)
  - `/sitemaps/authors.xml` (Phase 4)
- Each `<url>`: `loc` from `PublicUrlResolver`; `lastmod` = the entry's `updated_at` (W3C datetime). Sections use the max `updated_at` of their items, **never "now"**. `<image:image><image:loc>` for the featured image (stable URL, see P2-T7). Drop `changefreq` and `priority` (Google ignores them).
- Same visibility rules as the public pages: `status = published`, `published_at <= now()`, `deleted_at IS NULL`, author visibility filter, `seo_settings.robots` not `noindex`, `seo_settings.in_sitemap !== false`.
- Cache each file (`Cache::remember('sitemap:history:1', 3600, …)`); bust on entry save/publish/delete (model events or an `EntryPublished` event from `ContentManagerController`).
- Stream large files (chunked query) to keep memory flat.
- **News sitemap:** remove the route and the robots.txt line if D-5 = reference site; otherwise restrict it to the news section.
- Phase 5 adds `xhtml:link` hreflang alternates. Design the view so they can be added without restructuring.

**Files:** `SitemapController.php` (rewrite), `resources/views/sitemaps/index.blade.php` (sitemapindex), `resources/views/sitemaps/urlset.blade.php` (new), `routes/web.php` (add `/sitemaps/{name}.xml`), `app/Services/Seo/SitemapBuilder.php` (new).

**Tests:** XML well-formed (`simplexml_load_string`); every `<loc>` in a seeded DB returns 200 and is self-canonical (`SitemapIntegrityTest`); drafts, future-dated, trashed and noindex entries are excluded.

### P2-T4 · Structured data rewrite (SEO-11, 24)

Following D-5 (default: reference/heritage site).

- **Site graph** (on every page, via the head builder):
  ```json
  {"@context":"https://schema.org","@graph":[
    {"@type":"Organization","@id":"https://thesindh.com/#organization","name":"The Sindh","url":"https://thesindh.com/",
     "logo":{"@type":"ImageObject","url":"…/logo-512.png","width":512,"height":512},"sameAs":["…settings…"],"foundingDate":"…setting…"},
    {"@type":"WebSite","@id":"https://thesindh.com/#website","url":"https://thesindh.com/","name":"The Sindh",
     "inLanguage":"sd","publisher":{"@id":"https://thesindh.com/#organization"}}
  ]}
  ```
- **Entries:** `Article` (History/Culture/Geography) or `BlogPosting` (posts) with `@id` = `{url}#article`, `headline`, `description`, `image` (≥1200 px wide when available), `datePublished`, `dateModified`, `author` → `Person` with `@id` = author page (Phase 4; until then, `Organization` `@id`), `publisher` → `#organization`, `isPartOf` → `#website`, `inLanguage` = the response language, `articleSection`, `about` / `mentions` → `Place` / `Thing` nodes with `sameAs` Wikipedia/Wikidata when the editor supplies them (Phase 6 field).
- **Listings and hubs:** `CollectionPage` + `ItemList` (first page items) + `BreadcrumbList`.
- **Author pages:** `ProfilePage` with `mainEntity` → `Person`.
- Remove: `NewsMediaOrganization`, `NewsArticle` (unless D-5b), the hard-coded `foundingDate: 2020`, the default author "The Sindh Reporter", nested `@context` inside `@graph` items, and the `SearchAction` (no real search results page). Bring `SearchAction` back if a `/search` page is built.
- **Remove `<meta name="keywords">`** (SEO-24) from the head builder. Leave the editor field until Phase 6 repurposes it as "focus topics" (internal use only).
- Organise as small classes in `app/Services/Seo/Schema/` (`OrganizationNode`, `WebSiteNode`, `ArticleNode`, `BreadcrumbNode`, `ItemListNode`), each returning arrays. `SeoService` composes them.

**Tests:** snapshot tests of the JSON-LD per template; a CI check that runs `json_decode` and asserts the required properties. Manual: Rich Results Test (Article, Breadcrumb) and validator.schema.org with no errors.

### P2-T5 · Redirect manager and slug history (SEO-18) — DB change, D-7

- **Migration `create_redirects_table`:** `id`, `from_path` (string, unique, normalised: lowercase, no trailing slash, no query), `to_path` (string, path or absolute URL), `status_code` (301/302/410), `source` (`manual`, `slug_change`, `import`, `cleanup`), `hits` (unsigned int), `last_hit_at`, `created_by`, timestamps.
- **Model** `App\Models\Redirect`; cached map (`Cache::rememberForever('redirects:map')`, busted on save).
- **Middleware `HandleRedirects`**, registered early in the `web` group, only for GET/HEAD and non-admin paths: when the path matches, respond 301/302 with `Location`, or 410. Increment hits asynchronously (queued, or `DB::table()->increment` after the response with `defer()`).
- **Automatic slug history:** in `ContentManagerController::collectionUpdate()` (and PageBuilder equivalents), when `slug` changes on a published entry, create `redirect(old_url → new_url, source=slug_change)`. Collapse chains (A→B, B→C ⇒ A→C) and prevent loops.
- Import the P1-T5 temporary `gone` list as `410` rows.
- **Admin UI** (minimal here; polished in Phase 6): list/create/delete under Settings → SEO → Redirects, permission `manage-seo` (or `manage-settings` until Phase 6).
- **Slug policy (D-4):** if (a), make `slug` an explicit editable field with live validation (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). Generate the suggestion from the English title or translation, not from Sindhi script. Existing entries keep their slugs.

**Tests:** `RedirectsTest` (301/410, hit counting, chain collapse, loop prevention, admin paths ignored); slug change creates a redirect.

### P2-T6 · Topic hubs: crawlable category and tag pages (SEO-14)

- Choose the authoritative taxonomy (pre-check). **Recommendation:** the existing `categories` / `tags` tables plus `content_categories` / `content_tags` pivots for all types; migrate posts' JSON `category` / `tags` into pivots (one-off command, reversible).
- **Routes:**
  - `/{section}/topic/{category-slug}` (e.g. `/history/topic/indus-valley-civilization`) → `FrontendController::taxonomy()` listing published entries in that section and category, paginated.
  - `/tags/{tag-slug}` cross-section (optional; tags are often thin, so `noindex` hubs with fewer than 3 items).
- **Hub page content:** H1 = term name, a **term description** (editors can write an intro; add a `description` column to `categories` if missing), item list, related hubs, breadcrumbs. Indexable only when there are ≥ 3 published items (otherwise `noindex, follow`).
- Listing pages link to their hubs (chips); entry pages link to their categories.
- Old `?category=` / `?tag=` URLs 301 to the hubs (P2-T2).

**Tests:** hub returns 200 with items; empty hub → 404; thin hub → `noindex`; included in `topics.xml` only when indexable.

### P2-T7 · Stable public media URLs (SEO-16)

- **Problem:** with `protect_media` enabled (default `true` in `config/protected_storage.php`), `ContentManagerFrontendPresenter::signMediaUrlsInStructure()` rewrites every media URL on public pages into an expiring signed URL (`?expires=…&signature=…`). Image URLs change over time: Google Images can't consolidate them, OG images can expire in social caches, and the CDN can't cache images.
- **Fix:** media attached to **published, public** entries are public by nature. Serve them via stable `/media/{path}` URLs without signatures, with long cache headers (`Cache-Control: public, max-age=31536000, immutable` when the filename is content-hashed). Keep signing for drafts, private folders and admin-only media.
- Implementation options: (a) mark media as `is_public` when attached to a published entry; or (b) skip signing in the presenter for published, non-preview responses. **Recommendation:** (b) first (small), (a) later if needed.
- Coordinate with `ProtectedStorageService` / `PublicMediaController` tests (`tests/Feature/PublicMediaUrlTest.php`, `ProtectedStorageTest.php`) so draft and private protection doesn't regress.

**Tests:** the published entry image URL has no `signature` param and returns 200 with public cache headers; a draft's media is still protected.

### P2-T8 · Single robots.txt source (SEO-20)

- Delete `public/robots.txt`; serve only `RobotsController` (so it can be environment-aware).
- Production:
  ```
  User-agent: *
  Disallow: /admin
  Disallow: /api/
  Disallow: /login
  Disallow: /register
  Disallow: /*?*preview=
  Disallow: /*?*admin_token=

  Sitemap: https://thesindh.com/sitemap.xml
  ```
  Don't block `/build/` or `/media/` (Google needs CSS, JS and images to render). Don't block search URLs in robots; they're handled with `noindex` (a blocked page can't show its noindex).
- Non-production (`APP_ENV` ≠ production, or a host containing `staging`): `Disallow: /` plus an `X-Robots-Tag: noindex` header middleware.
- Add a response cache header (1 h).

**Tests:** production vs staging output; `Content-Type: text/plain`.

### P2-T9 · Localised entry metadata (SEO-15, partial)

- `SeoService::forEntry()` should build title, description and image from the **presented** (locale-merged) entry (`ContentManagerFrontendPresenter::presentEntry()` output), not the raw row. Then a Sindhi translation of a History entry gets Sindhi metadata.
- Full per-language SEO fields come in Phase 5/6; this task only stops mixing languages.

---

## Acceptance criteria

- [ ] Every URL emitted anywhere (sitemap, canonical, internal links built by PHP) comes from `PublicUrlResolver`. A test proves each returns 200 and is self-canonical.
- [ ] Sitemap index plus children validate; drafts, future, trashed and noindex entries excluded; `lastmod` reflects real edits; images included.
- [ ] ID URLs, `?page=1` and legacy filter URLs 301 to canonical. Paginated pages self-canonical. Search and date filters `noindex, follow`.
- [ ] JSON-LD passes the Rich Results Test (Article, Breadcrumb) and the schema.org validator with 0 errors. No News types (unless D-5b). No meta keywords.
- [ ] A slug change on a published entry creates a 301 automatically. Admin can add, edit and remove redirects and 410s.
- [ ] Topic hubs live, linked from listings and entries, in `topics.xml` when indexable.
- [ ] Published media URLs stable and cacheable; protected media still protected.
- [ ] One robots.txt source, environment-aware.
- [ ] `php artisan test` green; `route:cache` works with the new routes (`php artisan route:cache && php artisan route:list | grep sitemaps`).

## Regression checklist

Admin content editing (slug field, publish/unpublish), page-builder pages, media library (protected and public), preview links, the blogs listing filters, comments, chat, language switcher.

## Rollback

Migrations are reversible (`redirects`; any `categories.description` column). New routes are additive. Keep the old sitemap controller method behind a config flag `seo.sitemap_v2` for one release.

## Measuring impact

GSC: sitemap "Discovered" ≈ "Indexed" over 4–8 weeks; "Alternate page with proper canonical" stable; "Duplicate…" reasons shrinking. Rich result enhancements (Breadcrumbs) appearing. Redirect hit log shows legacy URLs being followed.

## Implementation notes

_Record taxonomy decision, route-cache findings, and deviations here._
