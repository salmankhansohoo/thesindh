# Phase 5 — Multilingual SEO (Sindhi · English · Urdu)

| | |
|---|---|
| **Status** | Not started — **blocked by D-3** |
| **Goal** | Every language version of every page has its own crawlable URL, its own metadata, and a valid reciprocal hreflang set, so Google can rank Sindhi pages for Sindhi queries, English for English, and Urdu for Urdu. |
| **Issues** | SEO-05, 15, 18 (slug policy, D-4) |
| **Depends on** | Phase 2 (`PublicUrlResolver`, sitemaps, redirects). Decisions **D-3, D-4, D-7**. |
| **Estimate** | 5–8 engineering days (highest regression risk of all phases) |
| **Branch** | `seo/phase-5-multilingual` |

## Current behaviour (audit)

- `LanguageMiddleware` picks the language from `?lang=` (then **302 redirects** to strip it), else the session (`frontend_locale`), else the frontend default (Sindhi). The same URL serves different languages depending on the session.
- Googlebot keeps no cookies, so it always sees Sindhi. English and Urdu are invisible to search.
- `PublicLayout` emitted `hreflang="en_US"` / `"sd_PK"` (invalid codes) pointing at `?lang=` URLs that redirect. Phase 1 removed these tags (P1-T8).
- Content translations are stored per field in `translatable_contents` and merged by `ContentManagerFrontendPresenter`. UI strings live in `resources/lang/{code}/frontend.php`.
- Urdu exists in the codebase but isn't active on the frontend.

## Target design (assuming D-3 option (a): default language unprefixed)

| Language | URL pattern | Example |
|---|---|---|
| Default (Sindhi, per D-3) | no prefix | `/history/mohenjo-daro` |
| English | `/en/…` | `/en/history/mohenjo-daro` |
| Urdu (when activated) | `/ur/…` | `/ur/history/mohenjo-daro` |

If D-3 chooses English as the default, swap the roles (`/sd/…` prefix). The design is the same.

**Rules**
1. The **URL alone** determines the language. The session or cookie only remembers a preference for the switcher and the `/` suggestion banner, and never changes content at a given URL.
2. **No automatic redirects by `Accept-Language` or IP** for crawlers. At most, a dismissible "View in English?" banner for users.
3. A language URL exists only if that page is **translated** in that language (the main fields have values). Otherwise the switcher links to the section page in that language, and the untranslated URL returns 404, or a 301 to the default-language version (decide per D-3).
4. Each language version is **self-canonical**. Never canonicalise translations to the default language.
5. hreflang uses BCP-47 language codes from `languages.code` (`sd`, `en`, `ur`; optionally regional `sd-PK`, `ur-PK`), reciprocal on every version, plus `x-default` → the default-language URL (or a language chooser).

---

## Tasks

### P5-T1 · Locale-aware routing

- A route group per non-default language with prefix `{locale}` constrained to the active frontend language codes (`->where('locale', 'en|ur')`), registering the same public routes (`routes/public.php` included twice: once unprefixed, once prefixed). Route names get a locale suffix or carry a `locale` parameter. Prefer `URL::defaults(['locale' => …])` so `route()` calls stay unchanged.
- `DynamicRouteService` registers its dynamic routes for each prefix too.
- **New middleware `SetLocaleFromUrl`** (replaces the content-selection part of `LanguageMiddleware` for public routes): reads the prefix, calls `TranslationService::switchLanguage()`, and shares the locale. `LanguageMiddleware` stays for admin.
- **Legacy `?lang=xx` URLs:** 301 to the equivalent prefixed URL (Phase 2 redirect middleware or `SetLocaleFromUrl`).
- Ziggy / the frontend: a `localizedRoute(name, params)` helper, or rely on `URL::defaults` and pass `locale` through Ziggy defaults. Update `Header`, `Footer`, `LanguageSwitcher` and every public `<Link href={route(...)}>`.
- `route:cache` compatible. `DynamicRouteService` registers routes at runtime in a `booted` callback (outside the route cache) using closures. Confirm how they behave when routes are cached, and prefer controller actions for the new localised routes.

### P5-T2 · Language switcher = links to equivalent URLs

- `PublicUrlResolver::alternates($page)` returns `[code => url]` only for languages where a translation exists.
- `LanguageSwitcher` renders `<a href="{alternate}" hreflang="{code}" lang="{code}">`, instead of calling an endpoint that sets the session and redirects. Store the preference in a cookie only as a hint.

