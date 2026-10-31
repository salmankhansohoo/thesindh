# Database and Architecture Plan

**Status:** Proposal for approval. Nothing is implemented.
**Related issues:** D-01…D-06, L-01, L-03, L-04, S-04, B-01, M-08, M-09, M-14, M-19, M-20, SEO-02 ([register](ISSUES_AND_ROOT_CAUSES.md))

---

## 1. Current architecture (summary)

```
content_types (fields JSON)  ─┐
content_type_fields (rows)   ─┤  duplicated field schema
                              ▼
ContentType model hooks ──DDL──▶ content_{api_id} tables (one column per field + system columns)
                                     ▲  read/write via DB::table (no Eloquent, no audit)
ContentManagerController ────────────┘
translatable_contents (EAV)      key: translatable_type = table_name
content_categories / content_tags key: 'App\Models\ContentManager' + content_type api_id
page_builder_data                key: 'content-manager' | api_id
comments                         key: content_type_id + entry_id
```

**Strengths:**
- Real columns allow straightforward SQL filtering.
- Admins can define new content types without a developer.

**Weaknesses (the root causes of the Critical and High data issues):**
1. **Schema changes at runtime, from model hooks** (D-01, D-02, D-04). Every field edit is a production DDL operation, with data loss on rename and implicit commits that defeat transactions.
2. **Two divergent DDL implementations** (D-06), so schemas drift between environments.
3. **No Eloquent for entries**, so there are no model events, auditing, casts, scopes or policies. Visibility filters get re-implemented (S-04) and there are no revisions (L-03).
4. **Four ways of referring to an entry**, so cleanup, renaming and duplication can't be done reliably (M-09).
5. **Migrations that depend on data** (they iterate `ContentType::all()`), so `migrate:fresh` and an upgraded production database produce different schemas.
6. **No translation-aware URLs or slugs** (SEO-02).

**Timing:** the local database has 0 entries and the live site shows 0 published articles. **Changing the storage model now costs almost nothing in data migration.** The cost rises with every article published.

---

## 2. Decision F1: content storage model

| Option | Description | Pros | Cons | Effort |
|---|---|---|---|---|
| **A. Shared `entries` model (recommended)** | One `entries` table for all types. Type-specific fields go in a validated JSON `data` column. Generated columns are added for indexed or filterable fields. Dedicated relational tables hold structured research entities. | No runtime DDL; Eloquent everywhere (policies, scopes, auditing, revisions); one reference key; uniform workflow and translations; easy duplication or renaming of types | JSON filtering needs generated columns for performance; field type changes need data transforms (as a background job, not DDL) | L (≈15–20 days incl. admin and frontend adaptation) |
| B. Harden the per-type tables | Keep `content_*` tables, but move DDL into an explicit "Schema change" service with a preview, rename support, backup and an audit, run as queued jobs. Add an Eloquent model per table via a dynamic `Entry::forType()`. | Smaller change; real columns | Still DDL on production for every field edit; reference schemes still need unifying; revisions and translations still bespoke per table | M–L (≈10–14 days) |
| C. Headless CMS replacement (Sanity/Strapi/etc.) | Move content management out of Laravel | A mature editor and workflow | A rewrite of admin and frontend; new hosting cost; loss of custom features; out of scope for "modernise the existing CMS" | XL |

**Recommendation: A.** At this site's scale (thousands to tens of thousands of entries), MySQL 8 JSON with generated columns performs well. Option A removes whole classes of defects instead of patching them one by one.

---

## 3. Target data model (Option A)

### 3.1 Core content

```
content_types
  id, api_id (unique), name, singular_name, plural_name, kind ('collection'|'single'),
  description, icon, is_system, is_translatable, is_frontend_enabled, is_api_enabled,
  frontend_slug, url_pattern, supports_categories, supports_tags, workflow_profile,
  settings JSON, order, timestamps, deleted_at

content_type_fields                      -- single source of truth (drop content_types.fields JSON)
  id (stable), content_type_id FK, key (immutable once entries exist; renames tracked),
  label, type, is_required, is_translatable, is_indexed, is_unique, options JSON,
  validation JSON, group, order, timestamps
  UNIQUE(content_type_id, key)

entries
  id, uuid, content_type_id FK,
  status ENUM('draft','submitted','in_review','changes_requested','approved','scheduled','published','archived'),
  author_id FK users, assignee_id FK users NULL,
  first_published_at, published_at (effective/scheduled), last_published_at,
  locked_by FK users NULL, locked_at,
  data JSON,                      -- base-language field values, validated against field schema
  seo JSON,                       -- base-language SEO overrides
  is_featured BOOL, comments_enabled BOOL NULL, view_count INT,
  current_revision_id FK entry_revisions NULL,
  created_by, updated_by, published_by, timestamps, deleted_at
  INDEX(content_type_id, status, deleted_at, published_at)
  INDEX(author_id), INDEX(assignee_id)
  -- generated columns per indexed field, e.g.
  --   g_date_start DATE AS (CAST(data->>'$.date_start' AS DATE)) STORED, INDEX
  -- created by migrations reviewed by a developer when a field is marked is_indexed

entry_localizations                      -- replaces translatable_contents for entries
  id, entry_id FK cascade, locale (sd|en|ur), slug, title,
  data JSON (translated field values), seo JSON,
  status ENUM(draft, in_review, approved, published), translated_by, reviewed_by,
  is_machine_translated BOOL, published_at, timestamps
  UNIQUE(entry_id, locale), UNIQUE(content_type_id?, locale, slug) via entries join or denormalised content_type_id
```

