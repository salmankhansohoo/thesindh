# Issue Register and Root Causes

**Audit date:** 30 October 2026. Read-only audit. See [PROJECT_AUDIT](PROJECT_AUDIT.md) for method and limitations.

> **Line numbers** reflect the code as it was on 30 October 2026, at commit `b0ecc608` plus the working tree at that time. Files were being edited concurrently during and after the audit (for example `routes/web.php` and the public frontend components), so some references may have shifted. Search for the method names given to find the current location.

> **Re-evaluated 31 October 2026** against commit `c8349302`. See [Re-evaluation](#re-evaluation-31-october-2026) for what changed. The current status of every issue is in that section.

## Confidence labels

- **Confirmed (code):** the defect was traced through source code.
- **Confirmed (observed):** seen in the local database or on the live site.
- **Suspected:** plausible from the code or configuration, but needs the verification step listed.

## Categories

| Category | Meaning |
|---|---|
| Security | Vulnerability |
| Authz | Broken authorization |
| Bug | Confirmed defect |
| Data | Data integrity |
| Arch | Architectural weakness |
| UX | Usability |
| Perf | Performance bottleneck |
| SEO | Search visibility |
| Gap | Missing functionality |
| Quality | Maintainability |

## Severity

| Severity | Meaning |
|---|---|
| **Critical** | Exploitable now, causes data loss, or breaks core publishing. |
| **High** | Serious risk or defect with limited preconditions. |
| **Medium** | Real problem with workarounds or limited blast radius. |
| **Low** | Hygiene or minor issue. |

## Complexity

| Complexity | Meaning |
|---|---|
| S | 1 day or less |
| M | 2–5 days |
| L | More than 5 days |

---

## Summary

| ID | Sev | Cat | Module | Title | Confidence |
|---|---|---|---|---|---|
| S-01 | Critical | Authz | Content Manager | Content actions are not authorized beyond `access-content-manager` | Confirmed (code + DB) |
| S-02 | Critical | Authz | Users | Users with `edit-users` can change the Super Admin's email and password | Confirmed (code + DB) |
| S-03 | Critical | Security | Chat | Anyone can read or write a visitor's chat by knowing their email | Confirmed (code) |
| S-04 | Critical | Security | Public site / API | Trashed and future-dated entries are publicly reachable | Confirmed (code) |
| D-01 | Critical | Data | Content types | Saving a type's fields drops `is_featured`, `view_count`, `comments_override` | Confirmed (code) |
| D-02 | Critical | Data | Content types | Renaming a field deletes its column and data | Confirmed (code) |
| D-03 | Critical | Data | Content types | System content types (History/Culture/Geography) can be hard-deleted with their tables | Confirmed (code) |
| B-01 | Critical | Bug | Public site / Media | Article bodies containing images are replaced by a signed URL | Confirmed (code path); browser check pending |
| S-05 | High | Bug/Authz | Users / Teams | Role validation targets the dropped `roles` table; `store()` lacks an escalation guard | Confirmed (code + DB) |
| S-06 | High | Data | RBAC | Duplicate role assignments: the unique key fails when `team_id` is NULL | Confirmed (DB) |
| S-07 | High | Authz/Arch | RBAC | Four inconsistent Super Admin checks and a hard-coded `id === 1` bypass | Confirmed (code) |
| S-08 | High | Security | Media | Upload is checked by extension only, then served with a content-sniffed MIME type (stored XSS path) | Confirmed (code); exploit not attempted |
| S-09 | High | Security | Audit | Audit trail may store password hashes, tokens and secrets | Suspected (config confirmed) |
| S-10 | High | Security | Users / AI settings | 2FA secrets not hidden; whole user models sent to clients; plaintext AI keys returned by GET | Confirmed (code) |
| S-11 | High | Security/Perf | Icons API | Unauthenticated CPU DoS via an uncapped `limit`; no API throttle | Confirmed (code) |
| L-01 | High | Bug | Content Manager | Original publication dates are lost, and the editor's date override is ignored | Confirmed (code) |
| L-02 | High | Gap | Platform | No scheduler: no scheduled publishing, no pruning | Confirmed (code) |
| L-03 | High | Gap/Data | Content Manager | No revisions or audit trail for content entries | Confirmed (code + DB) |
| L-04 | High | Gap | Content Manager | No editorial workflow (draft/published only) | Confirmed (code) |
| D-04 | High | Data/Perf | Content types | Every field save `MODIFY`s every column; type degradation; suspected duplicate unique indexes | Confirmed (code); index growth suspected |
| D-05 | High | Data | Content types | No reserved-name validation; "Posts" type has no table | Confirmed (DB) |
| D-06 | High | Arch | Content types | Two diverging DDL code paths; live tables missing columns | Confirmed (code + DB) |
| U-01 | High | Bug | Admin UI | 28 invalid route names (31 call sites), missing page components, a page crash, broken backup | Confirmed (code) |
| U-02 | High | Bug | Build | Case-sensitive import (`ui/Modal`) will fail on Linux builds | Confirmed (code) |
| U-03 | High | UX | Editor | No autosave or unsaved-changes guard; work can be lost | Confirmed (code) |
| P-01 | High | Perf | Public site | Public pages download the admin editor and chart libraries (~930 KB gz JS) | Confirmed (observed) |
| SEO-01 | High | SEO | Public site | No SSR: crawlers see an empty title and no meta; sitemap lists dummy pages and no articles; soft 404s | Confirmed (observed) |
| SEO-02 | High | SEO/Gap | Multilingual | Language held in the session; invalid hreflang; no per-language URLs or slugs | Confirmed (code + observed) |
| Q-01 | High | Quality | Testing / CI | No tests for content lifecycle; CI does not run (GitLab remote) | Confirmed |
| M-01 … M-30 | Medium/Low | various | various | See [Medium and Low](#medium-and-low-findings) | — |
| N-01, N-02 | Medium/Low | Arch / Security | System updates | New since 30 Oct. See [Medium and Low](#medium-and-low-findings) | Confirmed (code) |

---

## Re-evaluation (31 October 2026)

**Snapshot compared:** `b0ecc608` (30 Oct, audit) → `c8349302` (31 Oct). 105 files changed outside `public/build` and `docs/`. The working tree was clean.

**What changed:**
- **Fonts and languages reworked.**
  - Free-text font columns on `languages` were replaced by font foreign keys (migration `2026_10_31_000000_simplify_language_fonts`, reversible).
  - Font settings were consolidated (the two separate font-settings pages were removed; the old URL redirects).
  - A duplicate-font report and safe deletion were added (`FontDuplicateService`).
  - The font stylesheet is now versioned, preloaded and cached.
- **New admin page: Database Updates** (`SystemUpdateController`, `SystemUpdateService`, `app:update` command, `config/system-update.php`).
- **Root `.htaccess` tracked.** The hosting document root is the project root; requests are routed into `public/`, dotfiles are denied, and directory listing is off.
- **Lucide icons** load in about 40 small buckets instead of one large dynamic chunk.
- **Public homepage and header/footer redesigned**, with WebP images and `MotionConfig reducedMotion="user"`.
- **13 new tests:** `LanguageFontSettingsTest` (6) and `SystemUpdateTest` (7).
- **A separate SEO plan was added** in `mdfiles/seo-plan/`, with its own issue IDs SEO-01…SEO-27. Those IDs overlap ours; see the ID mapping note below.

**The core files behind every Critical and High backend finding are unchanged:**
- `ContentManagerController`, `ContentType`, `ContentTypeController`
- `FrontendController`, `ContentApiController`, `ChatController`
- `MediaController`, `UserController`, `CmsRoleController`, `TeamController`
- `User`, `Media`, `ContentManagerFrontendPresenter`
- `config/audit.php`, `IconController`, `IconRenderService`
- `bootstrap/app.php`, `AuthorizationServiceProvider`
- `SitemapController`, `DynamicRouteService`, `routes/api.php`, `routes/console.php`

### Status per issue

Status values: **Open** (unchanged), **Partly addressed**, **Worse**, **Corrected** (figure or evidence updated), **New**.

| ID | Status | Re-check evidence (31 Oct) |
|---|---|---|
| S-01 | **Fixed (0.5)** | `ContentEntryPolicy` enforced on every content action; non-publishers can't publish, unpublish or touch others' entries; permanent delete is admin-only |
| N-01 | **Fixed (0.5)** | Seeder defaults match the policy; a seeder-matrix test guards the Database Updates role reset |
| S-02 | **Fixed (0.6)** | `UserPolicy` by rank on every user action; the last Super Admin is protected |
| S-03 | **Fixed (0.7)** | Conversation token in an httpOnly cookie (hash stored); email alone gives no access; public API can't pose as an admin |
| S-04 | **Fixed (0.3)** | One shared rule (`PublicEntryVisibility`) on every public path: pages, home, links, sitemaps, API. The public API returns public columns only. Two unreachable API routes fixed. |
| M-07 | **Fixed (0.3, 1.8)** | Paging 1–100 on every API list, search terms capped, `is_api_enabled` checked; relation endpoints fixed (wrong table prefix and route binding) |
| D-01 | **Fixed (0.2)** | Shared `ContentType::SYSTEM_COLUMNS`; field saves never drop columns |
| D-02 | **Fixed (0.2)** | Key changes refused once entries exist; removed or renamed fields keep their column and content |
| D-03 | **Fixed (0.2)** | Built-in types refused by the model and in single and bulk delete; soft delete keeps the table |
| D-04 | Open | `MODIFY` per column on MySQL unchanged. Note: that path is gated by `env('DB_CONNECTION')`, which returns null when config is cached, so on a cached production config it may never run. Verify before fixing. |
| D-05 | **Fixed (0.2)** | System-column keys rejected for new fields; type creation is atomic; the Posts table was created by the repair migration |
| D-06 | **Fixed (0.2)** | New tables get every system column; the repair migration backfills existing ones; `ContentTypeService` removed |
| B-01 | **Fixed (0.4)** | Only single media URLs are re-signed; embedded URLs in text are re-signed in place; external URLs untouched |
| S-05 | **Fixed (0.6)** | Roles validated against `cms_roles`; escalation guards on user create, team members and role removal |
| S-06 | **Fixed (0.6), corrected** | The NULL gap in the unique key is closed (`team_key`). Correction: the 5 groups counted earlier are the same role in different teams, not duplicates. |
| S-07 | **Fixed (0.6, 1.10)** | `isSuperAdmin()` plus `Gate::before`; user #1 holds the role explicitly; the last `id === 1` check (SystemUpdateController) removed in 1.10 |
| S-08 | **Fixed (0.4)** | Upload contents must match the extension; empty allow-list means no uploads; media served with the extension's type and `nosniff` |
| S-10 | **Fixed (0.8)** | 2FA columns hidden; AI keys masked; `/api/user` needs an approved account |
| S-11 | **Fixed (0.9)** | Icons limit capped; icon file parsed once; API rate limit; sync Super Admin only |
| S-09 | **Fixed (0.8)** | User secrets excluded from audits; secret settings redacted; existing rows redacted by migration; page size capped |
| L-01 | **Fixed (1.3)** | `EntryPublishing`: first publish date kept, override honoured for publishers, toggle and bulk consistent |
| L-02 | **Fixed in code (1.4)** | Queue runs, reset tokens and failed jobs scheduled; needs the Hostinger cron entry to take effect |
| L-03, L-04 | Open | No revisions or workflow yet (Phase 3) |
| U-01 | Open, **Corrected** | Strict recount: **28 unique invalid route names across 31 call sites** today. The same method on the 30 Oct snapshot gives 29 (the earlier "43" counted differently). Only `admin.settings.fonts.update` was resolved, by removing the font-settings page. `Admin/Categories`, `Admin/Tags` and `ContentTypes/Create|Edit` are still missing; the `LanguageFiles/Create.tsx:173` crash is still there. |
| U-02 | Open | `UploadMediaModal.tsx:8` still imports `ui/Modal`. The `@/Components/Frontend/*` casing imports in the homepage components were fixed in the redesign. |
| U-03 | **Partly fixed (1.7)** | Create and Edit warn before unsaved changes are lost (app dialog for in-app links, browser prompt on close or reload). Autosave comes in 4.3. |
| P-01 | **Fixed in code (1.6)** | Cause: the named chunks for the editor, charts and drag-and-drop also captured their dependencies, so React landed in `dnd` and Vite's preload helper in `mdx-editor`, and every page loaded all three. Now only React has a named chunk and the chat widget loads lazily. Scratch build, gzipped JS: entry 657 → 120 KB; home 740 → 231 KB; blog article 811 → 333 KB. Public pages load no editor, chart or drag-and-drop code; the editor still works (checked in the browser). Takes effect after the next asset build. |
| SEO-01 | Open, evidence added | Live raw HTML still has `<title data-inertia>The Sindh` with no description or JSON-LD. Sitemap unchanged (dummy pages, no entries). Soft 404 confirmed: unknown multi-segment URLs (for example `/vendor/autoload.php`, `/config/app.php`) return **200** with the site shell; single-segment unknown URLs return 404. |
| SEO-02 | Open | `LanguageMiddleware`, `PublicLayout` hreflang unchanged |
| Q-01 | **Partly addressed** | 13 new feature tests (fonts, system updates). Still no tests for content types or the entry lifecycle; CI still only in `.github/` |
| M-03 | **Fixed (0.9)** | `SecurityHeaders` middleware; `X-Powered-By` removed (checked on the local site) |
| M-04 | **Fixed (0.9)** | Guests get the `public` Ziggy group (no admin route names) |
| M-13 | **Fixed (1.6)** | Settings come from one cached map (`GlobalSetting::allSettings()`), cleared when a setting is saved or migrations run; no settings queries per request on a warm cache. Schema checks on public pages, the sitemap and the dashboard go through `TableSchema` (one look-up per table per request); the per-request checks in `HandleInertiaRequests` are gone. Local counts: home 49 → 29 queries (schema 22 → 5), dashboard 62 → 48 (schema 15 → 4). Test: `SettingsCacheTest`. |
| M-14 | **Fixed (1.6)** | `ContentManagerFrontendPresenter::presentPage()` loads a listing page's translations in one query; fields, languages and the current language are read once per request. Listings use it. Test: `PresenterBatchingTest` (same query count for 1 or 5 entries). |
| M-15 | **Fixed (1.6)** | Blog category, tag and date filters run in SQL before paging, on the real `content_categories` / `content_tags` tables; the category list comes from those tables with counts. History honours its category and tag filters. The author is the user in `created_by` (entries without one show under the site name), and the author page lists that user's entries. Test: `BlogListingTest`. |
| M-18 | **Fixed (1.6)** | Both sitemaps are cached for 30 minutes per host and read only the columns URLs need; the author page is limited to 100 entries. Test: `test_the_sitemap_is_cached_for_half_an_hour`. |
| M-20 | **Partly addressed** | Fonts now configured in 2 places (font library plus per-language settings) instead of 4. The four settings stores remain. |
| M-21 | **Fixed (1.7)** | No `alert()`/`confirm()`/`prompt()` left: one shared dialog and toasts. Server flash messages show on every admin page. Unexpected errors are logged and authors see a plain message. |
| M-06 | **Fixed (1.8)** | Comments only for entries visitors can see and where comments are on; listing follows the same rule |
| M-11 | **Fixed (1.8)** | Translations sent with the first save are kept (same sync as update). The Create page asks for translations after saving; locale tabs on Create come in 4.3 |
| M-12 | **Fixed (1.8)** | Channel rules loaded; `admin.chat` limited to chat staff; visitor channels keyed with the app secret instead of sequential ids |
| M-24 | **Fixed (1.8)** | Password hashed one-way (existing value converted by migration) and never sent to the browser; access cookie compared in constant time |
| M-25 | **Fixed (1.8)** | Magic-link mail sent after the response; same message for known and unknown emails |
| M-29 | **Fixed (1.8)** | ffmpeg/ffprobe limited to local files (`-protocol_whitelist file`, `-nostdin`); video previews now read the right path; unused audio services removed |
| M-05 | **Fixed (1.8)** | Every AI request's URL checked as it is sent; no redirects; error bodies logged, not shown |
| N-02 | **Fixed (1.10)** | Fresh backup required (or taken) before updates; each run recorded with user and result; plain error text, details in the log |
| M-26 | **Partly fixed (0.9)** | `public/.DS_Store` removed from the repository and `.DS_Store` ignored (on `phase-0-hardening`). The other items (screenshots in `public/`, `.bak` and `.vue` files, example and dev pages) remain; the `.bak` tests went in 1.1. |
| M-27 | Mixed | `tsc` errors 90 → **82**; ESLint errors 1,941 → **2,002** (158 files) |
| Other M-xx | Open | Files unchanged |
| N-01, N-02 | **New** | See below |

**Positive checks on the new code:**
- `SystemUpdateController`: Super Admin only, `password.confirm`, throttled, seeders whitelisted, typed RESET confirmation, cache lock.
- `FontDuplicateService::delete`: IDs restricted to the server-generated report; file deletion confined with `realpath` to the font folders.
- New admin pages (`System/Updates`, `Fonts/Duplicates`) use sonner toasts, AlertDialog and `t()` strings, which matches the target conventions in UI_UX_MODERNIZATION_PLAN.
- Root `.htaccess`: live `/.env`, `/.git/config` and `/storage/logs/laravel.log` return 403. `/composer.json` and `/artisan` return 404. Source files are not served.

**ID mapping with `mdfiles/seo-plan/`:** that plan has its own register (SEO-01…SEO-27). Here, **SEO-01** (crawlable head, sitemap, soft 404) and **SEO-02** (locale URLs, hreflang) cover the same ground as several of its items. For SEO detail, treat `mdfiles/seo-plan/` as the authoritative implementation plan. This register keeps the two summary items only so the cross-cutting roadmap stays complete.

---

## Critical findings

### S-01: Content actions are not authorized beyond `access-content-manager`

| Field | Detail |
|---|---|
| **Module** | Content Manager (entries, taxonomies, page-builder content) |
| **Category** | Broken authorization |
| **Description** | Any user holding `access-content-manager` can do all of the following, on every content type, regardless of role: create entries as *published*, edit anyone's entries, publish or unpublish, feature, bulk publish, delete, permanently delete, restore, duplicate, and manage categories and tags. The Roles screen lets admins set per-content-type permissions (view, create, edit, edit_own, delete, publish), but nothing enforces them. |
| **Evidence** | `routes/web.php` around lines 170-233: the group is gated only by `permission:access-content-manager`. `ContentManagerController`: no `authorize`, `checkPermission`, `hasPermission` or ownership checks in any `collection*`/`single*` method. `collectionStore` accepts `status=published` (around line 1583), as do `collectionTogglePublished` (around 2028) and `collectionBulkAction` (around 2081). `CmsRole::hasContentTypePermission()` (`CmsRole.php:79`) and `User::hasContentTypePermission()` are never called. DB: the Contributor role ("cannot publish") and the Author role both hold `access-content-manager`; the JSON field `content_type_permissions` for contributor is `{"*":["view","create"]}`, which is not enforced. `PageBuilderContentController` and `routes/pagebuilder.php` behave the same way. |
| **Root cause** | Authorization was designed at the route-group level only. There are no Laravel Policies. Two permission models evolved in parallel (relational slugs and JSON per-type permissions), and the second was never connected to enforcement. The legacy `*-posts`/`*-pages` permissions predate dynamic content types and are not checked by the content controller. |
| **Impact** | Contributors can publish unreviewed material on a research and heritage site. Any author can delete or alter other authors' work. The Roles UI gives administrators a false sense of control. |
| **Severity** | Critical |
| **Recommended solution** | **Interim (Phase 0):** a `ContentEntryPolicy` with `viewAny`, `view`, `create`, `update`, `publish`, `delete`, `forceDelete` and `restore`. It resolves from the existing role permissions plus `created_by` ownership. Call `$this->authorize()` in every `collection*`/`single*` action and in bulk actions (per entry). Force `status=draft` when the user lacks publish rights. Scope listings for edit-own users. **Target (Phase 2):** module-based permissions (see ROLES_AND_PERMISSIONS_PLAN). |
| **Alternatives** | (a) Enforce the existing JSON `content_type_permissions` directly in middleware. Quick, but it keeps two models. (b) Add route middleware per action using `*-posts` slugs. Too coarse, with no ownership. |
| **Dependencies** | S-07 (one Super Admin check), Q-01 (tests). Feeds into ROLES_AND_PERMISSIONS_PLAN. |
| **Risk** | Legitimate users may lose access they rely on. Mitigate by mapping current roles explicitly and reviewing the access matrix with the owner before release. |
| **Complexity** | M |
| **Verification** | Feature tests per role (Contributor, Author, Editor, Admin, Super Admin) × action (create draft, create published, edit own, edit other, publish, delete, force-delete, bulk) asserting 403 or success. Manual: log in as a Contributor and confirm the Publish control is hidden and the server rejects a crafted `status=published`. |

### S-02: Users with `edit-users` can change the Super Admin's email and password

| Field | Detail |
|---|---|
| **Module** | Users |
| **Category** | Broken authorization (privilege escalation) |
| **Description** | `UserController::update` lets any holder of `edit-users` change the email and password of any user, including user #1 and other Super Admins. The actor can then sign in as the Super Admin. |
| **Evidence** | `app/Http/Controllers/Admin/UserController.php` `update()` (around lines 205-236): only `checkPermission(['edit-users'])` runs, and there is no target check. `guardAgainstEscalation()` is applied only to role and permission grants. DB: the Admin role (id 5) holds `edit-users`, `delete-users` and `create-users`. Additionally, `suspend` and `reject` protect only `id === 1`, not other Super Admins. |
| **Root cause** | The escalation guard was added piecemeal to grant endpoints, not to the credential-changing endpoints. There is no central "can manage this user" policy. |
| **Impact** | Full platform takeover by any Admin-role account, or by an attacker who compromises one. |
| **Severity** | Critical |
| **Recommended solution** | A `UserPolicy::update/delete/suspend` that denies acting on a user who holds a role of equal or higher rank (Super Admin is only manageable by a Super Admin). Require `password.confirm` for credential changes to other users. Prefer "send reset link" over setting another user's password directly. |
| **Alternatives** | Remove password editing for other users entirely (reset link only). |
| **Dependencies** | S-07 |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Test: an Admin updating a Super Admin gets 403; an Admin updating an Author succeeds; a Super Admin updating a Super Admin succeeds. |

### S-03: Anyone can read or write a visitor's chat by knowing their email

| Field | Detail |
|---|---|
| **Module** | Live chat (public API) |
| **Category** | Security (PII exposure, impersonation) |
| **Description** | `GET /api/chat/conversation?email=…` returns the visitor's name, email and the full transcript, including admin replies. `sendMessage` appends to any open conversation matched by email. Typing events with `sender_type=admin` skip the ownership check. Error responses echo exception messages. |
| **Evidence** | `routes/api.php` around lines 80-87 (public, throttled 60/min). `app/Http/Controllers/Api/ChatController.php`: `getConversation` around lines 158-203 (lookup by email), `denyUnlessConversationOwner` around lines 334-344 (email equality is treated as ownership), `sendTyping` around lines 240-259, `$e->getMessage()` around line 96. |
| **Root cause** | The visitor identity was modelled as "the email they typed", with no secret. |
| **Impact** | Disclosure of personal conversations, social engineering by injecting messages, and a fake "admin is typing" indicator. |
| **Severity** | Critical (PII) |
| **Recommended solution** | Issue a random 32-byte conversation token at creation, store its hash, and send it as an httpOnly `SameSite=Lax` cookie. Require it on every read, write, typing, end and review call. Remove lookup by email. Reject `sender_type=admin` on public endpoints. Return generic errors. |
| **Alternatives** | Require email OTP verification to resume a conversation. Or retire the chat feature if it isn't used (an owner decision). |
| **Dependencies** | M-12 (channel authorization) |
| **Risk** | Existing open conversations lose resumability once. Acceptable. |
| **Complexity** | S |
| **Verification** | Tests: a lookup without a token gets 403; with another conversation's token gets 403; with the correct token gets 200; `sender_type=admin` from the public API gets 422. |

### S-04: Trashed and future-dated entries are publicly reachable

| Field | Detail |
|---|---|
| **Module** | Public website, public content API, sitemap, homepage |
| **Category** | Security (unauthorized disclosure) / Bug |
| **Description** | Soft-deleted ("trashed") entries keep `status=published`. Several public paths filter only on `status`, so trashed entries and entries with a future `published_at` are still served. |
| **Evidence** | `FrontendController::showContentManager` (around lines 865-891): no `deleted_at` or `published_at` filter. `home()` counts and recent items (around lines 367-374). `showContentManagerListing` (around lines 991-995). `ContentApiController::applyPublicEntryFilters` (lines 19-36), plus `getEntry`, `getEntryBySlug` and `getSingleType`. `SitemapController` (lines 58-65) lists future-dated entries. By contrast, the curated listing in `FrontendController.php` (lines 161-172) filters correctly. Also, in `showContentManager` the query `where(api_id)->orWhere(frontend_slug)->where(is_frontend_enabled)` lets an api_id match bypass the enabled check. |
| **Root cause** | There is no single "publicly visible" scope. Every query re-implements visibility, and some forgot `deleted_at`. Entries bypass Eloquent, so a global scope was never possible. |
| **Impact** | Content an editor deleted (for example, a legally problematic or erroneous article) stays reachable by URL and API. Embargoed content leaks early. |
| **Severity** | Critical |
| **Recommended solution** | One `PublicEntryQuery::apply($query)` used by every public path: `status = published`, `deleted_at IS NULL`, `published_at <= now()`, author-visibility rules, type `is_frontend_enabled` / `is_api_enabled`. Fix the `orWhere` grouping. Return an explicit column allow-list from the API. Set `status='trash'` (or `archived`) when trashing, as a belt-and-braces measure. |
| **Alternatives** | Add `deleted_at` filters at each call site. Fast, but it will drift again. |
| **Dependencies** | Superseded long-term by the shared entries model (DATABASE_AND_ARCHITECTURE_PLAN §3). |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Tests: trashed, future-dated, draft and disabled-type entries return 404 from the detail page, API and slug API, and are absent from listing, homepage and sitemap. |

### D-01: Saving a type's fields drops `is_featured`, `view_count` and `comments_override`

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Data integrity |
| **Description** | `updateDynamicTable()` drops every column that is neither a field nor in a hard-coded `$systemColumns` list. That list omits three system columns added by later migrations, so saving a type's fields deletes featured flags, view counts and comment overrides for every entry. Afterwards, `collectionToggleFeatured` returns a 500 (no column guard). |
| **Evidence** | `app/Models/ContentType.php` lines 296-310: `$systemColumns = ['id','slug','status','seo_settings','created_by','updated_by','published_at','published_by','created_at','updated_at','deleted_at']`. Columns added by migrations `2026_03_25_202410`, `2026_03_29_120000` and `2026_03_29_180000`. |
| **Root cause** | The system-column list is duplicated (D-06) and not shared with the migrations. Schema changes run implicitly on model save. |
| **Impact** | Silent, unrecoverable data loss on a routine admin action. |
| **Severity** | Critical |
| **Recommended solution** | Phase 0: a single `ContentType::SYSTEM_COLUMNS` constant used by every DDL path and migration. Never drop a column that isn't explicitly marked as a removed field. Long term: see DATABASE_AND_ARCHITECTURE_PLAN (no runtime DDL). |
| **Alternatives** | — |
| **Dependencies** | D-02, D-06 |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Test: create a type, add an entry with `is_featured=1`, save the fields, and assert the column and value persist. |

### D-02: Renaming a field deletes its column and data

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Data integrity |
| **Description** | Changing a field's `api_id` is processed as "drop the old column, add a new column". All existing values for that field are lost, with no warning or backup. |
| **Evidence** | `ContentType.php` lines 305-321 (drop loop, then add loop). `ContentTypeController::updateFields` deletes and recreates field rows (lines 482-496 and 940-958), so field IDs are not stable either. |
| **Root cause** | Fields are keyed by name, with no stable identifier carried through edits, so a rename cannot be detected. |
| **Impact** | An editor renaming "summary" to "excerpt" wipes every summary. |
| **Severity** | Critical |
| **Recommended solution** | Phase 0: forbid changing `api_id` once entries exist (UI and server validation), and require an explicit "rename field" operation that runs `renameColumn`. Long term: the shared entries model removes the need for column DDL. |
| **Alternatives** | Snapshot the table before every schema change (rollback only, still lossy). |
| **Dependencies** | D-01, D-06 |
| **Risk** | Low |
| **Complexity** | S (block) / M (explicit rename) |
| **Verification** | Test: attempting an `api_id` change with existing entries gets 422; an explicit rename preserves the data. |

### D-03: System content types can be hard-deleted with their tables

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Data integrity |
| **Description** | `destroy` and bulk delete call `forceDelete()` with no `is_system` check. The `deleting` hook drops the entire `content_*` table. History, Culture and Geography can each be erased with one click. Pivot, translation and page-builder rows are orphaned. |
| **Evidence** | `ContentTypeController.php` lines 535-540 (`destroy`) and lines 611-614 (bulk). `ContentType.php` lines 119-122 (drop table on delete). `content_types.is_system` exists but is unused. |
| **Root cause** | A missing guard. "Delete type" and "drop data" are coupled in a model hook. |
| **Impact** | Catastrophic data loss from a mis-click or a malicious admin. |
| **Severity** | Critical |
| **Recommended solution** | Deny deletion of `is_system` types. For other types: soft-delete only, retain the table, require typing the type name to confirm, restrict force-delete to Super Admin, and clean up dependent rows in one transaction. |
| **Alternatives** | Export a backup of the table before dropping it. |
| **Dependencies** | — |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Test: deleting a system type gets 403; deleting a non-system type soft-deletes it and the table remains. |

### B-01: Article bodies containing images are replaced by a signed URL

| Field | Detail |
|---|---|
| **Module** | Public website / Media protection |
| **Category** | Bug (content corruption at render time) |
| **Description** | With media protection on, the frontend presenter passes **every string value** of an entry through `Media::ensureSignedMediaUrl()`. That function treats any string whose `parse_url` path contains `/media/` as a media URL and returns a signed URL in its place. For a Markdown body containing `![alt](https://…/media/…)`, `parse_url` returns the whole body as its "path", so the entire article is replaced by a URL on the public page. |
| **Evidence** | `app/Services/ContentManagerFrontendPresenter.php` lines 185-199 (`signMediaUrlsInStructure`). `app/Models/Media.php` lines 167-181. `.env.example` `PROTECT_MEDIA_STORAGE=true`. Local DB `media_settings.protect_media_storage=true`. `MdxRichTextEditor` inserts absolute `/media/` URLs. |
| **Root cause** | URL signing is applied structurally to all strings instead of to known URL fields. There is no URL validation before rewriting. |
| **Impact** | Any article that has an inline image renders as a bare URL once published. This is invisible in the admin, which doesn't use the presenter. |
| **Severity** | Critical (breaks core publishing). Production impact depends on the protection setting; verify. |
| **Recommended solution** | Sign only fields whose type is `image`/`media`/`gallery`. For rich text, parse and rewrite only `src`/`href` attributes or Markdown image tokens. Better still, serve public media from unsigned, cacheable URLs (published media is public by definition) and keep signing for unpublished assets. |
| **Alternatives** | Turn off media protection for public media. |
| **Dependencies** | S-08 (media delivery), M-16 (signed URLs expiring inside bodies) |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Test: an entry body with an embedded image renders the full body with a valid image URL. Manual check in the browser on staging. |

---

## High findings

### S-05: Role validation targets the dropped `roles` table, and `store()` lacks an escalation guard

| Field | Detail |
|---|---|
| **Module** | Users, Teams |
| **Category** | Bug / latent authorization flaw |
| **Description** | `UserController::store` (`roles.*`, `team_roles.*.role_ids.*`), `assignRole`, and `TeamController::addMember` validate `exists:roles,id`. The `roles` table was dropped (migration `2025_06_21_184723`), so any request that includes a role throws a SQL error (500). `store()` also assigns roles **without** `guardAgainstEscalation`, so simply changing the validation would let anyone with `create-users` create a Super Admin. `CmsRoleController::removeUser` has no guard either. |
| **Evidence** | `UserController.php` lines 108, 112, 288. `TeamController.php` line 189. `Schema::hasTable('roles')` returns false. Compare `CmsRoleController::assignUsers` (guarded) with `removeUser` (unguarded). |
| **Root cause** | An incomplete migration from the old `roles` table to `cms_roles`. Guards were added per endpoint. |
| **Impact** | Admins cannot create a user with a role, or assign a role from the user screen (500). Escalation risk when it is fixed naively. |
| **Severity** | High |
| **Recommended solution** | Validate `exists:cms_roles,id`. Route every role or permission change through one `AccessManager` service that applies the escalation rules (see ROLES_AND_PERMISSIONS_PLAN §7). |
| **Alternatives** | — |
| **Dependencies** | S-07 |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | Tests: create a user with an Author role (Admin) succeeds; create a user with Super Admin (Admin) gets 403; `assignRole` and `removeUser` follow the same rules. |

### S-06: Duplicate role assignments

| Field | Detail |
|---|---|
| **Module** | RBAC |
| **Category** | Data integrity |
| **Description** | `user_roles` has `UNIQUE(user_id, role_id, team_id)`, but MySQL treats NULLs as distinct, so global roles (`team_id IS NULL`) can be duplicated. |
| **Evidence** | DB: user 4 holds role 3 ×3; user 6 role 4 ×2; user 7 role 3 ×3; user 8 role 3 ×2 and role 4 ×2. Migration `2024_12_25_000005_create_user_roles_table.php:25`. |
| **Root cause** | A NULL in a composite unique key. `assignRole` does not check for an existing row inside a lock. |
| **Impact** | Removing a role removes only one row, so the user keeps the role (a revocation failure). Counts are inflated. |
| **Severity** | High |
| **Recommended solution** | A migration that de-duplicates the data, then adds a generated column `team_key = COALESCE(team_id, 0)` with `UNIQUE(user_id, role_id, team_key)`. Make `assignRole` idempotent with `firstOrCreate`. |
| **Alternatives** | A separate table for global roles. |
| **Dependencies** | — |
| **Risk** | Low. Back up before running the de-duplication. |
| **Complexity** | S |
| **Verification** | `SELECT user_id, role_id, COUNT(*) … HAVING COUNT(*) > 1` returns 0. Test: assigning twice gives one row; removing once revokes the role. |

### S-07: Four inconsistent Super Admin checks and a hard-coded `id === 1` bypass

| Field | Detail |
|---|---|
| **Module** | RBAC (cross-cutting) |
| **Category** | Authorization / architecture |
| **Description** | Super Admin is detected four different ways:<br>• `$this->id === 1` (`User::hasPermission`, `UserController`, `CmsRoleController`)<br>• role slug `super-admin` (`User::hasPermission`, `usePermissions.ts`)<br>• role **name** `'Super Admin'` (`DashboardController.php:33`, `AdminAuditController.php:29`, `AdminLoginHistoryController.php:29`)<br>• `LIKE '%superadmin%' OR '%super admin%'` (`UserController::destroy`, `Users/Index.tsx`)<br><br>Separately, `AuthorizationServiceProvider` redefines the `access-admin` gate as `hasAnyRole(['admin','editor','manager'])` after registering it as a permission gate, and adds an `admin` role bypass to the `manage-*` gates. |
| **Evidence** | As listed. `AuthorizationServiceProvider.php` lines 50-80. |
| **Root cause** | No single source of truth for privileged identity. Role display names are used as identifiers. |
| **Impact** | Renaming the role silently changes behaviour. Whoever holds user id 1 is all-powerful even without any role (for example after a re-seed). Gate checks and middleware checks can disagree. |
| **Severity** | High |
| **Recommended solution** | `User::isSuperAdmin()` based on the role slug only, used everywhere, including `Gate::before`. Remove the `id === 1` checks once at least one other Super Admin is confirmed. Delete the redefined gates. Protect "last Super Admin" removal. |
| **Alternatives** | A `users.is_super_admin` boolean flag (simpler, but outside RBAC). |
| **Dependencies** | S-01, S-02, S-05 |
| **Risk** | Medium. Locking out the owner is possible; mitigate by verifying the Super Admin assignment in a pre-deploy check. |
| **Complexity** | S |
| **Verification** | Grep shows no `id === 1` and no `'Super Admin'` name checks. Tests: renaming the role leaves access intact; user 1 without the role has no bypass. |

### S-08: Upload checked by extension only, then served with a sniffed MIME type

| Field | Detail |
|---|---|
| **Module** | Media |
| **Category** | Security (stored XSS path) |
| **Description** | Uploads are accepted when the **client-supplied extension** is on the allow-list. There is no content or MIME validation. `apiUpload` allows any extension when the allow-list is empty. Files are served via `Storage::disk('public')->response()`, whose Content-Type comes from finfo **content detection**. So an HTML payload named `x.jpg` is likely served as `text/html`, inline, from the app's origin. The sandbox CSP is applied only to `.svg`/`.xml` extensions. |
| **Evidence** | `MediaController.php` lines 107-113 (`store`) and lines 503-511 (`apiUpload`). `ProtectedStorageService::servePublicFile` lines 111-133. `vendor/league/flysystem-local/LocalFilesystemAdapter.php` lines 84-85 (finfo first). |
| **Root cause** | Trusting the file extension. Header logic is keyed on extension while the type is detected from content. |
| **Impact** | Any user with `upload-media` (Author, Contributor) can plant script that runs in an administrator's session when they open the media URL. |
| **Severity** | High |
| **Recommended solution** | Validate with `mimetypes:` and require the extension and detected MIME to agree. Re-encode raster images through Intervention, which also strips EXIF. Sanitise or reject SVG. Serve with Content-Type from an extension→MIME allow-list, plus `X-Content-Type-Options: nosniff` and `Content-Security-Policy: sandbox` on every media response. Treat an empty allow-list as deny-all. |
| **Alternatives** | Serve user uploads from a separate cookieless domain or subdomain. |
| **Dependencies** | B-01 |
| **Risk** | Low. Some existing odd files may stop rendering inline. |
| **Complexity** | S–M |
| **Verification** | In a local environment only: upload an HTML file renamed `.jpg` and confirm it is rejected. Every `/media/*` response carries `nosniff` and a sandbox CSP. |

### S-09: The audit trail may store password hashes, tokens and secrets

| Field | Detail |
|---|---|
| **Module** | Audit logs |
| **Category** | Security (sensitive data exposure) |
| **Description** | `config/audit.php` has `strict=false` and `exclude=[]`. In non-strict mode, `$hidden` attributes are not excluded, so changes to `User.password`, `remember_token`, `two_factor_*` and `GlobalSetting` coming-soon password/token values may be written to `audits.old_values` / `new_values`, which Admins can browse. `per_page` is uncapped. |
| **Evidence** | `config/audit.php` lines 75 and 87. `User` uses `\OwenIt\Auditing\Auditable`. `AdminAuditController.php` lines 22-52. The local DB has 7 audit rows, none with password data, so this is **not confirmed on data**. |
| **Root cause** | Package defaults accepted unchanged. |
| **Impact** | Leakage of password hashes and secrets to every Admin. |
| **Severity** | High (if confirmed) |
| **Recommended solution** | Set `$auditExclude` on `User` (password, remember_token, two_factor_*) and `GlobalSetting` (secret keys), or enable `strict`. Purge historical rows that contain these keys. Cap `per_page`. Add a retention policy. |
| **Alternatives** | — |
| **Dependencies** | L-02 (pruning) |
| **Risk** | Low |
| **Complexity** | S |
| **Verification** | On production (read-only): `SELECT COUNT(*) FROM audits WHERE old_values LIKE '%password%' OR new_values LIKE '%password%'`. After the fix, a test that changes a password creates no audit containing `password`. |

### S-10: Sensitive fields sent to clients; plaintext AI keys retrievable

| Field | Detail |
|---|---|
| **Module** | Users, AI settings, `/api/user` |
| **Category** | Security (sensitive data exposure) |
| **Description** | `User::$hidden` hides only `password` and `remember_token`, while the `two_factor_secret` and `two_factor_recovery_codes` columns exist. `UserController::index/show/edit` pass whole models to Inertia. `/api/user` returns the raw model to any session, including pending or suspended accounts. `AIProviderSettingsController::getApiKey` returns decrypted API keys over GET, with no password confirmation and no audit. |
| **Evidence** | `User.php` lines 70-73. Migration `2014_10_12_200000_add_two_factor_columns_to_users_table.php`. `UserController.php` lines 69, 173 and 199. `routes/api.php` lines 29-31. `AIProviderSettingsController.php` lines 247-260. |
| **Root cause** | No API Resources or DTOs. Models are serialised wholesale. |
| **Impact** | Secret exposure through browser dev tools and page payloads. |
| **Severity** | High |
| **Recommended solution** | Hide the 2FA columns. Use `UserResource` or explicit arrays. Never return stored keys; show only `••••last4`; require `password.confirm` and log any reveal. Put `account.approved` on `/api/user`. |
| **Complexity** | S |
| **Verification** | Snapshot tests of Inertia props show no secret keys. A GET to the key endpoint gets 404 or requires password confirmation. |

### S-11: Unauthenticated CPU DoS on `/api/icons`

| Field | Detail |
|---|---|
| **Module** | Icons API |
| **Category** | Security (availability) / Performance |
| **Description** | `limit` is uncapped, and every icon rendered re-reads and `json_decode`s the 495 KB `lucide-icons.json`. `?limit=2000` triggers about 2,000 full parses in one request. The `api` group has no throttle. Sync endpoints need only `auth:sanctum`, so even pending users can call them. |
| **Evidence** | `Api/IconController.php` line 26. `IconRenderService.php` lines 57-61 and 99-107. `bootstrap/app.php` has no `throttleApi()`. `routes/api.php` lines 39 and 41. |
| **Root cause** | No input bounds and no caching of a static asset. |
| **Impact** | A few requests can exhaust CPU on shared hosting and take the site down. |
| **Severity** | High |
| **Recommended solution** | Cap `limit` (≤100). Parse the JSON once per process, or cache per icon. Add `throttleApi('60,1')`. Restrict sync to Super Admin. |
| **Complexity** | S |
| **Verification** | Test: `limit=5000` returns 100 icons. Load test locally to confirm stable response time. |

### L-01: Original publication dates are lost, and the date override is ignored

| Field | Detail |
|---|---|
| **Module** | Content Manager |
| **Category** | Bug |
| **Description** | <ul><li>`collectionStore` forces `published_at = now()`.</li><li>`collectionUpdate` nulls `published_at` and `published_by` when unpublishing, and sets `now()` on republish.</li><li>Bulk publish overwrites `published_at` on already-published items.</li><li>`collectionTogglePublished` changes the status without touching `published_at`.</li><li>The editor shows a "Published At … override manually" input whose value is never validated or saved.</li></ul> |
| **Evidence** | `ContentManagerController.php` lines 1657-1660, 1909-1922, 2038 and 2097-2101. `resources/js/pages/Admin/ContentManager/Edit.tsx` lines 1322-1338. The legacy unrouted `update()` handled this correctly (lines 538-561), so the behaviour regressed when the code was rewritten. |
| **Root cause** | Duplicated controller logic with no shared publishing service. |
| **Impact** | Articles appear newly published after any edit cycle. The news sitemap and chronological ordering are wrong. Editors are misled by an input that does nothing. |
| **Severity** | High |
| **Recommended solution** | A `PublishingService`: set `first_published_at` once, keep `published_at` as the effective (possibly scheduled) date, add `last_published_at` and `updated_at`. Validate and honour the override, restricted to users with schedule permission. Use it from every path (single, toggle, bulk). |
| **Complexity** | S–M |
| **Verification** | Tests covering the publish → unpublish → republish sequence (dates preserved), override (date saved), and toggle (date set). |

### L-02: No scheduler

| Field | Detail |
|---|---|
| **Module** | Platform |
| **Category** | Missing functionality |
| **Description** | `routes/console.php` defines no schedules. Nothing publishes scheduled items, prunes audits, login history, AI activities or failed jobs, or regenerates sitemaps. The Spatie schedule-monitor tables exist, but the package is not installed. |
| **Evidence** | `routes/console.php`. `bootstrap/app.php` has no `withSchedule`. |
| **Root cause** | Feature never built. |
| **Impact** | Scheduled publishing works only because listings filter `published_at <= now()`, and not on every path (S-04). Tables grow without limit. |
| **Severity** | High |
| **Recommended solution** | Define schedules (`content:publish-scheduled` every minute, `model:prune`, `queue:prune-failed`, a sitemap cache warm-up). Configure the Hostinger cron for `schedule:run`. Confirm a queue worker, or use `schedule:work`/`queue:work --stop-when-empty` from cron. |
| **Complexity** | S (code) plus hosting verification |
| **Verification** | `php artisan schedule:list` shows the jobs. On staging, a scheduled entry flips to published within one minute. |

### L-03: No revisions or audit trail for content

| Field | Detail |
|---|---|
| **Module** | Content Manager |
| **Category** | Missing functionality / Data |
| **Description** | Entries are written with `DB::table()`, so the auditing package never fires. Edits overwrite the live row. There is no revision history, no restore and no comparison. |
| **Evidence** | All `collection*` writes in `ContentManagerController`. The `audits` table holds only ContentType/Field rows. |
| **Root cause** | The dynamic-table design bypasses Eloquent. |
| **Impact** | Accidental or malicious changes cannot be undone. There is no accountability, which is critical for historical content. |
| **Severity** | High |
| **Recommended solution** | An `entry_revisions` table (snapshot per save, author, note), restore, and comparison. Delivered with the content model refactor (DATABASE_AND_ARCHITECTURE_PLAN §3.4). Interim: write a revision snapshot from the controller. |
| **Complexity** | M (interim) / part of Phase 3 |
| **Verification** | Tests: each save creates a revision; restore reproduces the earlier content. |

### L-04: No editorial workflow

| Field | Detail |
|---|---|
| **Module** | Content Manager |
| **Category** | Missing functionality |
| **Description** | The code writes only `draft` and `published`. The `trash` and `archived` enum values are never used. There is no submit, review, approval, changes-requested or scheduled state, and no assignments or notifications. |
| **Evidence** | `ContentManagerController.php` lines 1583 and 1820 (`in:draft,published`). `ContentType.php` lines 246-284 (enum). |
| **Root cause** | Not designed. |
| **Impact** | Contributors cannot submit for review except by publishing, and S-01 makes that worse. |
| **Severity** | High |
| **Recommended solution** | A workflow state machine (see ROLES_AND_PERMISSIONS_PLAN §6 and DATABASE_AND_ARCHITECTURE_PLAN §3.5). |
| **Complexity** | L |
| **Dependencies** | S-01, L-03 |
| **Verification** | A transition test matrix per role. |

### D-04: Every field save `MODIFY`s every column

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Data / Performance |
| **Description** | <ul><li>Each save runs one `ALTER TABLE … MODIFY COLUMN` per existing column.</li><li>`getMySQLColumnType()` has no case for `image` or `gallery`, so those columns degrade to `TEXT`.</li><li>Required fields become `NOT NULL`, which fails when existing rows hold NULL.</li><li>Shrinking an enum truncates values.</li><li>*Suspected:* `MODIFY … UNIQUE` adds another unique index on every save, up to MySQL's 64-index limit.</li><li>The update transaction is ineffective, because DDL implicitly commits in MySQL.</li></ul> |
| **Evidence** | `ContentType.php` lines 322-395. `ContentTypeController::updateFields` around line 1043. |
| **Root cause** | Runtime DDL as the storage model. |
| **Impact** | Table locks during editing, failed saves, gradual schema corruption. |
| **Severity** | High |
| **Recommended solution** | Phase 0: only ALTER the columns that changed; never add UNIQUE in `MODIFY`; map every field type. Phase 3: remove runtime DDL. |
| **Complexity** | M |
| **Verification** | Saving the fields twice gives an identical `SHOW CREATE TABLE`, and the index count is unchanged. |

### D-05: No reserved-name validation; the "Posts" type has no table

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Data integrity |
| **Description** | Field `api_id`s are not checked against system column names. Content type id 4, `posts`, defines fields `slug` and `published_at`, so table creation failed. The `content_types` row was committed before the DDL ran, leaving a type without a table. |
| **Evidence** | Local DB: `content_types` id 4 `posts` exists; `content_posts` does not. `ContentTypeController.php` lines 283-313. |
| **Root cause** | No validation, and a non-atomic create. |
| **Impact** | Any action on Posts errors. The public `/posts` route queries a missing table, or relies on fallbacks. |
| **Severity** | High |
| **Recommended solution** | Reject reserved names. Create the type and its storage atomically, or with compensation on failure. Repair or remove the orphan Posts type. Check production for the same condition. |
| **Complexity** | S |
| **Verification** | Test: creating a type with a field named `status` gets 422. On production (read-only): list content types whose table is missing. |

### D-06: Two diverging DDL code paths; live tables missing columns

| Field | Detail |
|---|---|
| **Module** | Content-Type Builder |
| **Category** | Architecture |
| **Description** | `app/Services/ContentTypeService.php` is never referenced but holds a different DDL implementation. It is the only one that creates `is_featured`, `view_count` and `comments_override`, and its own `$systemColumns` omits `slug` and `deleted_at`. Backfill migrations ran before the foundation types were created, so `content_history`, `content_culture` and `content_geography` lack those three columns. Code paths that assume them (featured toggle, view counting) fail or no-op. |
| **Evidence** | `ContentTypeService.php` line 212. Local DB `SHOW COLUMNS` for the three tables. Migrations `2026_03_*` vs `2026_06_28_180000`. |
| **Root cause** | Copy-paste evolution. Migrations depend on data (iterating `ContentType::all()`). |
| **Impact** | `migrate:fresh --seed` and an upgraded production database produce different schemas. Bugs appear in one environment only. |
| **Severity** | High |
| **Recommended solution** | Delete the dead service. One schema definition. A repair migration that adds the missing columns where absent. Long term: the shared model. |
| **Complexity** | S |
| **Verification** | A schema-diff script across all `content_*` tables shows identical system columns. |

### U-01: Broken admin screens

| Field | Detail |
|---|---|
| **Module** | Admin UI (multiple) |
| **Category** | Bug |
| **Description** | <ul><li>**Invalid route names:** 28 unique names across 31 call sites used with `route()` don't exist (strict recount, 31 Oct), so Ziggy throws when they are called. Examples: `admin.backup.destroy`, `admin.media-settings.reset`, `admin.fonts.conversionStatus`, `language-files.create`, `admin.content-manager.store`/`.destroy`/`.update-fields`, `admin.templates.create`, `admin.navigation.index`, `user-account.index`, `two-factor.enable`, `user.session.destroy`.</li><li>**Missing page components** that controllers render: `Admin/Categories/*`, `Admin/Tags/*`, `Admin/ContentTypes/Create|Edit|LayoutEdit`, `Admin/Languages/Create|Edit|Show`, `Admin/Translations/Edit|Show`, `Admin/PageBuilderContent/Create|Edit|Show`, `Admin/ContentManager/Categories|Tags/Create|Edit`, `Auth/ChangePassword`.</li><li>**Page crash:** `LanguageFiles/Create.tsx` line 173 references an undefined variable `languages`, and uses `router` without importing it.</li><li>**Missing command:** backup creation calls `backup:run`, which is not installed.</li><li>**Broken dashboard links:** the Quick Links "Add Category" and "Add Content Type" lead to missing pages.</li></ul> |
| **Evidence** | Route names cross-checked against `php artisan route:list --json`. Directory listing: `resources/js/pages/Admin/Categories` and `Tags` do not exist; `ContentTypes/` contains only ConfigurationsEdit, ContentTypeBasicForm, Index and Show. `ForcePasswordChangeController.php` line 17. `AdminBackupController.php` line 56. |
| **Root cause** | No type-checked route helpers. No CI type-check or build. Features partially removed. |
| **Impact** | Dead ends and errors for admins. The forced password-change flow is broken. |
| **Severity** | High |
| **Recommended solution** | For each item: implement, re-point, or remove the route and the link. Add `tsc --noEmit` and a route-name lint (script comparing `route('…')` literals with `route:list`) to CI. |
| **Complexity** | M |
| **Verification** | The route-name check reports 0 unknown names. A smoke test visits every admin GET route as Super Admin and expects 200. |

### U-02: Case-sensitive import will fail on Linux builds

| Field | Detail |
|---|---|
| **Module** | Build |
| **Category** | Bug |
| **Description** | `components/Media/UploadMediaModal.tsx` line 8 imports `@/components/ui/Modal`, but only `ui/modal.tsx` exists. macOS resolves it; Linux CI and build servers will not. tsc reports 5 TS1149 casing errors. (The `@/Components/Frontend/Button` imports flagged during the audit were being fixed by a concurrent edit.) |
| **Root cause** | Case-insensitive developer filesystem; no Linux CI. |
| **Impact** | The production build fails if it is ever run on Linux. |
| **Severity** | High |
| **Recommended solution** | Fix the casing. Enable `forceConsistentCasingInFileNames` in tsconfig. Build on Linux in CI. |
| **Complexity** | S |
| **Verification** | `tsc --noEmit` shows 0 TS1149 errors, and the Linux CI build passes. |

### U-03: No autosave or unsaved-changes guard

| Field | Detail |
|---|---|
| **Module** | Editor |
| **Category** | UX / data loss |
| **Description** | Neither `ContentManager/Create.tsx` nor `Edit.tsx` registers `beforeunload` or an Inertia `before` navigation guard, and there is no autosave. Navigating away loses work. |
| **Evidence** | Searched for `beforeunload` and `router.on('before'`: these are present only in the page builder and `MenuStructure`. |
| **Root cause** | Not designed. |
| **Impact** | Authors lose long-form research writing. |
| **Severity** | High |
| **Recommended solution** | Track the dirty state. Guard Inertia navigation and `beforeunload`. Debounced autosave to a draft revision (Phase 4; an interim guard in Phase 1). |
| **Complexity** | S (guard) / M (autosave) |
| **Verification** | Manual: edit, then click away, and a confirmation appears. Autosave creates a revision after idle time. |

### P-01: Public pages download admin libraries

| Field | Detail |
|---|---|
| **Module** | Build / Public site |
| **Category** | Performance |
| **Description** | The homepage loads 74 JS files, about 930 KB compressed, including `mdx-editor` (473 KB), `recharts` (95 KB), `framer-motion` (41 KB) and `dnd` (30 KB). The entry chunk statically imports about 1.2 MB of raw JS. Public article pages pull about 2.8 MB of raw JS. |
| **Evidence** | Measured in the browser on thesindh.com (performance resource timing). `vite.config.ts` lines 31-65 (`manualChunks`). |
| **Root cause** | `manualChunks` assigns shared transitive modules to vendor chunks, which become static imports of the entry chunk. That defeats the page-level lazy `import.meta.glob`. |
| **Impact** | Slow first load on mobile networks in Sindh, and poor Core Web Vitals. |
| **Severity** | High |
| **Recommended solution** | Remove `manualChunks`, or restrict it to modules exclusive to one library. Keep editor and chart imports out of public components. Drop unused libraries. Add bundle-size budgets to CI. |
| **Complexity** | S–M |
| **Verification** | Public homepage JS of 250 KB compressed or less. Lighthouse mobile performance of 80 or more. |

### SEO-01: Crawlers see an empty page; sitemap and status codes are wrong

| Field | Detail |
|---|---|
| **Module** | Public site |
| **Category** | SEO |
| **Description** | <ul><li>**No SSR:** server-side rendering is configured (`config/inertia.php`, `vite.config.ts`), but `bootstrap/ssr` doesn't exist and `app.tsx` uses `createRoot`. The raw HTML has an empty `<title>`, and no description, OG tags, canonical or JSON-LD. These exist only after JavaScript runs. `sanitizeHtml` returns `''` on the server, so even working SSR would omit article bodies.</li><li>**Sitemap:** lists faker and test pages (`/et-impedit-nemo-et`, `/page-one`, `*-copy-686d…`) and no articles.</li><li>**Soft 404s:** the dynamic-route fallback renders the 404 page with HTTP 200.</li><li>**Public payload:** the full Ziggy route list (42 KB, 275 admin routes) and an "inspiring quote" prop are sent on every public page.</li></ul> |
| **Evidence** | `curl https://thesindh.com/`. In-browser inspection. `DynamicRouteService.php` lines 128-135. `resources/js/lib/sanitize-html.ts` lines 15-17. |
| **Root cause** | SEO was implemented client-side, assuming SSR that is not deployed (and probably not deployable on shared hosting). Test data was never cleaned up. |
| **Impact** | Weak indexing and blank social previews for a content site whose growth depends on search. |
| **Severity** | High |
| **Recommended solution** | Render the `seo` prop server-side in `app.blade.php` (title, meta, canonical, hreflang, OG/Twitter, JSON-LD). No Node is required for this. Exclude unpublished and test pages from the sitemap, include entries, and cache it. Return real 404s. Filter Ziggy to public routes for guests. Optionally deploy SSR later where hosting allows. |
| **Complexity** | M |
| **Verification** | `curl` of the homepage and an article shows a non-empty title, meta description, OG tags and JSON-LD. The sitemap validates and contains articles only. Unknown URLs return 404. |

### SEO-02: Language held in the session; invalid hreflang

| Field | Detail |
|---|---|
| **Module** | Multilingual |
| **Category** | SEO / Missing functionality |
| **Description** | The language is set by `?lang=`, stored in the session and redirected away. Every language shares one URL. hreflang tags use `en_US`/`sd_PK` (invalid) and point to `?lang=` URLs that 302 to the canonical. Urdu is not emitted. Slugs are not translatable. The fallback fills empty fields from another language chosen alphabetically. Listings and search ignore translations. |
| **Evidence** | `LanguageMiddleware`. `PublicLayout.tsx` lines 72-81. Live page. `ContentManagerFrontendPresenter.php` lines 98-113. `FrontendController::transformListingItems` lines 177-209. |
| **Root cause** | Locale treated as user preference state rather than as part of the resource address. |
| **Impact** | Search engines index only the default language. Mixed-language pages. No full-page caching is possible. |
| **Severity** | High |
| **Recommended solution** | Locale-prefixed URLs (the default language at the root, if approved), per-language slugs, valid hreflang (`sd`, `en`, `ur`), explicit per-field fallback policy, and translated listings and search. See DATABASE_AND_ARCHITECTURE_PLAN §5. |
| **Complexity** | L |
| **Verification** | Each language URL returns 200 with the correct `lang`/`dir`. hreflang validates. The language switch preserves the path. |

### Q-01: No tests for the content lifecycle; CI does not run

| Field | Detail |
|---|---|
| **Module** | Testing / CI |
| **Category** | Maintainability |
| **Description** | About 68 tests cover auth and some RBAC. Nothing covers content types, entries, publishing, the public site, the API, comments or chat. There are 52 scratch scripts in `tests/` root. CI workflow files are under `.github/`, but the remote is GitLab. `lint.yml` would run `--fix`. |
| **Root cause** | Tests were not part of the definition of done. |
| **Impact** | Every fix above risks regressions, and nothing catches them. |
| **Severity** | High |
| **Recommended solution** | A GitLab CI pipeline: `pint --test`, `tsc`, ESLint (no fix), the route-name check, Pest with SQLite, and a Linux build. Move the scratch scripts to `scripts/legacy/` or delete them. Write a test for each P0 fix. |
| **Complexity** | M |
| **Verification** | The pipeline is green on `main`, and merge requests require it. |

---

## Medium and low findings

| ID | Sev | Cat | Module | Finding and evidence | Root cause | Recommended fix | Cx |
|---|---|---|---|---|---|---|---|
| M-01 | Medium | Perf | RBAC | Every `hasPermission` call costs 2–4 queries, uncached. `registerDynamicPermissionGates()` queries all permissions on every boot (`User.php:327-375`, `AuthorizationServiceProvider.php:95-110`). | No caching layer | A per-request memoised permission set; `Gate::before` for Super Admin; drop the per-slug gates | S |
| M-02 | Medium | Authz | Auth | Open self-registration (`RegisteredUserController.php:52`, `MagicLinkController.php:63`) assigns the **Editor** role. Approval therefore grants publishing rights. Magic-link registration sets `email_verified_at` without verification (`:58`). | Starter-kit default plus convenience | Default the registrant role to Contributor/Viewer, or invitation-only (owner decision); verify email | S |
| M-03 | Medium | Security | Platform | No security headers (`X-Frame-Options`/`frame-ancestors`, HSTS, `Referrer-Policy`, `Permissions-Policy`); `x-powered-by` exposed (live response) | Not configured | `SecurityHeaders` middleware; `expose_php=Off` | S |
| M-04 | Medium | Security | Platform | Full Ziggy route list (275 admin routes) sent to anonymous visitors (`app.blade.php` `@routes`, `HandleInertiaRequests` `ziggy`) | No filter config | `config/ziggy.php` groups; guests get public routes only; share once | S |
| M-05 | Medium | Security | AI settings | SSRF validation (`PublicHttpsUrl`) only runs at save time; outbound calls follow redirects; error bodies are echoed back (`AIProviderSettingsController.php:172,207,285`) | Validation not enforced at request time | Resolve and pin the IP per request; `allow_redirects=false`; generic errors | S |
| M-06 | Medium | Security | Comments | Comment `store` does not check that the entry exists, is published and allows comments (`Api/CommentController.php:60-120`, `CommentRuleSet.php:24`) | Missing validation | Validate against the visibility scope and the comment settings | S |
| M-07 | Medium | Bug | Content API | `per_page=0` causes a DivisionByZero 500; a non-numeric `page` causes a TypeError (`ContentApiController.php:122-140`); `search`/`getSingleType` ignore `is_api_enabled` | No input validation | FormRequest with bounds; enabled check | S |
| M-08 | Medium | Data | Taxonomy | No FK on `content_categories.category_id`/`content_tags.tag_id`; global-unique slugs despite per-type scoping; pivot unique key lacks `content_type`; demo seed data (Technology, Laravel…) | Global taxonomy reused per type | Composite unique `(content_type, slug)`; FKs; remove the demo seed | M |
| M-09 | Medium | Data | Entries | Deleting an entry leaves orphaned pivots, translations, comments and page-builder rows; a second delete of a trashed entry hard-deletes it (`ContentManagerController.php:2006-2008, 2135`) | No dependency cleanup; four different reference schemes | A deletion service in a transaction; `forceDelete` only from trash, by an authorised user | M |
| M-10 | Medium | Bug | Content Manager | `category_ids`/`tag_ids` and bulk `action`/`entries` are not validated (`:1637, 1893, 2083`); text fields have no default `max:255` | Ad hoc validation | FormRequests per action | S |
| M-11 | Medium | Bug | Content Manager | Translations saved only on update, not on create, so locale tabs filled before the first save are lost (`:1920-1926`) | Missing call | Sync translations on store | S |
| M-12 | Medium | Security/Bug | Chat | `routes/channels.php` is not loaded (no `withBroadcasting`), so private channels are rejected; chat uses public `chat.{id}` channels with sequential IDs | Broadcasting not wired | Register channels; private channels with token or role auth | S |
| M-13 | Medium | Perf | Platform | About 22 `GlobalSetting::getSetting()` calls per request plus about 9 in ComingSoonMiddleware, all uncached; `Schema::hasColumn` checks on every request (`HandleInertiaRequests.php:72-106, 182-218`) | No settings cache | `Cache::rememberForever('settings')` invalidated on write; remove schema checks | S |
| M-14 | Medium | Perf | Public site | N+1 in `ContentManagerFrontendPresenter::presentEntry` (fields, translations and languages queries per row) via `->through()` on paginators (`:40, 61-71`) | Per-row loading | Batch-load fields, translations and languages per page | S |
| M-15 | Medium | Bug | Public site | Blog category and tag filters run after pagination and read a non-existent `data` column (`FrontendController.php:680-692`); History/Culture/Geography accept but ignore filters (`:406-464`); public author is always "Admin" (`:657-660, 1132`) | Leftover from the `dynamic_contents` JSON model | Filter in SQL via pivots; read `created_by` | S |
| M-16 | Medium | Bug | Media | Signed media URLs embedded in bodies expire (`MEDIA_SIGNED_URL_DAYS=30`) and are not re-signed. *Suspected.* | Signing used for public assets | Unsigned public URLs for published media | S |
| M-17 | Medium | Perf | Admin | `collectionIndex` selects `e.*` (longtext bodies) plus all types with their fields, plus 4 count queries per listing (`:1261-1283, 1366`) | No projection | Select listing columns only; one grouped count | S |
| M-18 | Medium | Perf | Public site | Sitemap does `SELECT *` over all types on every request, uncached; `authorShow` has unbounded results | No caching or limits | Cache the sitemap, select columns, paginate the author page | S |
| M-19 | Medium | Search | Platform | Search is `LIKE %term%` across columns in three places; base language only; Scout configured but not installed | Not designed | MySQL FULLTEXT (ngram) over base and translations, or Scout with Meilisearch (if hosting allows) | M |
| M-20 | Medium | Arch | Settings | Four settings stores (`settings`, `global_settings`, `cms_settings`, `media_settings`) and about 10 settings screens; fonts configured in 4 places | Organic growth | One `SettingsRepository` with typed groups; one Settings area | M |
| M-21 | Medium | UX | Admin | 19 `alert()`/`confirm()` calls; flash messages read on only 4 pages; raw exception text shown to authors (`ContentManagerController.php:1501`) | No feedback convention | A global flash→toast bridge; AlertDialog; friendly errors | S |
| M-22 | Medium | UX | Users | The Users list splits Super Admin/Admin/User tabs from the **current page** only (`Users/Index.tsx:139-161`); roles assignable only on the Show page | Client-side grouping | Server-side role filter; a role picker in Create/Edit | S |
| M-23 | Medium | i18n | Admin | 356 physical direction utilities vs 0 logical; RTL patched via CSS overrides (`resources/css/language.css`); three competing providers set `dir`; only 22 of 88 admin pages use `t()` | RTL added after the fact | Logical utilities (`ms-`/`pe-`), one provider, string extraction | L |
| M-24 | Medium | Security | Coming soon | Password stored reversibly encrypted; token comparison not constant-time (`ComingSoonPasswordController.php:29-47`, `ComingSoonMiddleware.php:74`) | Convenience | Hash with `Hash::make`; `hash_equals` | S |
| M-25 | Low | Security | Auth | Magic-link email sent synchronously, so response timing reveals whether an account exists (`MagicLinkController.php:106`) | Sync mail | Queue the mail; uniform response | S |
| M-26 | Low | Quality | Repo | `public/.DS_Store` tracked and web-served; committed screenshots in `public/`; `mdfiles/`; `.bak` files; `.vue` files; `Examples/` controllers; Dev/TestPreview/Documentation pages compiled into the bundle | Hygiene | Remove, and add to `.gitignore` | S |
| M-27 | Low | Quality | Frontend | 90 tsc errors, 1,941 ESLint errors, 138 `console.log` calls, Echo config logged in production (`app.tsx:20-115`) | No CI gate | Fix incrementally; CI gate on new code | M |
| M-28 | Low | Perf | Platform | `DynamicRouteServiceProvider` registers routes on every boot and cannot be route-cached; a synchronous `view_count` UPDATE per view | Design | A single catch-all route with a resolver; queued or batched view counts | M |
| M-29 | Low | Security | Media | ffmpeg/fpcalc run on user uploads without a protocol whitelist. *Suspected* SSRF or local-file-read via a crafted playlist (`VideoPreviewService.php:36`). | Default tool options | `-protocol_whitelist file,pipe`; timeouts | S |
| M-30 | Low | Data | Appearance | `navigation_items.custom__id` column-name typo; `templates` and the page builder are never used when rendering; `blog_posts` and `dynamic_contents` are stub or dead tables | Abandoned features | Retire with migrations, after owner approval | S |
| N-01 | Medium | Arch/Authz | System updates | **New (31 Oct).** The admin can run the `roles-permissions` "reset" seeder (`config/system-update.php`). It rewrites every built-in role back to `RolePermissionSeeder`'s defaults, and those defaults give Contributor and Author `access-content-manager`. Running it after the Phase 0 or Phase 2 permission changes would silently undo them. | The seeder is the source of truth for defaults, but it isn't tied to the new access model | Update `RolePermissionSeeder` in the same change as every RBAC change (Phase 0 milestone 0.5/0.6, Phase 2); add a test that seeding then checking the matrix gives the approved defaults | S |
| N-02 | Low-Med | Ops/Security | System updates | **New (31 Oct).** Migrations run from the browser (`SystemUpdateService::runMigrations`, `migrate --force`). Gaps:<br>• no backup taken or required first<br>• action logged to the file log only, not the audit trail<br>• raw exception text shown<br>• long data migrations (Phase 3) would run inside one HTTP request on shared hosting<br>• Super Admin check uses `id === 1` (S-07) | Convenience feature for hosting without SSH | Require a recent backup (or take one) before running; write an audit entry; keep heavy data migrations as CLI or queued commands with progress, never the web button; use `isSuperAdmin()` | S |

---

## Symptom → root cause map

| Symptom an editor would report | Actual root cause |
|---|---|
| "Featured articles randomly stop being featured" | D-01 (saving fields drops the column) |
| "My article shows only a link on the website" | B-01 (URL signing applied to the body) |
| "A contributor published something without review" | S-01 (no per-action authorization) plus L-04 (no review state) |
| "I removed someone's role but they still have access" | S-06 (duplicate role rows, NULL in the unique key) |
| "Creating a user with a role gives an error page" | S-05 (validation against a dropped table) |
| "The publish date keeps changing" | L-01 (date reset on each publish) |
| "We deleted an article but Google still shows it" | S-04 (no `deleted_at` filter) plus SEO-01 (sitemap) |
| "Sharing on Facebook shows no title or image" | SEO-01 (client-side-only meta) |
| "The site is slow on my phone" | P-01 (editor bundle on public pages) plus M-13 (uncached queries) |
| "Switching to Urdu doesn't change the link I share" | SEO-02 (language held in the session) |
