# Implementation Roadmap

**Status:** Proposal for approval. Nothing is implemented.

Each phase needs explicit approval. Inside a phase, work proceeds **one milestone at a time**: implement, verify the acceptance criteria, report, then continue. Issue IDs refer to [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md).

**Estimates** are in engineer-days for one experienced Laravel/React developer, including tests. Uncertainty is given as ±%.

---

## Re-evaluation (31 October 2026): what changes in the plan

Compared at commit `c8349302`. Full per-issue status is in [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md#re-evaluation-31-october-2026).

**Unchanged:** all Phase 0 items are still open. None of the Critical or High backend files changed, so Phase 0 stays as planned and is still the recommended next step.

| Plan change | Where | Why |
|---|---|---|
| Add "update `RolePermissionSeeder` and add a seeder-matrix test" to milestones 0.5 and 0.6, and to Phase 2 | Phase 0, Phase 2 | N-01: the new Database Updates page can reset built-in roles to seeder defaults, which would undo the permission fixes |
| Add `SystemUpdateController` and `DashboardController` to the `isSuperAdmin()` clean-up | Milestone 0.6 | S-07 grew to 9 `id === 1` checks |
| New milestone 1.10: Database Updates hardening (backup required or taken first, audit entry, generic error text) | Phase 1 | N-02 |
| SEO milestones (1.5, Phase 5) now follow `mdfiles/seo-plan/` (its Phase 1 and Phase 5). This roadmap keeps only the dependency links. | Phase 1, Phase 5 | Avoid two parallel SEO plans; that plan is more detailed and already has a readiness gate |
| Milestone 1.6 reduced: the icon chunk is already split; what remains is keeping the editor, charts and drag-and-drop out of public pages, plus the settings cache | Phase 1 | P-01 and M-13 partly addressed |
| Font consolidation removed from Phase 4 (milestone 4.6 font work) | Phase 4 | Done in the 31 Oct font rework (2 places remain, by design) |
| Phase 3 data migrations must run as CLI or queued commands, not through the Database Updates button | Phase 3 | Shared-hosting HTTP timeouts; DATABASE_AND_ARCHITECTURE_PLAN §6 |
| Hosting facts updated in decision F9 | Decision log | Document root is the project root (root `.htaccess`); the Database Updates page was built "without shell access", which suggests SSH is limited. Cron and queue capability are still unconfirmed. |

**Effort impact:**
- Phase 0 becomes 8.5–12.5 days (+0.5 day for the seeder sync and the extra `id === 1` sites).
- Phase 1 becomes about 8–12 days (+1 day for milestone 1.10, −1 day from 1.6 because of the icon work).
- Total roughly unchanged.

---

## Progress checklist

This is the single list of every planned item. It is updated as each item lands.

| Mark | Meaning |
|---|---|
| `[x]` | Done |
| `[~]` | In progress |
| `[ ]` | Not started |
| `[-]` | Moved elsewhere |

Issue IDs refer to [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md). Nothing below is committed yet unless it says so.

### Phase 0: Stabilise and secure

**0.1 Safety net**
- [x] Shared test helper `tests/Concerns/InteractsWithCms.php` (role fixtures, entries, `knownDefect()` switch)
- [x] Content lifecycle characterisation tests (18)
- [x] Public visibility characterisation tests (8)
- [x] Known-defect tests for every Phase 0 issue (25), each confirmed failing for its documented reason
- [ ] Update the 16 outdated older tests (moved to 1.1)

**0.2 Content-type data safety**
- [x] D-01: one system-column list; field saves never drop columns
- [x] D-02: field key changes refused once entries exist; removed fields keep their content
- [x] D-03: built-in types can't be deleted (model, single delete, bulk delete); soft delete keeps the table
- [x] D-05: system-column keys rejected for new fields; duplicate keys rejected
- [x] D-05: type creation is atomic (create, duplicate, bulk duplicate, import)
- [x] D-05: bulk-duplicate crash fixed
- [x] D-06: new tables get all system columns
- [x] D-06: repair migration for existing tables and the missing Posts table
- [x] D-06: unused `ContentTypeService` removed
- [x] Tests: `ContentTypeSafetyTest` (11); D-01, D-02, D-03, D-05, D-06 known-defect tests enabled
- [x] Checked on local MySQL and in the running app
- [ ] D-04: avoid `MODIFY` on every column (not part of 0.2; still open)

**0.3 Public visibility**
- [x] S-04: one shared rule `App\Services\PublicEntryVisibility` (published, not trashed, publish date reached, author not hidden)
- [x] S-04: public collection pages and blog pages use it (the two older copies of the rule removed)
- [x] S-04: dynamic entry pages and their listings use it; content-type lookup now always requires the frontend to be enabled
- [x] S-04: home page counts and recent items use it
- [x] S-04: next/previous and related-article links use it (scheduled entries no longer leak as links)
- [x] S-04: sitemap and news sitemap use it
- [x] S-04: public API (list, single, by slug, single type, search) uses it
- [x] Public API returns a fixed list of columns (no author or editor IDs, view counts, internal settings)
- [x] Public API checks `is_api_enabled` for search and single types; sorting limited to public columns
- [x] M-07 (part): API paging bounds (`per_page` 1–100, invalid `page` treated as 1)
- [x] Extra fix: `/api/content/search/global` and `/api/content/single/{apiId}` were unreachable (captured by `{apiId}/{id}`); fixed paths now come first and `{id}` must be numeric
- [x] Extra fix: lookup by slug falls back to the built-in `slug` column (it used to always 404 for History, Culture and Geography)
- [x] Tests: S-04 known-defect tests enabled; 11 new tests in `PublicVisibilityTest`
- [x] Checked in the running app: temporary live, trashed and scheduled entries on local MySQL; only the live one appeared on pages, API, search, sitemap and home; temporary entries removed afterwards
- [ ] Note: admin relation pickers use the same rule, so they no longer offer trashed or scheduled entries (review if scheduled entries must be linkable)

**0.4 Media**
- [x] B-01: a field that is one media URL is re-signed; text (article bodies) only has its embedded media URLs re-signed; other sites' URLs are never rewritten
- [x] S-08: uploads must have an allowed extension and contents that match it (read from the file's bytes); applies to the media library, the media API upload and personalisation uploads
- [x] S-08: no uploads at all when the allowed-types list is empty
- [x] S-08: media served with the Content-Type of its extension (never sniffed), `nosniff`; unknown types download as attachments; SVG/XML keep the sandbox CSP
- [-] S-08: re-encoding every uploaded image: not done (it lowers quality, and with fixed Content-Type and `nosniff` a disguised file can't run). EXIF/GPS stripping moves to the Phase 4 media pipeline.
- [x] Tests: B-01, S-08 known-defect tests enabled; 6 new tests in `MediaSafetyTest`
- [x] Checked in the running app: a disguised `.jpg` upload was refused; an article with an inline image kept its full text with a signed image URL (temporary entry removed)
- [ ] Note: the local Herd server serves files under `storage/app/public` directly, bypassing the app (local only; production routes everything through the app via the root `.htaccess`)

**0.5 Content authorization**
- [x] S-01: content policy `App\Policies\ContentEntryPolicy` (create, edit own or all, publish, delete/restore, permanent delete, single pages, collection settings, categories and tags), registered as `content.*` gates
- [x] S-01: enforced on every routed content action: create, quick create, store, edit, update, delete, restore, publish toggle, feature toggle, comments default, bulk actions (every selected entry checked), duplicate, single pages, categories, tags
- [x] S-01: page-builder write actions need `publish-posts`
- [x] S-01: without publish rights, new entries are saved as drafts and edits keep the entry's status and publish date; the user is told why
- [x] S-01: duplicates (single and bulk) are drafts owned by whoever copied them; unknown bulk actions are rejected
- [x] S-01: editor and list screens receive `abilities` and hide Publish/Unpublish, Feature, Delete and Delete permanently when not allowed
- [x] N-01: `RolePermissionSeeder` defaults already match the policy; a seeder-matrix test now guards it
- [x] Interim role-to-action matrix applied (documented in `ContentEntryPolicy`); owner may adjust it in Phase 2:
  - Editor: edit/publish any entry, no permanent delete
  - Author: own entries
  - Contributor: own drafts only
- [x] Tests: S-01, N-01 known-defect tests enabled; 13 new tests in `ContentAuthorizationTest`; the permanent-delete characterisation test updated (editors now get 403)
- [x] Checked in the running app as Super Admin: create and publish still work, invalid bulk action refused (temporary entries removed)
- [ ] Rebuild frontend assets so the hidden buttons reach the browser (left for the next normal build, to avoid mixing in the other session's unfinished frontend work)
- [ ] Not visually checked as a Contributor (no Contributor sign-in available; behaviour covered by HTTP tests)
- [ ] List screen still shows Move to Trash on other people's entries for authors (the server refuses it); per-row abilities come with Phase 2

**0.6 User and role safety**
- [x] S-07: one `User::isSuperAdmin()` (role slug) plus `Gate::before`; the hidden `id === 1` bypass is removed from `hasPermission`, users, roles and dashboard
- [x] S-07: migration `2026_11_01_130000_make_primary_super_admin_explicit` gives user #1 the Super Admin role, so their access is unchanged but visible on the Roles screen
- [x] S-07: role-name and `LIKE '%superadmin%'` checks replaced (dashboard, audit log, login history, chat admin lookup, content-type permissions)
- [x] S-07: the redefined `access-admin` and `manage-*` gates removed (gates now match the permission middleware)
- [ ] S-07: `SystemUpdateController` still checks `id === 1 ||` itself (the other session has uncommitted changes in that file); harmless now that user #1 holds the role, switch it to `isSuperAdmin()` when that work lands
- [x] S-02: `App\Policies\UserPolicy`: edit yourself or lower-ranked users only; delete, suspend, reject, approve, role and permission changes only on lower-ranked users (rank from the role: Super Admin 1 … Subscriber 6)
- [x] S-02: the last approved Super Admin can't be deleted, suspended, rejected, lose the role (user screen, role screen, role member list) or delete their own profile
- [x] S-05: role validation uses `cms_roles` (users and teams); creating a user and adding a team member can't grant more than the actor holds; removing a member from a role needs rank over them
- [x] S-05: assigning a role or permission without choosing a team no longer crashes ("Undefined array key team_id", an older bug)
- [x] S-06: generated `team_key` with a unique key, so the same global role can't be stored twice (migration `2026_11_01_140000`). **Correction:** the rows the audit counted as duplicates are the same role in different teams, which is valid; no rows needed removing
- [x] Tests: S-02, S-05, S-06, S-07 known-defect tests enabled; 13 new tests in `UserRoleSafetyTest`; 6 older tests that were failing now pass (12 old failures remain, all outdated tests for 1.1)
- [x] Checked on local MySQL and the running app: both migrations applied, a duplicate global role is refused by the database, Super Admin still opens users, roles, audit log, dashboard and content types

**0.7 Chat**
- [x] S-03: each conversation gets a random token, kept by the visitor's browser in an httpOnly cookie (`chat_token`, 30 days, SameSite=Lax); only its SHA-256 hash is stored (migration `2026_11_01_150000`)
- [x] S-03: reading, continuing, typing, ending and reviewing a conversation all require the token; an email alone gives nothing, and a stranger using someone's email starts a separate conversation
- [x] S-03: the widgets needed no change (same-site requests send the cookie); conversations from before the change can't be resumed from the public widget (admins still see them)
- [x] S-03: public API rejects `sender_type=admin`; errors no longer echo exception text
- [x] Extra fix: a real-time server (Reverb) outage no longer turns a saved message into an error for the visitor
- [x] Tests: S-03 known-defect test enabled; 5 new tests in `ChatOwnershipTest`
- [x] Checked on the running local site: owner reads their chat; a stranger with the same email gets nothing / 403 (test conversation removed)

**0.8 Secrets hygiene**
- [x] S-09: user audits never record the password, remember token or 2FA secrets (`$auditExclude`)
- [x] S-09: settings whose key looks secret (password, secret, token, API key) are audited as `[redacted]`
- [x] S-09: migration `2026_11_01_160000` redacts secrets already in the audit log (recommended "redact" option from decision F10: rows kept, values replaced; local DB had none)
- [x] S-09: audit log and login history pages cap `per_page` at 100
- [x] S-10: 2FA secret and recovery codes are hidden from every serialised user
- [x] S-10: the AI provider key endpoint returns only `••••` + last four characters (the settings screen never used the full key)
- [x] S-10: `/api/user` requires an approved account
- [x] Tests: S-09, S-10 known-defect tests enabled; 5 new tests in `SecretsHygieneTest`
- [x] Checked on local MySQL and the running app: migration applied; `/api/user` returns no password or 2FA fields

**0.9 Abuse limits and headers**
- [x] S-11: icons `limit` capped at 100 (index and search); the 495 KB icon file is parsed once and cached by file version instead of once per icon
- [x] S-11: public API rate limit, 300 requests a minute per visitor (`throttleApi`)
- [x] S-11: icon sync and check-and-sync are Super Admin only
- [x] M-03: `SecurityHeaders` middleware on every response:
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy`
  - `Permissions-Policy`
  - HSTS in production over HTTPS
  - `X-Powered-By` removed
- [x] M-04: guests receive only public route names (`config/ziggy.php` "public" group, used by `@routes` and the Inertia prop); signed-in users keep the full list
- [x] Extra fix: the staff edit button checked the role slug as "Super Admin" (never matched); now `super-admin`
- [x] Removed `public/.DS_Store` from the repository on this branch and ignored `.DS_Store`
- [x] Tests: S-11, M-03, M-04 known-defect tests enabled (all 25 known-defect tests now on and passing); 5 new tests in `AbuseLimitsTest`
- [x] Checked on the running site:
  - security headers present and no `X-Powered-By`
  - 0 admin route names on guest pages
  - icon page size capped at 100
  - API rate-limit header present
  - admin dashboard still loads with the full route list

### Phase 1: Reliability

- [x] 1.1 `.gitlab-ci.yml`:
  - blocking jobs: Pest tests and the production build
  - report-only jobs: route names, TypeScript, ESLint (no `--fix`) and Pint, until the existing backlog is cleared
  - not yet run on GitLab: no runner was available here, so the first pipeline will confirm the image setup
- [x] 1.1 `php artisan app:check-route-names` lists every unknown `route()` name with file and line (31 call sites, fixed in 1.2)
- [x] 1.1 Casing: `UploadMediaModal` imports `ui/modal` (0 casing errors; `forceConsistentCasingInFileNames` was already on)
- [x] 1.1 The 12 outdated tests updated (admin URLs, profile fields, an existing route, rank-based hierarchy): **full suite 206 passed, 0 failed**
- [x] 1.1 The 54 scratch scripts moved from `tests/` to `scripts/legacy-tests/`, and 3 stale `.bak` tests removed (on the `phase-0-hardening` branch; the shared folder keeps its copies until that branch is merged)
- [ ] 1.1 The `.github/workflows` files are left in place (they don't run on GitLab); delete them if GitHub isn't used
- [x] 1.2 Invalid route names fixed:
  - LanguageFiles index: create, edit and delete
  - Content Manager types table: create, delete and save fields
  - Backup delete
  - Font conversion status
- [x] 1.2 `LanguageFiles/Create` crash fixed (it listed an undefined `languages`; `router` wasn't imported)
- [x] 1.2 "Edit content type" links and dashboard quick links ("Add Category", "Add Content Type") now open working screens instead of missing pages
- [x] 1.2 Media Settings "Reset to Defaults" button removed (there was no server action behind it)
- [x] 1.2 Unreachable code removed on the branch:
  - the UserAccount pages, their Vue copies and `UserAccountController` (no routes; 2FA and sessions depended on packages that aren't installed)
  - the Navigation page and its unrouted controller method
  - the Appearance/Templates stub
- [x] 1.2 `app:check-route-names` skips commented-out code. With the other session's sidebar and Settings fixes, no unknown route names remain.
- [ ] 1.2 Still rendering missing pages, each needing a new screen or a route change in `routes/web.php` (which the other session is editing):
  - global Categories and Tags
  - ContentTypes Create, Edit and LayoutEdit (direct URLs only; the builder screen covers create and edit)
  - Languages Create, Edit and Show
  - Translations Edit and Show
  - ContentManager Categories and Tags Create and Edit
  - `Auth/ChangePassword`
  - PageBuilderContent Create, Edit and Show (retire in 3.7)
- [ ] 1.2 Backup creation still calls `backup:run`, which isn't installed (decision F8 / milestone 1.9)
- [ ] 1.2 Frontend changes reach the browser after the next asset build (not rebuilt here, to avoid mixing in the other session's work)
- [x] 1.3 `App\Services\EntryPublishing` used by create, update, publish toggle and bulk actions:
  - `first_published_at` is set once
  - `published_at` is kept through unpublish and republish
  - saving as draft or archived never erases dates
- [x] 1.3 The editor's "Published At" date is saved for users who can publish (back-date, or schedule with a future date); other users can't change it, and the field is disabled for them
- [x] 1.3 Archived status:
  - status option in the editor
  - Archive bulk action
  - archived entries are hidden from the site
- [x] 1.3 Migration `2026_11_01_170000` adds `first_published_at` to every content table and fills it for published entries; new tables get it too
- [x] 1.3 Tests: 6 in `PublishingDatesTest`; checked on the running site (a back-dated entry kept its dates through unpublish and republish; temporary entry removed)
- [x] 1.4 Schedule in `routes/console.php`:
  - queued jobs run every minute in short batches (`queue:work --stop-when-empty --max-time=50`), because shared hosting has no always-on worker
  - expired password resets are cleared daily
  - failed jobs older than 30 days are pruned
- [x] 1.4 Scheduled publishing needs no task: future-dated entries stay hidden until their time
- [x] 1.4 Test: `ScheduleTest`
- [ ] 1.4 **Owner action:** add the cron entry on Hostinger (hPanel › Advanced › Cron Jobs): `* * * * * cd /path/to/site && php artisan schedule:run`. Until then queued work never runs (2 jobs are waiting locally right now).
- [ ] 1.4 Retention for audit log, login history and AI activity: owner decision (how long to keep), then a pruning task
- [-] 1.5 SEO head, real 404s, sitemap clean-up: delivered by `mdfiles/seo-plan/`
- [x] 1.6 Public bundle: editor, charts and drag-and-drop no longer load on public pages (`vite.config.ts` names only the React chunk; the chat widget loads lazily). Gzipped JS on a scratch build:
  - entry 657 → 120 KB
  - home 740 → 231 KB (target was 250 KB or less)
  - blog article 811 → 333 KB
  - checked in the browser: home page and the entry editor both run without errors
- [x] 1.6 Settings cache, and no repeated `Schema::has*` checks per request (M-13):
  - `GlobalSetting::allSettings()` caches every setting as one map; saving a setting or running migrations clears it
  - `App\Services\TableSchema` reads a table's columns once per request; used by the public pages, sitemap, visibility checks and dashboard counts
  - the schema checks in `HandleInertiaRequests` are removed (the columns always exist)
  - local query counts: home 49 → 29, dashboard 62 → 48
  - test: `SettingsCacheTest`
- [x] 1.6 Presenter batching (M-14): a listing page's translations load in one query; fields and languages once per request. Test: `PresenterBatchingTest`
- [x] 1.6 Blog filters and author name (M-15):
  - category, tag and date filters run in SQL before paging (they used to filter only the current page, on a column that doesn't exist)
  - categories and tags come from the real taxonomy tables; the filter list shows counts
  - History honours its category and tag filters
  - the author is the user who created the entry, not always "Admin"; entries without one show under the site name; author links use the server's slug
  - test: `BlogListingTest`
- [x] 1.6 Sitemap cache (M-18): both sitemaps cached 30 minutes per host, only URL columns read; author page capped at 100 entries
- [ ] 1.6 Frontend changes (lazy chat widget, author links) reach the browser after the next asset build
- [ ] 1.7 Author UX quick wins (unsaved-changes guard, toasts, plain labels, "New article")
- [ ] 1.8 Remaining validation and security (M-05, M-06, M-07 rest, M-11, M-12, M-24, M-25, M-29)
- [ ] 1.9 Backup decision implemented
- [ ] 1.10 Database Updates hardening (N-02)

### Phase 2: Roles and permissions 2.0

- [ ] 2.1 Permission registry and cached `AccessService`
- [ ] 2.2 Policies for entries, media, users, roles, taxonomy, comments, settings
- [ ] 2.3 Module allocation (role and user)
- [ ] 2.4 Legacy-to-new permission migration
- [ ] 2.5 Permission matrix, allocation and effective-permission preview UI
- [ ] 2.6 Access-matrix and escalation tests

### Phase 3: Content model, revisions and workflow

- [ ] 3.1 New tables and models
- [ ] 3.2 Entry, publishing, revision, localisation and schema services
- [ ] 3.3 Migration command and 301 map
- [ ] 3.4 Admin adapter, workflow actions, revisions panel
- [ ] 3.5 Public adapter (unified resolver, presenter)
- [ ] 3.6 Soak period and legacy table archive
- [ ] 3.7 Retire dead modules (after approval)

### Phase 4: Editor, author experience and media

- [ ] 4.1 Tiptap editor core
- [ ] 4.2 Footnotes, citations, callouts, internal links
- [ ] 4.3 Autosave, locking, preview, word count, templates
- [ ] 4.4 Media library upgrade
- [ ] 4.5 DataTable, role dashboards, command palette
- [ ] 4.6 RTL logical properties, single direction provider, accessibility pass
- [ ] 4.7 Library clean-up

### Phase 5: Multilingual, SEO and search

- [ ] 5.1 Locale-prefixed routing and per-language slugs
- [ ] 5.2 Translation status, review and fallback policy
- [ ] 5.3 Localised SEO, hreflang, structured data, redirect manager
- [ ] 5.4 Search across languages
- [ ] 5.5 Guest page caching

### Phase 6: Research, analytics and AI

- [ ] To be scoped after Phase 3

---

## 0. Overview

```
Phase 0  Stabilise & secure (corrective)            ──┐
Phase 1  Reliability & quick UX/SEO wins (corrective) ─┤──▶ Phase 2  RBAC 2.0 + module allocation
                                                       │            │
                                                       │            ▼
                                                       └──▶ Phase 3  Content model + revisions + workflow
                                                                     │
                                                    ┌────────────────┼──────────────────┐
                                                    ▼                ▼                  ▼
                                    Phase 4 Editor/author UX/media   Phase 5 Multilingual/SEO/search
                                                    └────────┬───────┘
                                                             ▼
                                              Phase 6 Research features, analytics, AI (P3)
```

| Phase | Type | Priority | Effort | Uncertainty | Depends on |
|---|---|---|---|---|---|
| 0: Stabilise and secure | Corrective maintenance | P0 | 8.5–12.5 d | ±30% | — |
| 1: Reliability and quick wins | Corrective maintenance | P1 | 8–12 d | ±30% | 0 |
| 2: RBAC 2.0 and module allocation | Feature (security-critical) | P1 | 10–15 d | ±35% | 0 (decision F2) |
| 3: Content model, revisions, workflow | Feature / re-architecture | P1–P2 | 20–30 d | ±40% | 2 (decision F1) |
| 4: Editor, author UX, media | Feature | P2 | 20–25 d | ±35% | 3 (decision F3) |
| 5: Multilingual, SEO, search | Feature | P2 | 10–15 d | ±40% | 3 (decision F5) |
| 6: Research, analytics, AI | Enhancement | P3 | Scoped later | — | 3–5 |

**Rough total for Phases 0–5:** 76–109 engineer-days.

**Priority adjustments made from audit evidence:**
- **Security items were promoted to P0:** chat exposure, deleted-content leaks, data-loss defects, and the media signing bug.
- **The content model redesign was promoted from P2 to P1:** it is the root cause of several Critical defects, and it is cheapest to change now that production holds almost no content.
- **AI was kept at P3.**

---

## Global practices (all phases)

- **Branching:** feature branch per milestone, then merge request into `main`. Nothing is deployed without owner approval.
- **CI on GitLab** (set up in Phase 1, milestone 1.1): Pint (check), `tsc`, ESLint (no fix), route-name check, Pest (SQLite), Linux build, `composer audit`, `npm audit`.
- **Data preservation:**
  - Take a database and storage backup before any migration that touches data, and test-restore it on staging.
  - Migrations are reversible where possible.
  - Data migrations ship with a dry-run mode and a report.
- **Rollback:**
  - Code: `git revert` of the merge request.
  - Schema: a down-migration, or restore from backup.
  - Large behaviour changes: behind feature flags (`config/cms.php`).
- **Staging:**
  - Verify the Hostinger staging environment, or provision one.
  - Every phase is accepted on staging before production.

---

## Phase 0: Stabilise and secure

**Business objective:** stop data loss, close confirmed vulnerabilities, and make sure published content is exactly what editors intend.

**Issues resolved:**

| Group | Issues |
|---|---|
| Critical | S-01 (interim), S-02, S-03, S-04, D-01, D-02, D-03, B-01 |
| Security (High) | S-05, S-06, S-07, S-08, S-09, S-10, S-11 |
| Data integrity | D-05, D-06 |
| Medium / Low | M-03, M-04, M-26 (the `.DS_Store` part only) |

### Milestones

| # | Milestone | Issues | Files / areas likely to change | Migration | Effort |
|---|---|---|---|---|---|
| 0.1 | Safety net: tests for the content lifecycle as it stands today (characterisation tests), and a role fixture factory | Q-01 (partial) | `tests/Feature/Content/*`, factories | — | 1.5 d |
| 0.2 | Content-type data safety: `SYSTEM_COLUMNS`, block `api_id` rename, block system-type delete, reserved names, atomic type creation, repair missing columns, delete `ContentTypeService` | D-01, D-02, D-03, D-05, D-06 | `app/Models/ContentType.php`, `ContentTypeController.php`, `app/Services/ContentTypeService.php` | Repair migration (adds columns if missing; reversible) | 1.5 d |
| 0.3 | Public visibility: `PublicEntryQuery` used by detail, listing, home, API and sitemap; fix the `orWhere` grouping; API column allow-list | S-04, M-07 (partial) | `FrontendController.php`, `ContentApiController.php`, `SitemapController.php`, new `app/Support/PublicEntryQuery.php` | — | 1 d |
| 0.4 | Media signing fix (sign media fields only) and upload hardening (MIME validation, re-encode, Content-Type map, sandbox CSP, deny on empty allow-list) | B-01, S-08 | `ContentManagerFrontendPresenter.php`, `Media.php`, `MediaController.php`, `ProtectedStorageService.php` | — | 1.5 d |
| 0.5 | Interim content authorization: `ContentEntryPolicy` (create, update own or all, publish, delete, restore, force-delete) from existing slugs plus `created_by`; enforce on every `collection*`, `single*`, bulk and page-builder action; force drafts for non-publishers; **update `RolePermissionSeeder` defaults to match, with a seeder-matrix test** (N-01) | S-01, N-01 | `ContentManagerController.php`, `PageBuilderContentController.php`, new `app/Policies/ContentEntryPolicy.php`, `database/seeders/RolePermissionSeeder.php` | — | 2.5 d |
| 0.6 | User and role safety: `isSuperAdmin()` plus `Gate::before` (**including `SystemUpdateController` and `DashboardController`**); remove the gate redefinitions; `UserPolicy` (rank); guard `store`, `update`, `suspend`, `removeUser`; `exists:cms_roles`; idempotent `assignRole`; de-duplicate `user_roles` | S-02, S-05, S-06, S-07 | `User.php`, `UserController.php`, `CmsRoleController.php`, `TeamController.php`, `AuthorizationServiceProvider.php`, `SystemUpdateController.php`, `DashboardController.php` | De-dup plus generated `team_key` unique (reversible) | 1.5 d |
| 0.7 | Chat token ownership; reject `sender_type=admin` on the public API; generic errors | S-03 | `Api/ChatController.php`, `ChatWidget` | Add `conversation_token_hash` column | 1 d |
| 0.8 | Secrets hygiene: audit exclusions plus purge, `$hidden` 2FA columns, masked AI keys, `/api/user` approval check | S-09, S-10 | `config/audit.php`, `User.php`, `GlobalSetting.php`, `AIProviderSettingsController.php`, `routes/api.php` | Data purge of audit rows (backup first) | 0.5 d |
| 0.9 | Abuse limits and headers: icons cap and cache, `throttleApi`, security headers middleware, Ziggy guest filter, remove `public/.DS_Store` | S-11, M-03, M-04 | `IconController.php`, `IconRenderService.php`, `bootstrap/app.php`, new middleware, `config/ziggy.php` | — | 1 d |

**Progress:**

| Milestone | Status | Notes |
|---|---|---|
| 0.1 | Done (31 Oct, not committed) | See the details below |
| 0.2 | Done (31 Oct, not committed) | D-01, D-02, D-03, D-05, D-06 fixed; see the details below. D-04 (MySQL `MODIFY` on every save) is still open. |
| 0.3 | Done (31 Oct, not committed) | S-04 fixed; see the progress checklist |
| 0.4 | Done (31 Oct) | B-01 and S-08 fixed; see the progress checklist |
| 0.5 | Done (31 Oct) | S-01 and N-01 fixed; see the progress checklist |
| 0.6 | Done (31 Oct) | S-02, S-05, S-06, S-07 fixed; see the progress checklist |
| 0.7 | Done (31 Oct) | S-03 fixed; see the progress checklist |
| 0.8 | Done (31 Oct) | S-09 and S-10 fixed; see the progress checklist |
| 0.9 | Done (31 Oct) | S-11, M-03, M-04 fixed; **Phase 0 complete** |

**Milestone 0.2 details:**
- **One system-column list.** `ContentType::SYSTEM_COLUMNS` now includes `is_featured`, `view_count` and `comments_override`. Every new content table gets them, with indexes.
- **Removing or renaming a field never drops its column.** The column and its content stay hidden in the table. If the field was required, the column becomes optional, keeping its type and length (checked on MySQL), so new entries still save. Enum columns become plain text in that case.
- **Field key rules** (`ContentType::fieldKeyErrors`, used by create, update, field save and import):
  - Keys named after system columns are rejected for new fields. Existing ones, such as Posts' `slug` and `published_at`, are allowed to stay.
  - Duplicate keys are rejected.
  - Once entries exist, changing a field's key is refused with a message suggesting a display-name change instead.
- **Built-in types can't be deleted.** The model refuses (`deleting` returns false), and single and bulk delete show a message. A soft delete no longer drops the table; only a permanent delete does.
- **No type without a table.** Create, duplicate, bulk duplicate and import all use `createTableOrDiscard()`, which removes the new type again if its table can't be created. The bulk-duplicate `TypeError` is fixed.
- **Repair migration** `2026_11_01_120000_repair_content_type_tables`:
  - adds the missing system columns to existing tables;
  - creates the table for any type that never had one (the old Posts type);
  - is non-destructive and safe to run again.
- **Removed:** the unused `App\Services\ContentTypeService`.
- **Tests:**
  - `tests/Feature/Content/ContentTypeSafetyTest.php`: 11 new tests.
  - Five known-defect tests (D-01, D-02, D-03, D-05, D-06) are now enabled and passing.
- **Local MySQL check:** the repair migration was applied locally. A protected delete and a reserved field key were refused by the running app through your signed-in session.

**Milestone 0.1 details:**
- **Shared helper** `tests/Concerns/InteractsWithCms.php`: role fixtures, content entries, and the `knownDefect()` switch.
- **Characterisation tests (all passing):**
  - `tests/Feature/Content/ContentLifecycleTest.php`: 18 tests.
  - `tests/Feature/Content/PublicVisibilityTest.php`: 8 tests.
- **Known-defect tests** in `tests/Feature/KnownDefectsTest.php`: 25 tests, one or more per Phase 0 issue, skipped by default.
  - With `RUN_KNOWN_DEFECTS=1`, each was confirmed to fail for its documented reason.
  - Each milestone removes the `knownDefect()` calls for the issues it fixes.
- **Existing suite:** 18 tests that were already failing (from June 2025) remain:
  - **Stale:** 16, mostly outdated URLs such as `/settings/profile` and `/dashboard`, login redirect targets, and a removed `level` attribute.
  - **Caused by S-07:** 2 in `RolePermissionSystemTest`, where the first user created gets the `id === 1` bypass. These should pass after milestone 0.6.

**Dependencies:** none external. 0.1 comes first. 0.6 should precede 0.5's final tests, because both use the Super Admin check.

**Quick wins** (safe, with high benefit relative to effort; do them first after approval):
- 0.2's `SYSTEM_COLUMNS` and system-type delete guard
- 0.3's visibility scope
- 0.7's chat token
- 0.9's icon cap
- 0.6's `exists:cms_roles` fix

These are listed because they remove the largest risks, not merely because they are small.

**Technical risks:**

| Risk | Mitigation |
|---|---|
| Authorization changes block legitimate work | Role-by-action test matrix; owner reviews the interim matrix |
| De-duplication migration removes the wrong row | Keeps the oldest row per (user, role, team); dry-run report first |
| Upload hardening rejects some legitimate files | Report on existing media types first |

**Data preservation:**
- Full backup before 0.2, 0.6 and 0.8.
- 0.8 audit purge: export the affected rows to an encrypted archive before deleting, or redact the values in place (owner choice).

**Testing plan:**
- Pest feature tests for every issue's verification step (see the register).
- Run the full suite in CI.
- Manual smoke test on staging, per role:
  - Contributor creates a draft and cannot publish.
  - Author edits only their own entries.
  - Editor publishes.
  - Admin cannot edit the Super Admin.

**Rollback:**
- Each milestone is a separate merge request and can be reverted independently.
- The 0.6 and 0.7 migrations have down methods.

**Acceptance criteria:**
- All Phase 0 issue verifications pass.
- Contributors and Authors cannot publish or delete others' content, including by crafted request.
- Trashed and future entries return 404 on all public paths.
- Saving fields preserves all data.
- System types cannot be deleted.
- Chat lookup without a token is rejected.
- Uploads of disguised HTML are rejected.
- Security headers are present.
- No duplicate `user_roles` rows.

**Required approvals:**
- the Phase 0 scope
- the interim role-to-action matrix (a table is presented before 0.5 is merged)
- the audit purge method
- the staging environment

---

## Phase 1: Reliability and quick UX/SEO wins

**Business objective:** a working admin and correct publishing behaviour, with search engines and social networks seeing the content.

**Issues resolved:**

| Group | Issues |
|---|---|
| Reliability | U-01, U-02, L-01, L-02, Q-01 |
| UX | U-03 (guard only), M-21 |
| SEO and performance | SEO-01, P-01, M-13, M-14, M-15, M-18 |
| Validation and security | M-05, M-06, M-07, M-10, M-11, M-12, M-24, M-25, M-29 |
| Backups | Backup decision |

| # | Milestone | Effort |
|---|---|---|
| 1.1 | GitLab CI pipeline; route-name checker script; `forceConsistentCasingInFileNames`; fix the casing import | 1.5 d |
| 1.2 | Broken screens: implement or remove the missing pages (Categories, Tags, ContentTypes Create/Edit, Languages, Translations, PageBuilderContent, ChangePassword); fix the 43 route names; fix the `LanguageFiles/Create` crash; dashboard quick links | 3 d |
| 1.3 | `PublishingService`: `first_published_at`, effective `published_at`, honour the override (permission-gated), toggle/bulk consistency; Archive status | 1.5 d |
| 1.4 | Scheduler: publish-scheduled command, pruning, sitemap warm-up; Hostinger cron for `schedule:run` and the queue (verify the hosting capability) | 1 d |
| 1.5 | **Delivered by `mdfiles/seo-plan/` Phase 1** (readiness gate, then: server-rendered head, real 404s, sitemap clean-up, hreflang codes). This roadmap only depends on it: Phase 5 multilingual needs it first. | (see SEO plan) |
| 1.6 | Performance: narrow `manualChunks` so the editor, charts and drag-and-drop stay out of public pages (the icon chunk is already split); settings cache; remove `Schema::has*` from requests; batch the presenter; fix the blog filters and author name; cache the sitemap | 1.5 d |
| 1.7 | Author UX quick wins: unsaved-changes guard; global flash/toast; replace `alert()`/`confirm()`; plain-language sidebar; hide technical controls from non-admins; "New article" | 1.5 d |
| 1.8 | Remaining validation and security: comments target validation, API bounds, translations on create, private chat channels, coming-soon hash, queued magic-link mail, ffmpeg protocol whitelist, AI SSRF per-request checks | 2 d |
| 1.9 | Backup decision implemented: install `spatie/laravel-backup` (with an off-site target), or remove the module and rely on Hostinger backups (documented) | 0.5–1 d |
| 1.10 | Database Updates hardening (N-02): require a backup newer than N minutes, or take one, before "Run updates" and reset seeders; write an audit entry (actor, migrations or seeder, result); show generic error text with details in the log; mark reset seeders "Super Admin only, after backup" | 1 d |

**Database migrations:** `first_published_at` (backfilled from `published_at`), Archive status usage. All reversible.

**Risks:**
- Hostinger may not allow a persistent queue worker; mitigated with a cron-driven `queue:work --stop-when-empty`.
- Bundle changes can break lazy pages; a build smoke test covers every page.

**Testing:**
- Lighthouse CI on 3 public URLs.
- `curl` assertions on the server-rendered head.
- Scheduler test with time travel.
- The route checker in CI.

**Rollback:** per-milestone merge request revert. SEO head rendering is behind a flag initially.

**Acceptance criteria:**
- 0 invalid route names; every admin GET route renders.
- Linux build green.
- Raw HTML of the home and article pages contains a title, description, canonical, OG tags and JSON-LD.
- Sitemap contains only published entries and pages.
- Public homepage JS ≤250 KB compressed.
- Publishing dates are preserved across unpublish and republish.
- Scheduled entries go live within 1–5 minutes (depending on cron granularity).
- Navigating away from a dirty editor asks for confirmation.

**Approvals:**
- the backup approach
- removal of dummy pages
- the hosting cron and queue setup

---

## Phase 2: RBAC 2.0 and module allocation

**Business objective:** administrators control precisely who can do what in which module, enforced on the server, and can see each user's effective access.

**Scope:** [ROLES_AND_PERMISSIONS_PLAN](ROLES_AND_PERMISSIONS_PLAN.md) §3–§10.

| # | Milestone | Effort |
|---|---|---|
| 2.1 | Permission registry (modules × actions), `AccessService` with a versioned cache, new slugs seeded alongside the legacy ones | 2 d |
| 2.2 | Policies for entries (replacing the interim one), media, users, roles, taxonomy, comments, settings; `visibleTo()` scopes | 3 d |
| 2.3 | `module_allocations` (role and user), conversion of JSON `content_type_permissions`; allocation-aware sidebar | 2 d |
| 2.4 | Legacy → new slug data migration; one role per user after owner review; feature flag between resolvers | 1.5 d |
| 2.5 | UI: permission matrix, allocation tab, user access tab with exceptions, effective-permission preview, access change log; remove the free-form Permissions CRUD | 4 d |
| 2.6 | Generated access-matrix test (role × route × action); escalation tests; CI grep for forbidden patterns | 1.5 d |

**Database migrations:**
- `permissions.module`, `permissions.action`
- `module_allocations`
- data migrations, with a dry-run report

**Risks:**
- Lockouts.
- Mis-mapped legacy users.

**Mitigations:**
- Run the new and legacy resolvers in parallel ("shadow mode") logging disagreements for one week before switching.
- Super Admin unaffected (`Gate::before`).

**Rollback:** flip the resolver flag; the down-migration keeps the legacy tables intact.

**Acceptance criteria:**
- 100% of access-matrix tests pass.
- The preview matches the server decisions.
- Section Editor (Culture) cannot see or reach History by any route.
- Access changes are audited.
- No `id === 1` or role-name checks remain.

**Approvals:**
- decision F2 (extend vs Spatie)
- the final role list and matrix
- the registration default role
- the edit-after-publish policy

---

## Phase 3: Content model, revisions and workflow

**Business objective:** reliable, auditable content storage with professional editorial workflow and no runtime database restructuring.

**Scope:** [DATABASE_AND_ARCHITECTURE_PLAN](DATABASE_AND_ARCHITECTURE_PLAN.md) §3–§6, Option A (decision F1). If Option B is chosen instead, the milestones change (schema-change service, per-table models); re-estimate at about 12–16 days.

| # | Milestone | Effort |
|---|---|---|
| 3.1 | New tables (entries, localizations, revisions, terms, entry_terms, media_usages, transitions, assignments, entry_comments) and Eloquent models, scopes, policies | 4 d |
| 3.2 | Services: `EntryService`, `PublishingService` v2 (state machine), `RevisionService`, `LocalizationService`, `SchemaService` (field changes as data transforms, queued, with dry-run) | 6 d |
| 3.3 | Migration command `cms:migrate-entries` (dry-run, report, idempotent); 301 map generator | 3 d |
| 3.4 | Admin adapter: the existing ContentManager pages read and write the new model (no editor rewrite yet); workflow actions and review queue UI; revisions panel (list, compare, restore) | 6 d |
| 3.5 | Public adapter: unified resolver route, `EntryPresenter`, curated section pages as configured listings | 4 d |
| 3.6 | Soak behind the flag; verification report; archive the legacy tables (rename) | 2 d plus soak |
| 3.7 | Retire dead modules after approval: `dynamic_contents`/ContentManager model, page builder, templates, `blog_posts`, Examples/Dev/Documentation | 1.5 d |

**Database migrations:** large, all additive until 3.6. The legacy tables are renamed, not dropped, until a later owner-approved cleanup.

**Risks:**
- Scope creep into the editor; keep the Phase 4 work out of this phase.
- JSON query performance; load-test with 50k synthetic entries.
- URL changes; the 301 map is verified against the old sitemap and server logs.

**Data preservation:**
- Backup before 3.3.
- Count and field-diff verification.
- Legacy tables retained.

**Rollback:** flag back to the legacy storage during the soak period (writes are dual-written during the soak, or the soak is read-only; decide at the design review).

**Acceptance criteria:**
- No DDL is executed by any admin action.
- Every save creates a revision, and restore works.
- Workflow transitions are enforced per permission.
- Deletion cleans up all dependants.
- Migrated counts match exactly.
- All old URLs 301 to new ones or resolve.
- p95 public entry query under 50 ms at 50k entries (local benchmark).

**Approvals:**
- decision F1
- workflow states per content type
- legacy-table retention period
- modules to retire

---

## Phase 4: Editor, author experience and media

**Business objective:** a non-technical author can write, illustrate, cite and submit an article without help, and never loses work.

**Scope:** [UI_UX_MODERNIZATION_PLAN](UI_UX_MODERNIZATION_PLAN.md) §4–§12.

| # | Milestone | Effort |
|---|---|---|
| 4.1 | Tiptap editor core (blocks, slash menu, drag handles, links, tables, embeds allow-list); JSON + HTML + plain-text storage; Markdown → JSON conversion | 5 d |
| 4.2 | Research nodes: footnotes, citations (CSL via `sources`, minimal source manager), callouts; internal link picker | 4 d |
| 4.3 | Autosave, lock and conflict handling, live preview, word count and reading time, outline, distraction-free mode, writing templates | 4 d |
| 4.4 | Media library upgrade: required alt, credit and licence; WebP variants plus `srcset`; usage tracking; safe delete; duplicate detection; single upload component | 4 d |
| 4.5 | DataTable standardisation, role dashboards, command palette, keyboard shortcuts | 3 d |
| 4.6 | RTL logical-property migration, single direction provider, Naskh UI font, admin string extraction (priority screens), accessibility pass (axe) | 4 d |
| 4.7 | Library clean-up: remove MDXEditor, sweetalert2, react-hot-toast, dayjs, FilePond or Dropzone (keep one), toastr, duplicate tables, modals and canvases | 1 d |

**Risks:**
- Tiptap version or licence; MIT core only, and pin versions at least 2 weeks old.
- RTL regressions; visual checks in sd/ur/en.

**Testing:**
- Playwright end-to-end tests: author creates, submits; editor approves, publishes.
- axe scans.
- Moderated usability sessions with 3–5 authors.

**Acceptance criteria:**
- Usability: at least 4 of 5 authors complete "write, illustrate, cite, submit" unaided.
- Zero lost-work scenarios in tests (refresh, navigate, two editors).
- axe: 0 serious violations on the editor, list, media and roles screens.
- Public JS unchanged by the editor (the budget holds).

**Approvals:**
- decision F3
- the required media metadata policy (is credit mandatory?)
- the citation style (for example Chicago author-date)

---

## Phase 5: Multilingual, SEO and search

**Business objective:** Sindhi, Urdu and English readers find and share content in their language.

| # | Milestone | Effort |
|---|---|---|
| 5.1 | Locale-prefixed routing (per decision F5), per-language slugs, language switcher preserving the path, 301s from `?lang=` | 4 d |
| 5.2 | Per-language translation status and review; explicit fallback policy per type; translation queue UI; in-editor AI translation suggestions (labelled, review required) | 4 d |
| 5.3 | Localised SEO (meta per language), hreflang to published localisations only, structured data per type (Article, Place, Person, Event, BreadcrumbList), redirect manager | 3 d |
| 5.4 | Search: MySQL FULLTEXT (ngram) over localisations, results page, admin global search; or Scout + Meilisearch if hosting permits | 2.5 d |
| 5.5 | Guest page caching (Cache-Control / edge) now that URLs are locale-stable | 1 d |

**Acceptance criteria:**
- Every published localisation has its own indexable URL.
- hreflang validates.
- Search returns Sindhi and Urdu results for native-script queries.
- TTFB for cached guest pages ≤200 ms.

**Approvals:**
- the URL scheme
- the slug policy (Unicode vs transliterated)
- the fallback policy
- the search technology

---

## Phase 6: Research features, analytics and AI (P3)

To be scoped after Phase 3, once the model is in place:
- Timelines: events and eras, with BCE support.
- Maps of places (Leaflet with OpenStreetMap tiles; no paid API needed).
- Relationship graphs between people, places and events.
- Curated collections.
- A bibliography manager.
- Broken-link checker and internal-link suggestions.
- Author and content analytics (privacy-respecting; server-side counts or Plausible/Umami).
- Optional AI assistance under the guardrails in [CMS_FEATURE_GAP_ANALYSIS §10](CMS_FEATURE_GAP_ANALYSIS.md).

---

## Decision log (to be completed by the project owner)

| # | Decision | Options | Recommendation | Needed before | Owner decision |
|---|---|---|---|---|---|
| F1 | Content storage model | A shared entries / B harden per-type tables | A | Phase 3 | |
| F2 | RBAC implementation | Extend current / Spatie | Extend current | Phase 2 | |
| F3 | Editor | Tiptap / Lexical / keep MDXEditor | Tiptap | Phase 4 | |
| F4 | SEO rendering | Blade head tags / Node SSR | Blade head tags (SSR optional later) | Phase 1 | |
| F5 | URL scheme | sd at root + /en, /ur / all prefixed | sd at root | Phase 5 | |
| F6 | Self-registration | Keep (default role?) / invitation-only | Invitation-only, or keep with no role until approval | Phase 0/1 | |
| F7 | Retire modules | Page builder, Templates, Teams, Chat, Dev/Docs pages | Retire page builder, templates and dev pages; decide Teams and Chat | Phase 3 | |
| F8 | Backups | spatie/laravel-backup / host backups | Install, with an off-site target | Phase 1 | |
| F9 | Hosting capabilities | Confirm cron, queue worker, Node, SSH on Hostinger. Known (31 Oct): the document root is the project root (root `.htaccess` routes into `public/`); updates are designed to run without shell access. | — | Phase 1 | |
| F10 | Audit purge method | Delete / redact | Redact | Phase 0 | |
| F11 | SEO plan ownership | `mdfiles/seo-plan/` is authoritative for SEO / or merge it into this roadmap | `mdfiles/seo-plan/` is authoritative; this roadmap references it | Phase 1 | |

---

## Information needed from production (read-only, before Phase 3)

1. Entry counts per content type and status (including drafts).
2. Content types without tables (D-05).
3. `SELECT COUNT(*) FROM audits WHERE … LIKE '%password%'` (S-09).
4. `media_settings.protect_media_storage` value (B-01).
5. `SHOW INDEX` on content tables (D-04).
6. Production `.env` values for `APP_ENV`, `APP_DEBUG`, `SESSION_ENCRYPT`, `SESSION_SECURE_COOKIE` and `QUEUE_CONNECTION` (values only, no secrets).
7. Hostinger plan details: cron, SSH, Node, persistent processes, staging availability.