**Base language:**
- The base language is a site setting (currently Sindhi).
- **Option:** store *all* locales, including the base, in `entry_localizations`, and keep only language-neutral data in `entries.data`. Recommended for symmetry: every locale has its own slug, title and status.

### 3.2 Taxonomy

```
taxonomies (id, content_type_id NULL=global, kind 'category'|'tag', name...)  -- or keep categories/tags tables
terms (id, taxonomy_id FK, parent_id FK NULL, slug, name JSON per-locale, description JSON, order)
  UNIQUE(taxonomy_id, slug)
entry_terms (entry_id FK cascade, term_id FK cascade, PRIMARY(entry_id, term_id))
```

Terms are scoped per taxonomy, so different collections can each have "mughal-era". Real FKs remove the orphaned rows (M-08).

### 3.3 Media

```
media (+ existing) add: alt JSON per-locale, caption JSON, credit, license, source_url, checksum (dup detection),
                        width, height, variants JSON (webp/avif sizes)
media_usages (media_id FK, usable_type, usable_id, field_key)   -- maintained on entry save
```

`media_usages` enables "used in" lists and safe deletion. Public media URLs become stable and cacheable (B-01, M-16).

### 3.4 Revisions and audit

```
entry_revisions
  id, entry_id FK cascade, locale NULL (null = base), number, status_at_save,
  data JSON, seo JSON, title, author_id, note, is_autosave BOOL, created_at
  INDEX(entry_id, created_at)
```

- **Every save** writes a revision. Autosaves are marked and pruned to the last N.
- **Restore** creates a new revision rather than mutating history.
- **Comparison** is a field-level diff of JSON, plus a text diff for rich text.
- **Auditing:** Laravel Auditing applies to `entries` (metadata only; content is in revisions), plus access changes.

### 3.5 Workflow and editorial

```
entry_transitions (id, entry_id, locale NULL, from_status, to_status, actor_id, comment, created_at)
entry_comments    (id, entry_id, revision_id NULL, author_id, body, anchor JSON NULL, resolved_at)  -- editorial, not public
entry_assignments (entry_id, user_id, role 'author'|'reviewer'|'translator', assigned_by, due_at)
```

- Content locking: `entries.locked_by` / `locked_at`, with a heartbeat from the editor and a stale timeout.
- Conflict prevention: optimistic locking on `updated_at` / revision number.

### 3.6 Research knowledge (Phase 6, designed now so the model fits)

```
places   (entry_id FK unique, lat, lng, geom POINT SRID 4326 (spatial index), district_id FK NULL, place_type, elevation)
people   (entry_id FK unique, birth_date_start, birth_date_end, death_date_start, death_date_end, date_precision, roles JSON)
events   (entry_id FK unique, date_start, date_end, date_precision ('day'|'month'|'year'|'decade'|'century'|'era'), era_id FK NULL, place_id FK NULL)
eras     (id, name JSON, start_year, end_year)          -- supports BCE (negative years)
relations(id, from_entry_id, to_entry_id, relation_type ('born_in','happened_at','ruled','related'), note)
sources  (id, type ('book','article','manuscript','web','interview'), citation JSON (CSL-JSON), url, archived_url, isbn, doi)
entry_sources (entry_id, source_id, locator (page), note, order)   -- feeds footnotes + bibliography
collections (id, title JSON, description JSON, curator_id) + collection_entries (collection_id, entry_id, order)
```

- **Shared vs dedicated:** most types (Article, History, Culture, Literature, Tradition, Festival) use the shared `entries` model only.
- **Dedicated tables:** Cities/Districts, Historical Places, People and Events add an extension table for typed, indexable structure: geography, dates, relationships.
- **Why not one table per type:** it avoids duplication while keeping the structure where queries need it (maps, timelines, "people born in Thatta").

