# 01 — Decision Register

Decisions the project owner must make before the related phase can start. Each has options, a recommendation and what it unblocks. Fill in **Decision**, **By** and **Date**, and don't delete rejected options — the reasoning is useful later.

| ID | Topic | Needed by | Status |
|---|---|---|---|
| D-1 | Rendering strategy (server head / fallback body / true SSR) | Phase 1 (a), Phase 3 (b) | Open |
| D-2 | Fix for `/public/*` and trailing-slash redirects | Phase 1 | Open |
| D-3 | Language URL structure and default language | Phase 5 (stop-gap in Phase 1) | Open |
| D-4 | Slug policy for Sindhi and Urdu content | Phase 2 / 5 | Open |
| D-5 | Site identity in structured data; news vs reference | Phase 2 | Open |
| D-6 | What to do with test and placeholder content | Phase 1 | Open |
| D-7 | New database tables and columns | Phases 2, 4, 5, 6 | Open |
| D-8 | New dependencies | Phase 3 | Open |
| D-9 | Anonymous page caching approach | Phase 3 | Open |
| D-10 | Deployment process and authorisation | Before Phase 1 ships | Open |

---

## D-1 · Rendering strategy

**Problem:** crawlers get an empty `<body>` and a generic `<title>` (SEO-01). Hostinger shared hosting can't run the Inertia SSR Node server.

| Option | What it means | Pros | Cons |
|---|---|---|---|
| **(a) Server head + fallback body** | Laravel builds the SEO tags as a `head` page prop. Blade prints them into `<head>`, and Inertia 3.9's `serverHead` option keeps them in sync on client navigation. Content templates also print semantic fallback HTML (H1, intro, body, links) inside the app root, which React replaces on boot. | No new infrastructure; works on current hosting; fixes social cards and non-JS crawlers | Two renderings of the body to keep consistent (Blade fallback and React) |
| (b) True Inertia SSR | Build `bootstrap/ssr`, run `php artisan inertia:start-ssr` under a process manager, set `INERTIA_SSR_URL` | Full HTML identical to the client; no duplicate templates | Needs a Node-capable host (Hostinger VPS/Cloud, or a separate service); ops burden; SSR-unsafe code (`window` usage) must be fixed |
| (c) Bot prerendering service | Serve prerendered HTML to bots only | — | Cloaking risk, cost, fragility — **not recommended** |

**Recommendation:** (a) in Phase 1. Revisit (b) in Phase 3 if hosting is upgraded, at which point the fallback body templates can be removed.
**Decision:** ______ **By:** ______ **Date:** ______

## D-2 · `/public/*` and trailing slashes

**Problem:** `/history/` gives a 301 to `/public/history`, and `/public/` serves the site again (SEO-03).

| Option | Pros | Cons |
|---|---|---|
| **(a) Point the domain docroot at `<project>/public`** (hPanel setting, or symlink `public_html` → `<project>/public`) | Correct Laravel setup; removes the whole class of bugs; `.env` and app files no longer under the web root | Needs a short maintenance window; `storage:link` and asset paths must be re-checked |
| (b) Root `.htaccess` rules: 301 `/public/(.*)` → `/$1`, strip trailing slash, then rewrite into `public/` | No hosting change | Keeps a fragile layout; the project root stays web-accessible behind rules |

**Recommendation:** (a). Fall back to (b) only if Hostinger won't allow it.
**Decision:** ______ **By:** ______ **Date:** ______

## D-3 · Language URLs and default language

**Problem:** the language lives in the session, so Google only sees Sindhi. English and Urdu can't be indexed. hreflang is invalid (SEO-05).

| Option | Example | Pros | Cons |
|---|---|---|---|
| **(a) Default language unprefixed + prefixes for others** | `/history` (Sindhi), `/en/history`, `/ur/history` | Existing URLs stay valid; smallest migration | Default language has no explicit marker |
| (b) Every language prefixed | `/sd/history`, `/en/history`, `/ur/history`; `/` picks a language | Symmetrical, clearest | Every current URL changes (301s needed) |
| (c) Subdomains | `en.thesindh.com` | Separate GSC properties | DNS, SSL, cookies, analytics overhead |

Also decide:
- **Which language is the default at `/`?** It's currently Sindhi. If the main growth target is English searchers worldwide, consider English at `/` with `/sd/` and `/ur/`.
- **Is Urdu launching?** It's inactive today. Don't output hreflang for languages without translated content.
- **Untranslated pages:** don't create language URLs without translations (recommended), or show the fallback with `noindex`.

**Recommendation:** (a) with Sindhi at `/` unless the owner's market priority says otherwise. Language URLs exist only where a translation exists.
**Decision:** ______ default language: ______ **By:** ______ **Date:** ______

## D-4 · Slug policy

**Problem:** `Str::slug()` transliterates Sindhi titles into unreadable ASCII (`sn-gy-tarykh-moyn-go-do`), and changing a slug breaks the old URL (SEO-18).