### P5-T3 · hreflang tags and sitemaps

- The head builder (Phase 1) emits, per page: `<link rel="alternate" hreflang="sd" href=…>`, `…"en"…`, `…"ur"…`, plus `hreflang="x-default"`. Keys `hreflang-{code}`.
- The sitemap (Phase 2) emits `<xhtml:link rel="alternate" hreflang="…" href="…"/>` for each `<url>`. Separate child sitemaps per language (`/sitemaps/en/history.xml`) or combined, with alternates, to keep files small.
- `<html lang dir>` comes from the URL language (already in Blade via `TranslationService`; make sure it's set from the URL, not the session).
- `og:locale` + `og:locale:alternate` per available translation.

### P5-T4 · Per-language slugs and SEO fields (D-4, D-7)

- **Slug per language:** store as translatable field `slug` in `translatable_contents` (no schema change) or dedicated columns. Uniqueness is per content type per language. Routing resolves `{identifier}` by (language, slug), then falls back to the default-language slug with a 301 to the localised slug.
- If D-4 = (a) "English slug shared by all languages", this reduces to: the same slug under each prefix. Simpler and recommended initially.
- **SEO fields per language:** `meta_title`, `meta_description` (and the OG image override) per language, via `translatable_contents` field names `seo.meta_title` etc. `SeoService::forEntry()` (fixed in P2-T9 to use presented data) picks the current language's values, falling back to the summary and title in that language. **Never fall back to another language's metadata.**
- Slug changes per language create redirects (Phase 2 `redirects` table, `source=slug_change`).

### P5-T5 · UI strings and section content per language

- Complete `resources/lang/ur/frontend.php` before activating Urdu. Check parity with a script that diffs keys between `en`, `sd` and `ur` and fails CI on missing keys for active languages.
- Section landing intros (`/history` etc.) must exist in every active language (Phase 4 content).
- RTL: Sindhi and Urdu are RTL. Make sure the fallback body and SSR output have the correct `dir`.

### P5-T6 · Caching and analytics alignment

- With the language in the URL, enable the CDN caching from P3-T3 step 2 (sessionless public responses).
- GA4: add a `content_language` dimension. GSC: optionally add URL-prefix properties for `/en/` and `/ur/` for per-language reporting.

### P5-T7 · Migration and rollout

1. Ship routing with English (`/en/`) only for a subset of translated sections; monitor 2 weeks.
2. Add Urdu when the content and translations are ready.
3. Submit the updated sitemaps; GSC URL Inspection for sample URLs per language.

---

## Tests

- `LocaleRoutingTest`: `/history` → `lang="sd"`, `/en/history` → `lang="en"`, `/ur/history` → 404 while Urdu is inactive. A session language doesn't change the content of a prefixed URL. `?lang=en` → 301 to `/en/…`.
- `HreflangTest`: reciprocal set; only translated languages listed; `x-default` present; codes valid BCP-47; each alternate returns 200 and is self-canonical.
- Translation key parity test for active languages.
- Regression: admin language (`admin_locale` session) unaffected; comments, chat and preview work under `/en/`.

## Acceptance criteria

- [ ] Each language version has its own 200 URL, `lang`/`dir`, self-canonical, and its own title and description.
- [ ] hreflang is valid and reciprocal (no errors in a crawler such as Screaming Frog, or in GSC).
- [ ] The language switcher links to equivalent URLs; `?lang=` is 301'd.
- [ ] Sitemaps contain language alternates.
- [ ] No content at any URL depends on cookies or the session.

## Risks

- Large surface: every `route()` call, the dynamic routes, the page builder, comments and chat endpoints, preview links. Mitigate with a route inventory and tests before switching.
- Duplicate content if untranslated pages are exposed under language prefixes (rule 3 prevents this).
- `DynamicRouteService` registers closure routes at runtime, outside the route cache. Doubling them per locale multiplies boot-time work (`safelyMatchRoute` runs per type). Refactor to controller actions with a single locale-aware registration as part of P5-T1.

## Rollback

Feature flag `seo.locale_urls`. When off, prefixed routes aren't registered and `LanguageMiddleware` behaves as before. Redirects from `?lang=` are only active with the flag on.

## Measuring impact

GSC Performance filtered by page prefix (`/en/`, `/ur/`) and by query language; impressions from non-Sindhi-speaking countries for `/en/`. GA4 sessions by `content_language`.

## Implementation notes

_Record D-3/D-4 outcomes and route inventory here._