### 3.7 Settings consolidation (M-20)

- **Proposed:** `settings (group, key, value JSON, is_secret, updated_by)`, with `UNIQUE(group, key)`, behind a cached `Settings` repository (one query, then cache).
- **Replaces:** `settings`, `global_settings`, `cms_settings` and `media_settings`.
- **Secrets:** stored encrypted and never serialised to the frontend.

---

## 4. Application architecture changes

| Area | Current | Target |
|---|---|---|
| Entry access | `DB::table($contentType->table_name)` in controllers | `Entry` Eloquent model, scopes (`publiclyVisible()`, `visibleTo($user)`, `ofType()`), Policies |
| Business logic | 2,836-line controller | Thin controllers + services: `EntryService` (create/update/duplicate/delete), `PublishingService` (workflow, dates, scheduling), `RevisionService`, `LocalizationService`, `MediaUsageService`, `SchemaService` (field changes as data transforms) |
| Validation | Inline, ad hoc | FormRequests generated from the field schema (`EntryRequest::rulesFor($type)`) |
| Public rendering | Two stacks (`Public/*` curated + `Frontend/*` dynamic), presenter with N+1 | One `PublicEntryQuery` + `EntryPresenter` (batched); curated section pages become configured listings of types |
| Routing | Routes registered per boot, not cacheable | `/{locale?}/{typeSlug}/{entrySlug}` resolver route, cacheable |
| SEO | Client `<Head>` only | Server-rendered tags in Blade from `SeoService`; client `<Head>` for SPA navigation |
| Settings | 4 stores, uncached | One cached repository |
| Scheduler | None | `entries:publish-scheduled`, `model:prune`, sitemap warm-up, `queue:prune-failed`, media variants backfill |
| Search | `LIKE` | MySQL FULLTEXT `WITH PARSER ngram` on `entry_localizations(title, search_text)` (generated plain text), or Laravel Scout + Meilisearch if hosting allows |
| Dead code | ContentTypeService, ContentManager model, `dynamic_contents`, page builder ×3, templates, Examples, Dev pages | Retired (after approval) |

**No new frameworks or microservices.** This stays Laravel plus Inertia/React. New packages to consider:
- **Tiptap:** the editor (UI_UX_MODERNIZATION_PLAN).
- **spatie/laravel-backup:** only if Backup is retained.
- **Laravel Scout:** only if Meilisearch is available.

---

## 5. Multilingual architecture (SEO-02)

**Decision required:** the URL scheme. **Recommended:** Sindhi (the current default) at the root, with other languages prefixed.

```
/                          Sindhi home
/tareekh/{slug-sd}         Sindhi entry (type slug localised optional)
/en/history/{slug-en}      English
/ur/tareekh/{slug-ur}      Urdu
```

**Alternative:** all locales prefixed (`/sd/…`, `/en/…`). This is more symmetrical, but all current URLs change.

**Rules:**
- **Locale comes from the URL only.** The session or cookie only remembers a preference, for redirecting `/` on a first visit. That redirect is optional; the default is no redirect (better for SEO).
- **hreflang:** emit `sd`, `en`, `ur` and `x-default`, pointing to each **published** localisation's own URL.
- **Fallback is explicit, per type:**
  - `hide` (404 if not translated), or
  - `show base with notice` (`lang` attribute on the block).
  - No silent cross-language mixing.
- **Independent review:** each localisation has its own status, reviewer and publish date.
- **Unicode and storage:** `utf8mb4` / `utf8mb4_unicode_ci` throughout, which is already the Laravel default.
  - Slugs: Unicode slugs are allowed for sd/ur, with transliterated alternatives optional (owner decision; Unicode URLs are valid and readable).
  - Normalise to NFC on save.
  - Search uses an ngram parser for Arabic script.
- **RTL:** `dir` comes from the locale; the editor sets `dir` per localisation tab.

---

## 6. Migration strategy (Option A)

**Step 0: pre-flight (read-only).** On production:
- inventory entries per type
- list content types with missing tables (D-05)
- check audits for secrets (S-09)
- list media rows

Take a full database and storage backup and verify that it restores on staging.