| Option | Pros | Cons |
|---|---|---|
| **(a) Editor-written English (Latin) slug for every entry, all languages share it** | Readable, shareable, stable; easy cross-language mapping | Sindhi and Urdu users see Latin URLs |
| (b) Per-language native slugs (Unicode) | Matches query language; can help CTR in Sindhi and Urdu SERPs | Percent-encoded when shared; harder to type; more complex routing |
| (c) Keep auto-transliteration | No work | Poor-quality URLs |

**Recommendation:** (a) now, using a required "URL slug" field with an English suggestion. Consider (b) for `/ur` and `/sd` in Phase 5 only if Search Console shows meaningful native-script queries. In every case, slug changes create automatic 301s (Phase 2).
**Decision:** ______ **By:** ______ **Date:** ______

## D-5 · Site identity and news vs reference

**Problem:** the schema calls the site a `NewsMediaOrganization` and posts `NewsArticle`, with an empty news sitemap and a hard-coded founding date of 2020 (SEO-11).

Questions:
1. Is TheSindh.com an **educational and heritage reference** (evergreen articles), a **news publisher** (frequent dated reporting), or both?
2. Real founding year? Official social profiles? A legal/organisation name for the publisher?

| Option | Schema | Sitemaps |
|---|---|---|
| **(a) Reference / heritage** | `Organization` (or `EducationalOrganization`) + `WebSite`; `Article` for History/Culture/Geography; `BlogPosting` for posts | Standard sitemaps; drop `news-sitemap.xml` |
| (b) Reference + a genuine news section | As (a), plus `NewsArticle` only for the news section | Keep the news sitemap for that section only; consider Google Publisher Center |

**Recommendation:** (a) unless there's a real news operation with regular publishing.
**Decision:** ______ founding year: ______ sameAs URLs: ______ **By:** ______ **Date:** ______

## D-6 · Test and placeholder content

**Problem:** lorem-ipsum entries (`/page-one`, `/sample-page`, `/et-impedit-nemo-et`, `*-copy-686d…`) and `/about_us/aboutustitle` are live and in the sitemap (SEO-02).

| Option | Reversible? |
|---|---|
| **(a) Unpublish (status → draft) now; delete after one release cycle** | Yes |
| (b) Delete now | Only from backup |
| (c) Keep published with `noindex` | Yes, but still visible to users |

Also decide what to do with the test "Page" content type (fields `firstname`, `lastname`, `number`): rebuild it as a proper "Pages" type (title, slug, body, SEO), or disable its frontend.

**Recommendation:** (a) after a DB backup; rebuild the Pages type in Phase 4 for About, Privacy, Terms and similar pages.
**Decision:** ______ **By:** ______ **Date:** ______

## D-7 · Database changes

| Change | Phase | Purpose | Approve? |
|---|---|---|---|
| `redirects` table (`from_path`, `to_path`, `status_code`, `hits`, `last_hit_at`, `source` = manual/slug_change/import) | 2 | 301 management, slug history | ☐ |
| `seo_settings` JSON extended (`robots`, `canonical`, `og_image`, `schema_type`, `in_sitemap`) — no new column | 2 / 6 | Editor controls | ☐ |
| Per-language SEO and slug in `translatable_contents` (`field_name` = `slug`, `meta_title`, `meta_description`) — no schema change, or a dedicated `content_seo_translations` table | 5 | Localised metadata and URLs | ☐ |
| `authors` table (or extended `users`: `slug`, `bio`, `avatar`, `credentials`, `same_as`) | 4 | E-E-A-T, Person schema | ☐ |
| `references` / sources field on content types (JSON) | 4 | Citations | ☐ |

**Decision:** ______ **By:** ______ **Date:** ______

## D-8 · New dependencies

| Package | Type | Phase | Why |
|---|---|---|---|
| `rollup-plugin-visualizer` | npm dev | 3 | Prove which modules pull admin libraries into public chunks |
| `web-vitals` | npm runtime (~2 KB) | 7 | Real-user CWV reporting to GA4 |
| Node runtime + process manager on the server | infra | 3 (only if D-1b) | True SSR |

Nothing new is required for Phases 1–2. Sitemaps, schema and redirects are plain Laravel.
**Decision:** ______ **By:** ______ **Date:** ______

## D-9 · Anonymous page caching

**Problem:** every public response is `no-cache, private` and sets session and XSRF cookies, so the Hostinger CDN never caches it (SEO-13).

| Option | Pros | Cons |
|---|---|---|
| **(a) Cookie-less public GET responses + `Cache-Control: public, s-maxage=…` + CDN purge on publish** | Fastest; uses the existing CDN | Needs a sessionless public middleware group; language must come from the URL (Phase 5), not the session |
| (b) Laravel response cache (file/Redis) keyed by URL + language | Works before Phase 5 | Still PHP per request; cache invalidation code |
| (c) No caching | — | TTFB stays ~0.6 s |

**Recommendation:** (b) in Phase 3, moving to (a) after Phase 5 makes language URL-based.
**Decision:** ______ **By:** ______ **Date:** ______

## D-10 · Deployment and authorisation

- Who approves each production deploy? ______
- Is there a staging environment (e.g. `staging.thesindh.com`)? If not, should one be created before Phase 1? ______
- Maintenance windows allowed for the docroot change (D-2)? ______
- Backup procedure before data changes (D-6)? ______
