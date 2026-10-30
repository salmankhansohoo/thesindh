# Phase 6 — CMS SEO Tooling for Editors

| | |
|---|---|
| **Status** | Not started |
| **Goal** | Editors can control and check SEO for every entry, in every language, without developer help, and the CMS stops bad SEO from being published. |
| **Issues** | SEO-21, 18 (redirect UI), 24 (repurpose keywords) |
| **Depends on** | Phase 2 (`redirects` table, schema nodes, `in_sitemap`/`robots` handling). Phase 5 for per-language fields; otherwise ship language-agnostic first and extend later. Coordinate with the **CMS modernisation** session; the editor screen (`resources/js/pages/Admin/ContentManager/Edit.tsx`) may be redesigned there. |
| **Estimate** | 4–6 engineering days |
| **Branch** | `seo/phase-6-cms-seo` |

## What exists today

- `Edit.tsx` has a SERP-style preview card with editable meta title, description and keywords, plus a copyable public URL (around lines 1600–1660 at audit time).
- `ContentManagerController::collectionStore/Update` saves `seo_settings` JSON `{meta_title, meta_description, meta_keywords}`. Meta title defaults to the entry title and description to `description`.
- No noindex, canonical override, OG image, schema type, sitemap toggle, per-language fields, length guidance, validation, or redirect UI.

## Pre-checks

- [ ] Re-read `Edit.tsx` and `ContentManagerController` after the CMS modernisation lands; locate the SEO panel and save path.
- [ ] Confirm the permissions system (`CmsRole`, `Permission`, `permission:` middleware) for adding `manage-seo`.

---

## Tasks

### P6-T1 · `seo_settings` schema (no migration; JSON column already exists)

```json
{
  "meta_title": "string|null",
  "meta_description": "string|null",
  "og_image": "media id|url|null",
  "robots": { "index": true, "follow": true },
  "canonical": "absolute URL|null",
  "in_sitemap": true,
  "schema_type": "Article|BlogPosting|Place|Person|Event|null",
  "entities": [{ "name": "Mohenjo-daro", "same_as": "https://en.wikipedia.org/wiki/Mohenjo-daro" }],
  "focus_topics": ["indus valley civilization"]
}
```
- `meta_keywords` → migrated to `focus_topics` (internal only, never output as a meta tag).
- Per-language values (Phase 5): stored as translatable fields `seo.meta_title`, `seo.meta_description` in `translatable_contents`.
- A `SeoSettings` value object / cast with validation, used by the controller, `SeoService`, the sitemap and the schema builders.

### P6-T2 · SEO panel in the entry editor

- **Language tabs** (from active frontend languages), each with: meta title (counter, plus a pixel-width estimate with a warning above ~580 px), meta description (counter, 120–160 recommended), and a live **SERP preview** (RTL for sd/ur, real resolved URL from `PublicUrlResolver`, breadcrumb-style URL display).
- **Social preview:** an OG image picker (media library), with a Facebook/X card preview. Defaults to the featured image, then the site default.
- **Advanced** (collapsed): index/noindex, follow/nofollow, canonical override (validated absolute URL, warn if cross-domain), include in sitemap, schema type, entities (name + Wikipedia/Wikidata URL), focus topics.
- **Slug field** with live validation and a warning when changing the slug of a published entry ("A 301 redirect from the old URL will be created").
- Reuse existing UI components (`Input`, `Textarea`, `Tabs`, `Switch`, the media picker from the media library); no new UI kit.
- i18n: all labels via the admin translation files (`resources/lang/*/admin.php`), RTL-safe, dark mode.
- Loading and saving states with the existing toast system (`sonner`), consistent with the rest of the editor.

### P6-T3 · SEO checks (warnings, optional blocking)

Show a checklist in the panel and a summary badge in content lists:

| Check | Level |
|---|---|
| Missing meta description (current language) | Warning |
| Title > 60 chars or < 20 chars | Warning |
| Duplicate meta title within the content type | Warning |
| No featured image, or no alt text on images | Warning |
| Body < 300 words (articles) | Warning |
| No internal links in the body | Warning |
| No references (History/Culture/Geography) | Warning |
| Slug not matching `^[a-z0-9-]+$` (D-4a) | Error (blocks publish) |
| Canonical points to a 404 / other domain | Error |
| Translation exists but its SEO fields are empty | Warning |

Configuration: whether warnings block publishing is a setting (default: no). Implemented as a PHP `SeoChecker` service (reused by an artisan command `seo:audit` that lists problem entries), with the results passed to the editor.

### P6-T4 · Redirect manager UI

- Admin page under **Settings → SEO → Redirects**: list (search, filter by source/status), create/edit (from path, to path or URL, 301/302/410), delete, hit counts, last hit, bulk CSV import/export.
- Validation: no loops, no chains (offer to collapse), `from_path` normalised.
- **404 log:** record 404 paths (path, count, last seen, referrer) in a small table or cache, shown on the same page with a "create redirect" action. Exclude bots' junk paths (`wp-admin`, `.php` probes) via a filter list.

### P6-T5 · Global SEO settings page

Under **Settings → SEO** (consolidating fields currently scattered in General settings):
- Site name, default title pattern (`{title} | {site}`), default meta description per language, default share image, logo.
- Organisation details for schema (D-5): legal name, founding year, `sameAs` profiles (same as the social links).
- Verification codes (Google, Bing) as meta tags, an alternative to DNS.
- GA4 ID / GTM ID (validated), Pixel ID.
- robots.txt extra rules (append-only textarea, validated), with a production-only notice.
- Sitemap: content types included, a "rebuild now" button (busts the cache).

### P6-T6 · Permissions

- New permission `manage-seo` (seeded, assignable to roles): access to the redirects, SEO settings and advanced fields (noindex, canonical).
- Editors without it can still edit meta title, description and OG image on entries they can edit.
- Audit log entries (the app uses `owen-it/laravel-auditing`) for changes to redirects and SEO settings.

### P6-T7 · Editorial SEO guide (in-app)

- A short page in the existing admin **Documentation** section (`resources/js/pages/Documentation`): how to write titles and descriptions in each language, slugs, alt text, internal linking, references, and what each warning means. Link to it from the SEO panel ("?" icon).

---

## Tests

- `SeoSettingsValidationTest` (cast and validation, canonical rules, slug pattern).
- `SeoCheckerTest` (each rule).
- `RedirectAdminTest` (CRUD, permission enforcement, loop prevention, CSV import).
- Feature: noindex set in the editor → the page outputs `noindex` and is removed from the sitemap; OG override reflected in the head; canonical override reflected.
- Front-end: the existing component test approach (if any) or a manual QA script covering RTL, dark mode and each language tab.

## Acceptance criteria

- [ ] Editors can set per-language title and description with live SERP and social previews.
- [ ] noindex, canonical, OG image, sitemap inclusion and schema type controllable per entry, and respected by head, sitemap and schema.
- [ ] Slug changes create redirects automatically; admins can manage redirects and see a 404 log.
- [ ] SEO warnings visible in the editor and lists; `php artisan seo:audit` reports site-wide issues.
- [ ] `manage-seo` permission enforced; changes audited.
- [ ] UI follows existing patterns: translations, RTL, dark mode, toasts, loading states.

## Rollback

UI changes are additive. `seo_settings` keys are backward compatible (old keys still read). Redirects UI can be hidden by permission.

## Implementation notes

_Record coordination with the CMS modernisation session here._