| Step | Action | Reversible? |
|---|---|---|
| 1 | Create new tables (`entries`, `entry_localizations`, `entry_revisions`, `terms`, `entry_terms`, `media_usages`, workflow tables) alongside the old ones | Yes (drop new tables) |
| 2 | Idempotent copy command `cms:migrate-entries --dry-run` → report; then real run: each `content_*` row → `entries` + base localisation; `translatable_contents` → localisations; pivots → `entry_terms`; comments re-pointed; initial revision #1 per entry | Yes (new tables truncated; old untouched) |
| 3 | Verification report: counts per type/status/locale match; random sample field-by-field diff; all public URLs from old sitemap resolve (301 map generated) | — |
| 4 | Switch reads/writes behind a feature flag (`cms.storage = entries`); old controllers remain for rollback during a soak period | Yes (flip flag) |
| 5 | After sign-off and a soak of ≥2 weeks: archive old `content_*` tables (rename `legacy_content_*`), drop the old code paths. Final drop after a further retention period (owner decision) | Rename is reversible; drop is not |

**How migrations run (added 31 Oct):** the new **Database Updates** page and `php artisan app:update` run `migrate --force` from the browser or a deploy script.
- **Schema migrations** for Phases 0–3 (steps 1 and 5 above) can use that path.
- **Data migration and verification** (steps 2 and 3) must run as dedicated CLI or queued commands, with progress, dry-run and a report. They must never run inside the web button's single HTTP request: there is a risk of timeouts on shared hosting.
- **Before any update,** the Database Updates page should require (or take) a fresh backup (N-02).

**Recent schema work fits the plan:** the 31 Oct language-font migration (font foreign keys with `nullOnDelete`, reversible) follows the conventions recommended here: real foreign keys and reversible data moves.

**URL preservation:** generate a 301 map from old URLs (`/history/{slug}`, `/{collection}/{id}`, `?lang=` variants) to the new canonical URLs.

**Data preservation guarantees:**
- Nothing is deleted until the owner signs off.
- Every step has a dry-run mode.
- Every step is logged.
- Backups are taken before steps 2 and 5.

---

## 7. Phase 0 interim fixes (before the redesign)

These protect data **now**, regardless of the F1 decision:

1. A single `ContentType::SYSTEM_COLUMNS` including `is_featured`, `view_count` and `comments_override`. No column is dropped unless it is an explicitly removed field (D-01).
2. Block `api_id` changes once entries exist (D-02).
3. Block deletion of `is_system` types; soft delete only for others (D-03).
4. Reserved field names, and atomic create of type plus table (D-05).
5. Repair migration adding missing system columns to existing `content_*` tables (D-06). Delete `ContentTypeService`.
6. `PublicEntryQuery` shared visibility scope (S-04).
7. `PublishingService` for date semantics (L-01).
8. `user_roles` de-duplication plus a generated unique key (S-06).
9. Fix `content_categories`/`content_tags` FKs to `categories`/`tags` (M-08), after an orphan check.

---

## 8. Index and integrity checklist

| Table | Add |
|---|---|
| `entries` | `(content_type_id, status, deleted_at, published_at)`, `(author_id)`, `(assignee_id)`, generated-column indexes for filterable fields |
| `entry_localizations` | `UNIQUE(entry_id, locale)`, `UNIQUE(content_type_id, locale, slug)`, FULLTEXT ngram `(title, search_text)` |
| `entry_terms` | PK `(entry_id, term_id)`, FKs cascade |
| `terms` | `UNIQUE(taxonomy_id, slug)`, FK parent |
| `media` | `(folder_id)` FK, `(checksum)` |
| `media_usages` | `(media_id)`, `(usable_type, usable_id)` |
| `user_roles` | Generated `team_key` + `UNIQUE(user_id, role_id, team_key)` |
| `comments` | FK `entry_id` → `entries` (possible once entries are unified) |
| `login_history`, `audits` | Prunable models + date index |

---

## 9. Backward compatibility and risks

| Risk | Mitigation |
|---|---|
| Public URLs change (locale prefix, unified routes) | 301 map; keep old routes as redirects for at least 12 months; update the sitemap; Search Console change-of-address is not needed (same domain) |
| JSON field query performance | Generated columns for `is_indexed` fields; EXPLAIN-reviewed queries; load test with 50k synthetic entries |
| Field type change on populated data | `SchemaService` runs as a queued job with a dry-run preview of conversion failures; never destructive without confirmation |
| Admin and frontend rewrite scope | Phase 3 delivers the backend first behind a flag with an adapter for existing pages; the editor (Phase 4) follows |
| Hosting limits (no long-running worker) | Cron-driven `schedule:run` plus `queue:work --stop-when-empty`; jobs kept short |
| Team unfamiliarity with the new model | Architecture notes in `docs/`, seeders for every type, feature tests as living documentation |

**Approvals required:**
- the F1 option (A/B)
- the URL scheme
- the per-type fallback policy
- the Unicode vs transliterated slugs policy
- the retention period for legacy tables
- which research entity types to include in Phase 6
