# TheSindh CMS: progress tracker

One place to see what is finished, what is next and what is waiting on someone. Every step of the plan in [`audit/IMPLEMENTATION_ROADMAP.md`](audit/IMPLEMENTATION_ROADMAP.md) has one row here.

**Last updated:** 2 Nov 2026, owner decisions recorded; two reported bugs fixed

## How to read it

| Status | Meaning |
|---|---|
| ✅ Done | Finished, tested and committed |
| 🔄 In progress | Being worked on now |
| ⬜ To do | Not started |
| ⏸️ Owner | Waiting on a decision or action from the owner |
| 🚧 Blocked | Waiting on something else (named in the notes) |
| ➖ Not doing | Dropped or moved elsewhere (reason in the notes) |

- **Issues** are IDs from [`audit/ISSUES_AND_ROOT_CAUSES.md`](audit/ISSUES_AND_ROOT_CAUSES.md). Its status table holds more detail per issue. "UI plan" means the step comes from [`audit/UI_UX_MODERNIZATION_PLAN.md`](audit/UI_UX_MODERNIZATION_PLAN.md).
- **Commit** is the commit on branch `phase-0-hardening` that delivered the step.

## How to update it

1. When a step starts, set it to 🔄. When it is finished, set it to ✅ and fill in the commit and a short note on how it was checked.
2. Update this file in the same commit as the work, then refresh the summary table and "Now and next".
3. New work gets a new row in the right milestone; nothing is deleted. A dropped step becomes ➖ with the reason.
4. Add a line to the change log at the bottom.

## Summary

| Phase | Done | Open | Not doing | Total | Progress |
|---|---|---|---|---|---|
| 0. Stabilise and secure | 41 | 0 | 2 | 43 | 100% |
| 1. Reliability | 58 | 2 | 2 | 62 | 97% |
| 2. Roles and permissions 2.0 | 25 | 0 | 0 | 25 | 100% |
| 3. Content model, revisions, workflow | 17 | 2 | 0 | 19 | 89% |
| 4. Editor, author experience, media | 8 | 19 | 0 | 27 | 30% |
| 5. Multilingual, SEO, search | 0 | 5 | 0 | 5 | 0% |
| 6. Research, analytics, AI | 0 | 1 | 0 | 1 | 0% |
| **All** | **149** | **29** | **4** | **182** | **84%** |

"Open" is every step not ✅ or ➖ (to do, in progress, waiting on the owner, blocked). Progress is done ÷ (total − not doing). Phases 2–6 have one row per milestone for now; each is split into steps when it starts.

## Now and next

- **Just finished:** Phases 0–3 (all but owner actions: A1, A5, A9, and the Phase 3 live switch-over A10, A11)
- **Now:** Phase 4, editor, author experience and media
- **Then:** Phase 5, multilingual, SEO and search

## Where the work is

| Item | State |
|---|---|
| Branch | `phase-0-hardening` (list its commits with `git log main..phase-0-hardening`) |
| Merged into `main` | No |
| Deployed to production | No |
| Test suite | 365 passed, 0 failed |
| Frontend assets (`public/build`) | Rebuilt on the branch with every frontend change so far (see the latest "Rebuild frontend assets" commit) |

## Waiting on the owner

| # | What | Needed for | Status |
|---|---|---|---|
| A1 | Add the Hostinger cron entry `* * * * * cd /path/to/site && php artisan schedule:run` (hPanel › Advanced › Cron Jobs) | 1.4: queued jobs, housekeeping | ⏸️ Owner |
| A2 | How long to keep the audit log, login history and AI activity | 1.4: pruning task | ✅ Keep everything; Super Admin can review and delete from the admin panel (2 Nov) |
| A3 | Decide whether the `.github/workflows` files can be deleted (GitHub isn't used) | 1.1 | ✅ Delete (2 Nov) |
| A4 | Confirm the interim role matrix (Editor: any entry, Author: own, Contributor: own drafts) | 0.5, then Phase 2 | ✅ Kept (2 Nov) |
| A5 | Push `phase-0-hardening` to GitLab so the first CI pipeline runs (and to review or merge it) | 1.1.6 | ⏸️ Owner |
| A6 | Phase 2 role list | 2.1, 2.4 | ✅ Full recommended set: Super Admin, Admin, Managing Editor (was Editor), Section Editor, Reviewer, Author, Contributor, Translator, Researcher, Media Manager, SEO Manager, Viewer (Subscriber becomes Viewer) (3 Nov) |
| A7 | Users holding several roles | 2.4 | ✅ Keep each user's highest role; list the changes first (3 Nov) |
| A8 | Role pre-selected when approving a sign-up | 2.5 | ✅ Contributor (3 Nov) |
| A9 | Before the 2.4 migration runs (locally and on Hostinger), run `php artisan access:migrate --dry-run` and check who keeps which role; the list goes into this tracker | 2.4.2 | ⏸️ Owner. Local dry run (4 Nov): nobody holds more than one role, so nobody loses a role; Managing Editor and Viewer duplicates have 0 people; every role gets the new names of what it holds today. Note: Admin keeps `system.manage` (backups and database updates) because it holds `manage-backups` today; untick it on the Admin role if only Super Admins should have it. The migration has not been run locally yet |
| A10 | Phase 3 switch-over on the live site: take a backup; run `php artisan migrate`, then `php artisan cms:migrate-entries --dry-run`, `php artisan cms:migrate-entries` and `php artisan cms:verify-entries` (it must say "Everything matches"); then turn on "Content storage" in Settings › Integrations and system. Use the site normally for at least 2 weeks and sign off (turning the setting off goes back to the old tables) | 3.6.1 | ⏸️ Owner |
| A11 | How long to keep the old `content_*` tables (renamed `legacy_content_*`) after sign-off before they are dropped for good | 3.6.2 | ⏸️ Owner |
| F1 | Content storage model: shared entries (recommended) or harden per-type tables | Phase 3 | ✅ Shared entries (2 Nov) |
| F2 | Roles: extend the current system (recommended) or Spatie | Phase 2 | ✅ Extend current (2 Nov) |
| F3 | Editor: Tiptap (recommended), Lexical or keep MDXEditor | Phase 4 | ✅ Tiptap (2 Nov) |
| F4 | SEO rendering: Blade head tags (recommended) or Node SSR | 1.5 (SEO plan) | ✅ Blade head tags (2 Nov) |
| F5 | URL scheme: Sindhi at root plus `/en`, `/ur` (recommended), or all prefixed | Phase 5 | ✅ Sindhi at root plus `/en`, `/ur` (2 Nov) |
| F6 | Self-registration: invitation-only, or keep with no role until approval | 1.8 | ✅ Keep sign-up, no role until approved (2 Nov) |
| F7 | Retire page builder, templates, dev pages; decide Teams and Chat | 3.7 | ✅ Retire page builder, templates, dev pages; keep Teams and Chat (2 Nov) |
| F8 | Backups: install `spatie/laravel-backup` with an off-site target (recommended), or rely on host backups | 1.9, 1.10 | ✅ All three destinations: Google Drive, S3 and Hostinger (2 Nov) |
| F9 | Hosting capabilities: confirm cron, queue worker, Node and SSH on Hostinger | 1.4, 1.9 | ✅ Cron and SSH available (2 Nov) |
| F10 | Audit purge method | 0.8 | ✅ Redact (applied in 0.8) |
| F11 | SEO plan ownership: `mdfiles/seo-plan/` is authoritative | 1.5 | ✅ Applied (1.5 points to it) |

---

## Phase 0: Stabilise and secure

### 0.1 Safety net

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.1.1 | Shared test helper `tests/Concerns/InteractsWithCms.php` | Q-01 | ✅ Done | `28d59c96` | Role fixtures, entries, `knownDefect()` switch |
| 0.1.2 | Content lifecycle tests | Q-01 | ✅ Done | `28d59c96` | 18 tests |
| 0.1.3 | Public visibility tests | Q-01 | ✅ Done | `28d59c96` | 8 tests |
| 0.1.4 | Known-defect test for every Phase 0 issue | Q-01 | ✅ Done | `28d59c96` | 25 tests, all now enabled and passing |
| 0.1.5 | Update the outdated older tests | Q-01 | ➖ Not doing | | Moved to 1.1.4 |

### 0.2 Content-type data safety

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.2.1 | One system-column list; saving fields never drops columns | D-01 | ✅ Done | `28d59c96` | |
| 0.2.2 | Field key changes refused once entries exist; removed fields keep their content | D-02 | ✅ Done | `28d59c96` | |
| 0.2.3 | Built-in types can't be deleted; soft delete keeps the table | D-03 | ✅ Done | `28d59c96` | Model, single and bulk delete |
| 0.2.4 | Reserved and duplicate field keys rejected; type creation is atomic; bulk-duplicate crash fixed | D-05 | ✅ Done | `28d59c96` | Create, duplicate, bulk duplicate, import |
| 0.2.5 | New tables get every system column; repair migration for existing tables and the missing Posts table; unused `ContentTypeService` removed | D-06 | ✅ Done | `28d59c96` | `ContentTypeSafetyTest` (11), checked on local MySQL |
| 0.2.6 | Stop running `MODIFY` on every column | D-04 | ✅ Done | `cb450f38` | Field saves no longer redeclare existing columns (`ALTER … MODIFY` on every column, gated on `env()` so it also behaved differently with cached config): new fields get their column, existing ones are left alone. Checked on local MySQL with a temporary type: an image column kept its type, a required field over NULL rows saved fine, no ALTER on existing columns. Type changes need a data transform (3.2) |

### 0.3 Public visibility

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.3.1 | One shared rule `PublicEntryVisibility` (published, not trashed, date reached, author not hidden) | S-04 | ✅ Done | `28d59c96` | |
| 0.3.2 | Used by collection pages, blog, dynamic entries, home page, next/previous and related links, sitemaps, public API | S-04 | ✅ Done | `28d59c96` | Two older copies of the rule removed |
| 0.3.3 | Public API: fixed column list, `is_api_enabled` checked, sorting limited, paging bounds | S-04, M-07 | ✅ Done | `28d59c96` | |
| 0.3.4 | Unreachable API routes and slug lookup fixed | S-04 | ✅ Done | `28d59c96` | `PublicVisibilityTest` (11); checked with temporary live, trashed and scheduled entries |
| 0.3.5 | Admin relation pickers also offer scheduled entries, marked as scheduled; public pages still hide them | S-04 | ✅ Done | `6daa023d` | Relation endpoints return published entries including scheduled ones (`scheduled: true`), never drafts or trash; public pages still hide scheduled entries. Extra fix: the relation picker showed three hard-coded sample entries; it now loads and searches real entries (marked Published or Scheduled). Test added to `ApiInputBoundsTest` |

### 0.4 Media

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.4.1 | Article bodies keep their text; only embedded media URLs are re-signed | B-01 | ✅ Done | `3d53d5c1` | |
| 0.4.2 | Uploads need an allowed extension and matching contents; no uploads when the allow-list is empty | S-08 | ✅ Done | `3d53d5c1` | Media library, media API, personalisation |
| 0.4.3 | Media served with its extension's Content-Type and `nosniff` | S-08 | ✅ Done | `3d53d5c1` | `MediaSafetyTest` (6); disguised `.jpg` refused on the running site |
| 0.4.4 | Re-encode every uploaded image | S-08 | ➖ Not doing | | Lowers quality and isn't needed with the fixes above; EXIF/GPS stripping moves to 4.4 |

### 0.5 Content authorization

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.5.1 | `ContentEntryPolicy` (create, edit own/all, publish, delete, permanent delete, single pages, collection settings, taxonomy) | S-01 | ✅ Done | `364cd7d6` | |
| 0.5.2 | Enforced on every content action, including each entry of a bulk action | S-01 | ✅ Done | `364cd7d6` | |
| 0.5.3 | Non-publishers save drafts; duplicates become drafts owned by whoever copied them | S-01 | ✅ Done | `364cd7d6` | |
| 0.5.4 | Editor and list screens hide actions the user can't take | S-01 | ✅ Done | `364cd7d6` | Needs the asset build to show |
| 0.5.5 | Seeder defaults guarded by a test | N-01 | ✅ Done | `364cd7d6` | `ContentAuthorizationTest` (13) |
| 0.5.6 | List screen still shows Move to Trash on others' entries for authors (the server refuses it) | S-01 | ✅ Done | `a9c3c03f` | Done in 2.2.3: the list hides Edit, Move to Trash and Restore on entries the user may not change |
| 0.5.7 | Visual check as a Contributor | S-01 | ✅ Done | `14a887d9` | Checked by rendering the list, editor and create screens as the seeded Contributor: no publish or delete on the list, edit and delete only on their own draft. Found and fixed: the Create screen got no abilities, so it offered Publish; it now hides Publish and the Published status (the server already saved a draft) |

### 0.6 User and role safety

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.6.1 | One `isSuperAdmin()` check plus `Gate::before`; hidden `id === 1` bypass removed | S-07 | ✅ Done | `acfd0777` | User #1 now holds the role explicitly (migration) |
| 0.6.2 | Users can only manage lower-ranked users; the last Super Admin is protected | S-02 | ✅ Done | `acfd0777` | |
| 0.6.3 | Roles validated against `cms_roles`; no granting more than you hold | S-05 | ✅ Done | `acfd0777` | Also fixed the "Undefined array key team_id" crash |
| 0.6.4 | The same global role can't be stored twice | S-06 | ✅ Done | `acfd0777` | `UserRoleSafetyTest` (13) |
| 0.6.5 | `SystemUpdateController` still checks `id === 1` | S-07 | ✅ Done | `7540fc96` | `SystemUpdateController` now uses `isSuperAdmin()` |

### 0.7 Chat

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.7.1 | Each conversation has a private token in an httpOnly cookie (only its hash stored) | S-03 | ✅ Done | `6701fd68` | |
| 0.7.2 | Reading, writing and ending a chat need the token; an email alone gives nothing | S-03 | ✅ Done | `6701fd68` | `ChatOwnershipTest` (5); checked on the running site |
| 0.7.3 | A real-time server outage no longer breaks sending | S-03 | ✅ Done | `6701fd68` | |

### 0.8 Secrets hygiene

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.8.1 | Passwords, tokens and 2FA secrets never audited; secret settings redacted | S-09 | ✅ Done | `e44da9e8` | |
| 0.8.2 | Existing secrets in the audit log redacted by migration | S-09 | ✅ Done | `e44da9e8` | Decision F10 |
| 0.8.3 | 2FA fields hidden; AI key masked; `/api/user` needs an approved account | S-10 | ✅ Done | `e44da9e8` | `SecretsHygieneTest` (5) |

### 0.9 Abuse limits and headers

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 0.9.1 | Icon limits capped and the icon file parsed once; icon sync for Super Admin only | S-11 | ✅ Done | `dff9293a` | |
| 0.9.2 | Public API rate limit (300 a minute) | S-11 | ✅ Done | `dff9293a` | |
| 0.9.3 | Security headers on every response; `X-Powered-By` removed | M-03 | ✅ Done | `dff9293a` | |
| 0.9.4 | Visitors receive only public route names | M-04 | ✅ Done | `dff9293a` | `AbuseLimitsTest` (5); headers and routes checked on the running site |
| 0.9.5 | `public/.DS_Store` removed from the repository and ignored | M-26 | ✅ Done | `dff9293a` | On this branch |

## Phase 1: Reliability

### 1.1 CI and tests

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.1.1 | `.gitlab-ci.yml`: tests and build blocking; route names, TypeScript, ESLint, Pint report-only | Q-01 | ✅ Done | `b59c88f9` | Not run on GitLab yet (no runner here) |
| 1.1.2 | `php artisan app:check-route-names` | U-01 | ✅ Done | `b59c88f9` | |
| 1.1.3 | Casing import fixed | U-02 | ✅ Done | `b59c88f9` | |
| 1.1.4 | The 12 outdated tests updated | Q-01 | ✅ Done | `b59c88f9` | Suite green |
| 1.1.5 | 54 scratch scripts moved to `scripts/legacy-tests/`; stale `.bak` tests removed | Q-01 | ✅ Done | `b59c88f9` | |
| 1.1.6 | First pipeline run on GitLab | Q-01 | ⏸️ Owner |  | Needs the branch pushed to GitLab (owner action A5); the pipeline file is ready |
| 1.1.7 | Delete `.github/workflows` | Q-01 | ✅ Done | `63b0cb9d` | Decision A3 (2 Nov); removed on the branch, the shared folder keeps its copy until merge |

### 1.2 Broken screens

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.2.1 | Invalid route names fixed (LanguageFiles, Content Manager types, Backup, Fonts) | U-01 | ✅ Done | `857b8cc2` | No unknown route names remain |
| 1.2.2 | `LanguageFiles/Create` crash fixed | U-01 | ✅ Done | `857b8cc2` | |
| 1.2.3 | "Edit content type" and dashboard quick links open working screens | U-01 | ✅ Done | `857b8cc2` | |
| 1.2.4 | Media Settings "Reset to Defaults" button removed (no server action) | U-01 | ✅ Done | `857b8cc2` | |
| 1.2.5 | Unreachable UserAccount, Navigation and Templates screens removed | U-01 | ✅ Done | `857b8cc2` | |
| 1.2.6 | Global Categories and Tags pages | U-01 | ✅ Done | `46525389` | Global Categories and Tags had no screens and categories now belong to content types: their URLs open Content with a note to use the type's Categories or Tags |
| 1.2.7 | ContentTypes Create, Edit and LayoutEdit pages | U-01 | ✅ Done | `46525389` | Create opens the builder list; Edit and Layout open the content type's builder page |
| 1.2.8 | Languages Create, Edit and Show pages | U-01 | ✅ Done | `46525389` | Create, Edit and Show open the Languages list, which adds and edits in dialogs |
| 1.2.9 | Translations Edit and Show pages | U-01 | ✅ Done | `46525389` | Open the content type's translation page |
| 1.2.10 | ContentManager Categories and Tags Create and Edit pages | U-01 | ✅ Done | `46525389` | Open the Categories or Tags list, which adds and edits on the page |
| 1.2.11 | `Auth/ChangePassword` page | U-01 | ✅ Done | `46525389` | `ForcePasswordChangeController` removed: it had no route, needed Laravel Fortify (not installed) and read a column that doesn't exist. Test: `RedirectedScreensTest`; no unknown route names on the branch |
| 1.2.12 | PageBuilderContent Create, Edit and Show pages | U-01 | ➖ Not doing | | Retired in 3.7 |
| 1.2.13 | Backup creation calls `backup:run`, which isn't installed | U-01 | ✅ Done | `94b16ed9` | Fixed by 1.9.2 (the package is installed) |

### 1.3 Publishing dates

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.3.1 | `EntryPublishing` used by create, update, publish toggle and bulk actions | L-01 | ✅ Done | `c4075e12` | First publish date kept; dates survive unpublish |
| 1.3.2 | Publishers can back-date or schedule; others can't change the date | L-01 | ✅ Done | `c4075e12` | |
| 1.3.3 | Archived status (editor option, bulk action, hidden from the site) | L-01 | ✅ Done | `c4075e12` | |
| 1.3.4 | `first_published_at` on every content table | L-01 | ✅ Done | `c4075e12` | `PublishingDatesTest` (6); checked on the running site |

### 1.4 Scheduler

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.4.1 | Queue runs every minute in short batches; daily housekeeping | L-02 | ✅ Done | `85964638` | `ScheduleTest` |
| 1.4.2 | Scheduled publishing works without a task | L-02 | ✅ Done | `85964638` | Future entries stay hidden until their time |
| 1.4.3 | Hostinger cron entry for `schedule:run` | L-02 | ⏸️ Owner | | Action A1; until then queued work never runs |
| 1.4.4 | Super Admin screen to review and delete audit log, login history and AI activity (by age or by record); nothing is deleted automatically | L-02 | ✅ Done | `a1a768a5` | Super Admins get "Delete old entries" (older than N days) and per-entry delete on Audit Logs and Login History; the AI activity "Clear" is Super Admin only too. Nothing is deleted automatically; each deletion is written to the app log. Tests: `LogCleanupTest` (3); both pages render |

### 1.5 SEO

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.5.1 | SEO head, real 404s, sitemap clean-up | SEO-01 | ➖ Not doing | | Delivered by `mdfiles/seo-plan/` (decision F11) |

### 1.6 Performance

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.6.1 | Editor, charts and drag-and-drop off public pages; chat widget loads lazily | P-01 | ✅ Done | `a78b78d0` | Gzipped JS: entry 657 → 120 KB, home 740 → 231 KB; checked in the browser |
| 1.6.2 | Settings cache; schema checks once per request | M-13 | ✅ Done | `fd894633` | Home 49 → 29 queries, dashboard 62 → 48; `SettingsCacheTest` |
| 1.6.3 | Listing presenter batching | M-14 | ✅ Done | `5d74fc47` | `PresenterBatchingTest` |
| 1.6.4 | Blog filters in SQL; real categories, tags and authors | M-15 | ✅ Done | `5d74fc47` | `BlogListingTest` |
| 1.6.5 | Sitemap cache; author page capped | M-18 | ✅ Done | `5d74fc47` | 30 minutes per host |
| 1.6.6 | Rebuild frontend assets so the JavaScript changes reach visitors | P-01 | ✅ Done | `034f00af` | Built from a clean checkout of the branch (so files removed on the branch are left out): code every page loads 120 KB, home 230 KB, blog article 332 KB gzipped. Rebuild again after later frontend changes |

### 1.7 Author UX quick wins

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.7.1 | Warn before leaving the editor with unsaved changes | U-03 | ✅ Done | `09acbfa2` | `useUnsavedChangesGuard` on Create and Edit: app dialog for in-app links, browser prompt on close or reload; saves never interrupted; text in en, sd, ur, ar. Checked in the browser: untouched form leaves freely, edited form asks, Stay keeps the text, Leave navigates, Save goes through |
| 1.7.2 | One global flash and toast system | M-21 | ✅ Done | `49bb8e3a` | `FlashToasts` in the admin shell shows every `success` / `error` / `info` message; if the page already showed its own toast for that request, the server's is skipped. `info` added to the shared flash. Checked in the browser: font scan shows the server's message once; saving an entry shows one toast |
| 1.7.3 | Replace `alert()` / `confirm()` with the app's dialogs; no raw exception text shown to authors | M-21 | ✅ Done | `49bb8e3a` | 24 native calls replaced: confirms and prompts use one shared dialog (`confirmDialog()` / `promptDialog()`), alerts became toasts; 0 left. Roles page's double confirmation removed. `failureMessage()` logs unexpected errors and shows a plain message (content, content types, media, page builder); validation and permission errors still reach the user. Strings in en, sd, ur, ar. Tests: `AuthorFeedbackTest` (3); checked in the browser (delete confirm and cancel, add-file-type prompt) |
| 1.7.4 | Plain-language sidebar labels | UI plan | ✅ Done | `ef72693e` | Content lists each type by name (Posts, History, Culture, Geography); "Content types", "People and access", "Roles", "Web addresses"; sidebar keys now resolve under `admin.navigation.*`, with en, sd, ur, ar labels |
| 1.7.5 | Hide technical controls from non-admins | UI plan | ✅ Done | `ef72693e` | "View Content Type" and the type kind show only with `manage-content-types` (list, single page, create, edit). Checked as the seeded author and as Super Admin |
| 1.7.6 | "New article" shortcut | UI plan | ✅ Done | `ef72693e` | First sidebar item, opens the blog editor; shown with `create-posts` |

### 1.8 Remaining validation and security

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.8.1 | Comments only on existing, public entries that allow comments | M-06 | ✅ Done | `177308f2` | Comments API accepts and lists comments only for entries visitors can see (`PublicEntryVisibility`) and where comments are on; otherwise 404 or 403 with a plain message (en, sd). Tests: `CommentTargetTest` (4); checked with curl on the local app (draft 404, published 201) |
| 1.8.2 | Remaining public API input validation | M-07 | ✅ Done | `00847150` | Paging 1–100 on every API list (relation endpoints included); search terms capped at 200 characters and type filters at 20. Extra fixes: relation endpoints read the real `content_*` tables and the bound content type (they always returned 404 or nothing), and search only existing label columns. Tests: `ApiInputBoundsTest` (2); 230 passing; checked with curl |
| 1.8.3 | Save translations when an entry is first created | M-11 | ✅ Done | `212ec477` | Creating an entry now saves any `locale_translations` sent with it, using the same sync as update. The Create page itself still asks authors to add translations after the first save (locale tabs on Create come with the editor work in 4.3). Test: `TranslationsOnCreateTest` |
| 1.8.4 | Private chat channels (register `routes/channels.php`) | M-12 | ✅ Done | `78bd08ef` | Visitor channels are named with a key derived from the app secret (`ChatConversation::broadcastChannelFor()`), not the sequential id; `routes/channels.php` is now loaded, and `admin.chat` allows Super Admins and staff with `manage-settings` (its old check called methods that don't exist). Extra fixes: `UserTyping` was missing its `PrivateChannel` import; `AdminAvailable` broadcast to a placeholder channel. The widgets use polling, so nothing subscribes yet. Tests: `ChatChannelsTest` (2) |
| 1.8.5 | Coming-soon password hashed; constant-time token check | M-24 | ✅ Done | `bb278415` | Password stored with `Hash::make` and checked with `Hash::check`; the settings page no longer receives it (the field says a password is set). Access cookie compared with `hash_equals`. Migration `2026_11_02_100000` converts an existing encrypted password (applied locally; none was set). Tests: `ComingSoonPasswordTest` (3) |
| 1.8.6 | Magic-link mail queued; same response whether or not the account exists | M-25 | ✅ Done | `70034090` | Magic-link mail is sent with `defer()` after the response, so known and unknown emails take the same time and get the same message; no queue worker needed. Test: `MagicLinkTimingTest` |
| 1.8.7 | ffmpeg / fpcalc protocol whitelist and timeouts | M-29 | ✅ Done | `5f704260` | ffmpeg and ffprobe run with `-protocol_whitelist file` (and ffmpeg with `-nostdin`), so a crafted playlist can't make them open URLs or other files; timeouts were already set. Extra fixes: the service read a `file_path` column that doesn't exist, so it pointed ffmpeg at the storage folder; it now uses `path` and the media's own disk. Two unused audio services with hard-coded Windows paths (one needing a package that isn't installed) removed. Test added to `VideoPreviewTest` |
| 1.8.8 | AI provider URLs checked on every request; no redirects; no raw error bodies | M-05 | ✅ Done | `913db251` | `OutboundHttp` client for all eight providers and the model lists: each request's URL is checked as it is sent (public https only), redirects are never followed, and error bodies go to the log (the message shows only the status). Also fixed two PHP 8.4 deprecations in `AITranslationService`. Tests: `AiOutboundSafetyTest` (3) |
| 1.8.9 | Sign-ups get no role until an admin approves them | F6 | ✅ Done | `80b6b04e` | Password and magic-link sign-ups no longer get the Editor role; approving an account without a role tells the admin to assign one. Extra fix: magic-link sign-up always failed (required `first_name`, `last_name` and `password` were never filled); it now splits the name and sets an unusable random password. Tests: `SignUpRoleTest` (3) |

### 1.9 Backups

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.9.1 | Choose the backup approach | F8 | ✅ Done | | Decision F8 (2 Nov): `spatie/laravel-backup`, with Google Drive, S3 and Hostinger (local) all offered |
| 1.9.2 | Install `spatie/laravel-backup`; Backup screen creates, lists, downloads and deletes backups | F8 | ✅ Done | `94b16ed9` | `spatie/laravel-backup` 10.3: the database plus uploaded files (`storage/app/public`, `storage/app/private`), not the whole project. The Backup screen backs up now (full or database only, run after the response), lists, downloads and deletes per destination, and shows the last result. Archive URLs use the file name only (encoded slashes broke downloads). Checked in the browser: a database backup started from the page succeeded and downloaded (64 KB) |
| 1.9.3 | Destinations: Hostinger (local disk), Google Drive and S3-compatible, chosen in settings; credentials in `.env` | F8 | ✅ Done | `94b16ed9` | Destinations: this server (`storage/app/backups`), Google Drive (`masbug/flysystem-google-drive-ext`, only the Drive API kept: 208 MB → 0.7 MB) and S3-compatible; switched on in Admin › Backup once their `.env` keys are set (listed on screen and in `.env.example`). Every backup command uses the chosen ones |
| 1.9.4 | Scheduled daily backup and clean-up of old backups | F8 | ✅ Done | `94b16ed9` | Daily `backup:run` 02:00, `backup:clean` 03:30, `backup:monitor` 04:00 (needs the cron entry, A1). Failures are emailed to `BACKUP_NOTIFY_EMAIL`. Tests: `BackupTest` (6) |

### 1.10 Database Updates hardening

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.10.1 | Require a recent backup (or take one) before "Run updates" and seeder resets | N-02 | ✅ Done | `7540fc96` | Updates and seeder runs need a successful backup from the last 60 minutes (`BACKUP_BEFORE_UPDATE_MINUTES`); otherwise a database backup is taken first, and nothing runs if it fails |
| 1.10.2 | Audit entry for each run (who, what, result) | N-02 | ✅ Done | `31998686` | Delivered by the adopted Database Updates work: `system_update_runs` records who, what was applied, result and output |
| 1.10.3 | Generic error text on screen, details in the log | N-02 | ✅ Done | `7540fc96` | Failures show a plain message and go to the log; only actionable reasons (another update running, no backup) are shown as is (`UpdateBlocked`) |
| 1.10.4 | Mark seeder resets "Super Admin only, after backup" | N-02 | ✅ Done | `7540fc96` | Reset dialog and run button say: Super Admins only, backup first |
| 1.10.5 | Let `System/Updates` use the global flash toasts (drop its own flash effect and the `PAGES_WITH_OWN_FLASH` entry) | M-21 | ✅ Done | `7540fc96` | The page uses the global toasts; `PAGES_WITH_OWN_FLASH` removed |

### 1.11 Bugs reported during the work

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.11.1 | Public pages turned dark when the device was in dark mode | Owner report | ✅ Done | `029614a9` | Public pages always light; admin keeps Light/Dark/System. Checked in the browser in both modes |
| 1.11.2 | Dashboard blank right after signing in, until reload | Caused by 0.9.4 | ✅ Done | `86e4e607` | Each page now takes its own route list. Checked by signing in on a local build |

### 1.12 Owner requests during the work

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 1.12.1 | Settings that needed a .env edit managed in the database | Owner request (4 Nov) | ✅ Done | `e3198cc8` | Admin › Settings › Integrations and system (Super Admin): backup S3 and Google Drive, backup reports, archive password, mysqldump folder, media protection, AI defaults, chat polling. Saved values win over .env; secrets encrypted with APP_KEY and never sent back; "Copy values from .env" moves existing ones. Standard Laravel settings and ALLOW_DESTRUCTIVE_DB_COMMANDS stay in .env. Removed the AI endpoint that wrote API keys into .env. Not checked in the browser (no sign-in) |

## Phase 2: Roles and permissions 2.0

Plan: [`audit/ROLES_AND_PERMISSIONS_PLAN.md`](audit/ROLES_AND_PERMISSIONS_PLAN.md). Decisions F2, A6, A7, A8.

### 2.1 Permission registry and access service

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.1.1 | `PermissionRegistry` in code: modules × actions (`content.publish`, `media.edit_all` …), labels, and the map from legacy slugs | Plan §4 | ✅ Done | `97d7ae82` | `App\\Services\\Access\\PermissionRegistry`: 18 modules (fonts separate from languages, so font rights don't grant language management), their actions and labels, and the map from all 65 old slugs; an old slug's check passes only on its main meaning |
| 2.1.2 | Permissions table gets `module` and `action`; new slugs seeded next to the legacy ones; `RolePermissionSeeder` kept in step | Plan §10.1 | ✅ Done | `181e9d25` | Migration `2026_11_03_100000` adds `module` and `action` to permissions and installs the 53 new permissions next to the old slugs; `RolePermissionSeeder` resets them too (`DefaultRoles::install`). Content policy gates renamed `entry.*` so they never clash with the `content.*` permissions. Applied locally |
| 2.1.3 | `AccessService::allows()` with a per-user cache, invalidated by a version bump on any role, permission or assignment change; legacy and new slugs resolve to each other | Plan §3 | ✅ Done | `97d7ae82` | `AccessService` builds each user's roles and permissions once (cached 10 minutes under a version number); roles, permissions and assignments flush it on change, as do migrations. `User::hasPermission()` and `hasRole()` use it for global checks, so old checks keep working and new code can ask for `content.publish`. Denials remove everything that satisfies the denied check; custom slugs still count as themselves. Tests: `AccessServiceTest` (5) |
| 2.1.4 | The recommended roles and default matrix seeded (plan §6, decision A6) | A6 | ✅ Done | `181e9d25` | Managing Editor, Section Editor, Reviewer, Translator, Researcher, Media Manager, SEO Manager and Viewer created with the plan's default permissions and ranks (`DefaultRoles`; `User::ROLE_RANKS` uses the same list). Existing roles move to the new names in 2.4. Tests: `DefaultRolesTest` (3) |

### 2.2 Policies

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.2.1 | Entry policy on the new vocabulary (own / assigned / all, publish, schedule, delete, restore, force delete) | S-01 | ✅ Done | `821e386f` | `ContentEntryPolicy` now asks for `content.create`, `edit_own`, `edit_all`, `publish`, `delete`, `force_delete`, `content_types.manage` and `taxonomy.*`; the existing roles' old slugs resolve to these, so the role matrix test is unchanged and the added roles work too. `edit_assigned` waits for assignments (3.4) |
| 2.2.2 | Policies for media, users, roles, taxonomy, comments and settings | Plan §10.2 | ✅ Done | `e4814cb6` | `MediaPolicy`: `media.edit_own` now means files you uploaded (new `media.created_by`, filled on upload; older files have no owner), `edit_all` any file. `RolePolicy::change` holds the escalation rules (Super Admin role, roles you hold, granting only what you hold). Comment moderation routes use `comments.manage`. Users already had `UserPolicy` (rank); taxonomy is in the entry policy; settings, languages and the rest keep their route checks, which now resolve through the registry. Test: `MediaPolicyTest` |
| 2.2.3 | Per-row abilities on content lists (no actions shown that the server would refuse) | 0.5.6 | ✅ Done | `a9c3c03f` | Each list entry carries `can.update` and `can.delete` from the entry policy; Edit, Move to Trash and Restore are only offered where allowed. Test added to `ContentAuthorizationTest` |
| 2.2.4 | Routes use `can:` and controllers `authorize()`; listings scoped with `visibleTo()` | Plan §10.4 | ✅ Done | `5d9e3678` | All 45 route permission checks use the new names (`media.create`, `roles.manage`, `content.view` …), same behaviour; `access-admin` stays and means "may use any module". Controllers authorize per record where it matters (entries, media, roles, users). Listings stay visible to everyone with `content.view` (translators, reviewers and SEO need to see all); what each person may change is limited per entry (2.2.3), so no `visibleTo()` scope was added |

### 2.3 Module allocation

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.3.1 | `module_allocations` table (role or user, module, optional content type, allow or deny, expiry) | Plan §5 | ✅ Done | `bb5e9c8d` | `module_allocations` (role or user, module, optional content type, allow or deny, expiry) and `ModuleAllocation`; changes flush the access cache. Applied locally |
| 2.3.2 | Allocation checked by `AccessService` (a Section Editor sees only their types, in the sidebar and by URL) | Plan §5.2 | ✅ Done | `bb5e9c8d` | `AccessService::contentTypeIds()` / `mayUseContentType()`: a role with no rows is not limited; rows limit it to their types; user rows add types or deny them, with expiry. The content policy, a `content-type.allocated` middleware on every content-manager URL, the sidebar feed and the Content screen all follow it. Test: `ModuleAllocationTest` (3) |
| 2.3.3 | Convert each role's JSON `content_type_permissions` into allocations | Plan §4.4 | ✅ Done | `bb5e9c8d` | The migration turned the 4 roles' JSON (all `*`) into "all types" rows, so nobody's access changed; the JSON column is dropped in 2.4 |

### 2.4 Migration to the new permissions

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.4.1 | Data migration from legacy slugs to the new ones (reversible, dry-run report first) | Plan §4.4 | ✅ Done | `d38284ab` | `RolesMigration` adds to each role the new permissions its old slugs map to (old rows kept for rollback) and copies user grants and denials; `php artisan access:migrate --dry-run` lists everything first; migration `2026_11_04_100000` applies it once. The role reset (seeder) gives every built-in role its new-name defaults. Team-scoped checks also resolve through the registry. Tests: `RolesMigrationTest`; 9 older tests updated to the approved matrix (Authors edit own media, Managing Editors translate, Viewers may look around) |
| 2.4.2 | One role per user: keep the highest (5 users hold several); the list of changes recorded here first | A7 | ✅ Done | `d38284ab` | Each person keeps their highest-ranked global role; the dry run lists who keeps and loses what. Local MySQL was not running, so the local list is still to be recorded (owner check A9 before it runs) |
| 2.4.3 | Existing roles renamed or mapped (Editor → Managing Editor, Subscriber → Viewer) | A6 | ✅ Done | `d38284ab` | `editor` and `subscriber` keep their slugs and become Managing Editor and Viewer; the separate roles from 2.1 are merged into them (people and allocations moved). Also fixed: saving a role without a description gave a 500 |

### 2.5 Administration screens

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.5.1 | Permission matrix per role (modules × actions, own/all) | Plan §9 | ✅ Done | `c90aa06d` | Role create/edit use a modules × actions matrix with row and column select-all; permissions the editor doesn't hold are greyed out; saving stores the new names and checks only what's added |
| 2.5.2 | Module allocation tab on roles, with a content-type picker | Plan §9 | ✅ Done | `c90aa06d` | Content-type picker on the role form (all types, or ticked ones); someone limited to some types can only allocate those |
| 2.5.3 | User access tab: roles, user-level exceptions with expiry | Plan §9 | ✅ Done | `c90aa06d` | User page: one global role (a new one replaces the old, only roles below your own), permission exceptions and content-type exceptions with expiry |
| 2.5.4 | Effective-permission preview with the source of each answer | Plan §9 | ✅ Done | `c90aa06d` | "What this person can do": read-only matrix with the source of each permission (role, granted, denied, expiry) and the content types they work in |
| 2.5.5 | Access change log | Plan §7 | ✅ Done | `c90aa06d` | access_changes table; role and user pages show who changed permissions, content types, roles or exceptions, with what was added and removed |
| 2.5.6 | Approving a sign-up pre-selects Contributor | A8 | ✅ Done | `c90aa06d` | Approve opens a dialog with the role, Contributor pre-selected; only roles below the approver's are offered |
| 2.5.7 | Free-form Permissions create/edit screens removed (permissions come from code) | Plan §9 | ✅ Done | `c90aa06d` | Permissions screen is a read-only reference by module with the roles holding each; create, edit, delete and reorder routes removed |
| 2.5.8 | Sidebar and buttons driven by a shared `can` map | Plan §10.6 | ✅ Done | `c90aa06d` | auth.user.can shares every check (new and old names) answered by AccessService; usePermissions, the sidebar and buttons read it |

### 2.6 Access tests

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 2.6.1 | Access-matrix test: every role × every admin route × action | Plan §10.7 | ✅ Done | `47b99985` | AccessMatrixTest: 12 roles plus no-role against 63 admin pages with a written rule each; found and fixed two dead API routes (500), a MySQL-only stats query and the password prompt shown before the permission check on database updates |
| 2.6.2 | Escalation tests (grant only what you hold, rank, Super Admin protection, no self-escalation) | Plan §7 | ✅ Done | `969e96d2` | EscalationTest: grant only what you hold, matrix permissions only, no self-escalation, Super Admin role only by Super Admins, last Super Admin kept, content-type limits; found and fixed a change-log crash |
| 2.6.3 | CI check: no `id === 1`, role-name or `LIKE` checks | Plan §10 | ✅ Done | `e260271d` | NoHardcodedAccessChecksTest (runs in CI with the PHP tests) fails on id 1, role-name and LIKE checks; users list, dashboard, audit log and login history moved to slugs and a server-side can_manage flag |

## Phase 3: Content model, revisions and workflow

Decision F1: every content type's entries move from their own `content_{type}` table into shared tables (`entries` plus one `entry_localizations` row per language), so field changes never alter the database schema again. Plan: `docs/audit/DATABASE_AND_ARCHITECTURE_PLAN.md` §3–§6. The old tables keep working behind a switch (`cms.storage`) until the new path is verified. Locally every type has 0 entries (3 Nov).

### 3.1 New tables and models

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.1.1 | `entries`, `entry_localizations` (every language, the base one included), `entry_revisions` | D-01, L-03, SEO-02 | ✅ Done | `3887db8a` | entries (status, dates, lock, language-neutral data, legacy_id), entry_localizations (one per language incl. the base: slug unique per type and language, title, data, seo, search_text, status) and entry_revisions (full snapshot per save). Run locally on MySQL |
| 3.1.2 | `terms` and `entry_terms` for categories and tags, with real foreign keys | M-08 | ✅ Done | `3887db8a` | terms (category or tag, per type or global, base name plus translations, parent, legacy_id) and entry_terms with cascading foreign keys |
| 3.1.3 | Workflow tables (`entry_transitions`, editorial `entry_comments`, `entry_assignments`) and `media_usages` | L-04, M-14 | ✅ Done | `3887db8a` | entry_transitions, editorial entry_comments, entry_assignments (author, reviewer, translator per language) and media_usages |
| 3.1.4 | Eloquent models with scopes (`ofType`, `publiclyVisible`, `visibleTo`), casts and auditing | S-04 | ✅ Done | `ffcdb335` | Entry (statuses, uuid, auditing of metadata only, ofType, publiclyVisible with the hidden-author rule, visibleTo by allocation, ownership and assignment, lock check), EntryLocalization, EntryRevision, Term (forType, nameIn), EntryTransition, EntryComment, EntryAssignment, MediaUsage; EntryModelTest |

### 3.2 Services

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.2.1 | `EntryService` (create, update, duplicate, delete, restore) with validation built from the field schema | D-04 | ✅ Done | `53e0b3c0` | EntryService: create, update per language (shared fields only in the base language), duplicate (all languages and terms), delete, restore, delete for good; one transaction each; validation from content_type_fields (required in the base language only; unique checked in JSON); categories and tags limited to the type's terms |
| 3.2.2 | `PublishingService` on entries: statuses, scheduling, `entries:publish-scheduled` | L-01 | ✅ Done | `53e0b3c0` | PublishingService: workflow of allowed status moves, every move logged with actor and comment; dates as before (first_published_at once, published_at kept); future date = scheduled, visible on its date even before entries:publish-scheduled (every 5 minutes) updates it; without publishing rights publish becomes submitted |
| 3.2.3 | `RevisionService`: a revision per save, restore as a new revision, field-level compare, autosave pruning | L-03 | ✅ Done | `53e0b3c0` | RevisionService: full snapshot per save, restore writes a new revision, field-level compare per language, last 5 autosaves kept |
| 3.2.4 | `LocalizationService`: per-language slug, title, fields and status | SEO-02 | ✅ Done | `53e0b3c0` | LocalizationService: per-language title, slug (Unicode, NFC, unique per type and language), fields, SEO, search text, translator and per-language review status |
| 3.2.5 | `SchemaService`: field changes as data changes (no DDL), `MediaUsageService` | D-01, D-02, M-14 | ✅ Done | `53e0b3c0` | SchemaService: rename a field key, remove (only with purge), convert type with a dry run listing failures; MediaUsageService: media, image and gallery fields and images in rich text, per language |

### 3.3 Moving the data

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.3.1 | `cms:migrate-entries` (dry run, report, idempotent): rows, translations, categories and tags, comments, first revision |  | ✅ Done | `c0710dfc` | cms:migrate-entries [--dry-run] [--type=]: rows (status map: trash → trashed, future publish → scheduled), base localisation keeping the old slug and SEO, translations (AI rows without a type are reported, not guessed), categories and tags as terms, links, comments (new comments.shared_entry_id), a first revision and media usage. Keyed on legacy_id, so re-runs copy nothing twice; dry run rolls back. Run locally: 12 terms, 0 entries |
| 3.3.2 | Verification report and 301 map from old URLs |  | ✅ Done | `2343dc22` | cms:verify-entries [--sample=20]: rows and public counts per type, a sample compared field by field (and slugs), every old public URL mapped to its new one in a CSV under storage/app/private/reports; fails when anything differs. EntryUrls: base language keeps today's addresses, other languages get /en, /ur. Run locally: everything matches (0 entries) |

### 3.4 Admin on the new model

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.4.1 | Storage switch `cms.storage` and the content manager reading and writing through `EntryService` |  | ✅ Done | `12575fa5` | Switch cms.shared_entries (Settings › Integrations and system, off by default). With it on, every content manager action (list, create, quick draft, save, edit with all languages, update, trash, restore, delete for good, publish toggle, featured, bulk actions, copy, single types, sidebar counts, categories and tags as terms) goes through EntryService with the same props and requests, so the React screens are unchanged. Writers' publish requests go to review. Preview follows in 3.5 |
| 3.4.2 | Workflow actions (submit, request changes, approve, schedule, publish, archive) with a transition log | L-04 | ✅ Done | `82f5b261` | Workflow panel on the edit screen (shared storage): status, the moves this person may make (writers submit or withdraw, reviewers review and request changes with a required note, approvers approve, publishers publish, schedule with a date, unpublish, archive), and the history with who, when and why. Checked again on the server; strings in en, ar, ur, sd |
| 3.4.3 | Revisions panel: list, compare, restore | L-03 | ✅ Done | `e6e6b440` | Revisions panel on the edit screen (shared storage): every save with author, time, status and note; compare any revision with the current one field by field per language (dialog); restore (confirm dialog) saves it as a new revision. Restore needs edit rights; strings in en, ar, ur, sd |

### 3.5 Public site on the new model

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.5.1 | One entry resolver route and a batched presenter on `entries` | S-04, M-19 | ✅ Done | `346529e4` | EntryTable: with shared entries on, a content type reads as a virtual table with the old columns (current language, base language as fallback; scheduled with its date reached reads as published), so every public read site resolves entries the same way; the presenter no longer overlays old translations. TableSchema answers from the virtual columns, so it keeps working after the old tables are archived. The locale-prefixed resolver route comes with 5.1. Checked on local MySQL |
| 3.5.2 | Listings, categories, tags, comments, sitemap, search and the content API on `entries` |  | ✅ Done | `346529e4` | Listings, entry pages, home counts, categories and tags (terms), view counts, related and neighbouring links, authors, sitemaps, menus, dashboard and type counts, the content API (incl. relation picker) and comments (shared_entry_id) read the shared entries. The existing public, blog and comment suites (27 tests) run again on the shared storage with the old rows deleted; plus a language fallback test |

### 3.6 Switch over and archive

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.6.1 | New storage becomes the default; soak period (at least 2 weeks on the live site) | | ⏸️ Owner | | Owner action A10: everything it needs is built (3.3, 3.4, 3.5); it runs on the live site and needs the owner's sign-off after the soak |
| 3.6.2 | Old `content_*` tables renamed `legacy_content_*`; old code paths removed | | ⏸️ Owner | | After A10's sign-off; how long to keep the renamed tables before dropping them is owner decision A11 |

### 3.7 Retire dead modules

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 3.7.1 | Remove the page builder, templates and dev pages; Teams and Chat stay | F7 | ✅ Done | `c1018227` | Removed the page builder (editor, renderer, content screens, API, settings switches, Customize buttons), templates (screens, routes, model) and the dev and example code (routes/dev.php, TestControllers, Examples, Dev and TestPreview pages, unused Frontend/Post and Page views). Their database tables and any saved data are kept until the legacy archive (3.6.2). Teams and Chat stay |

## Phase 4: Editor, author experience and media

Decision F3: Tiptap (MIT packages only, pinned to a version at least two weeks old). Plan: `docs/audit/UI_UX_MODERNIZATION_PLAN.md` §4–§12.

### 4.1 Editor core

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.1.1 | Tiptap editor replacing MDXEditor: headings, lists, quotes, tables, code, links, slash menu, Markdown shortcuts, block moving by mouse and keyboard; old Markdown opens converted | F3 | ✅ Done | `c1018227` | New editor on create, edit (every language) and single pages; keyboard: Alt+Up/Down moves a block; direction set per outermost block so Sindhi lists and quotes mirror correctly. MDXEditor removed: the editor is 156 KB compressed instead of 473 KB and never loads on public pages. Values are stored as clean HTML (one string per field, as search, the API, translations and revisions already expect) rather than editor JSON; it can be turned into JSON at any time |
| 4.1.2 | Media blocks: image (description, caption, credit), gallery, video (allowed players only), file | F3 | ✅ Done | `c1018227` | Missing image descriptions are flagged; images can be dropped or pasted in; YouTube, Vimeo and Facebook only (one list for editor, server and public pages: `resources/data/embed-providers.json`) |
| 4.1.3 | Rich text cleaned on the server on every save | | ✅ Done | `c1018227` | `RichText::clean` on both storages, every language, the importer and field conversions; old Markdown is left as it is. Also fixed: required rich text on single pages was limited to 255 characters; search text ran words of neighbouring paragraphs together |
| 4.1.4 | One article stylesheet for the editor and the public pages |  | ✅ Done | `c1018227` | The public article pages used `prose` classes whose plugin was never installed, so headings, lists and quotes had no styling; `resources/css/article.css` replaces them |

### 4.2 Research tools

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.2.1 | Notes, warnings and pull quotes |  | ✅ Done | this commit | Built with the editor in 4.1 |
| 4.2.2 | Footnotes, numbered and listed at the end |  | ✅ Done | this commit | Insert menu, `[^note]` or Ctrl/Cmd+Alt+F; numbered on the server, so notes work without JavaScript and for search engines |
| 4.2.3 | Sources, citations and a bibliography |  | ✅ Done | this commit | Shared source library (books, articles, manuscripts, web pages, interviews) searched, added and edited from the citation dialog; one author-date style. Correcting a source corrects every article citing it. Run migration `2026_12_22_100000` when deploying |
| 4.2.4 | Links to other entries that survive a changed address |  | ✅ Done | this commit | Stored by entry, address filled in when read; a link to an unpublished entry shows as plain text. The copy to shared entries updates them. Also fixed: search on shared entries was case-sensitive on MySQL; listing, neighbour and share images could fail for visitors when media protection is on; reading time ignored Sindhi words |

### 4.3 Never losing work

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.3.1 | Autosave | U-03 | ⬜ To do | | |
| 4.3.2 | Lock and conflict handling | | ⬜ To do | | |
| 4.3.3 | Preview |  | ⬜ To do | | |
| 4.3.4 | Word count, reading time, outline and distraction-free mode |  | ⬜ To do | | |
| 4.3.5 | Writing templates per content type |  | ⬜ To do | | |

### 4.4 Media library

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.4.1 | Description, caption, credit, licence and source on every file |  | ⬜ To do | | |
| 4.4.2 | WebP sizes with `srcset`; location data stripped from photos |  | ⬜ To do | | |
| 4.4.3 | "Used in" list and safe delete | | ⬜ To do | | |
| 4.4.4 | Duplicate detection on upload |  | ⬜ To do | | |
| 4.4.5 | One upload component |  | ⬜ To do | | |

### 4.5 Lists, dashboards, navigation

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.5.1 | One DataTable for the admin lists |  | ⬜ To do | | |
| 4.5.2 | Dashboards per role |  | ⬜ To do | | |
| 4.5.3 | Command palette and keyboard shortcuts |  | ⬜ To do | | |

### 4.6 Right-to-left and accessibility

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.6.1 | Logical (start/end) spacing instead of left/right |  | ⬜ To do | | |
| 4.6.2 | One language and direction provider |  | ⬜ To do | | |
| 4.6.3 | Naskh interface font for Sindhi and Urdu |  | ⬜ To do | | |
| 4.6.4 | Priority admin strings translated |  | ⬜ To do | | |
| 4.6.5 | Accessibility pass with axe |  | ⬜ To do | | |

### 4.7 Clean-up

| Step | What | Issues | Status | Commit | Notes |
|---|---|---|---|---|---|
| 4.7.1 | Unused libraries, duplicate components and leftover files removed |  | ⬜ To do | | |

## Phase 5: Multilingual, SEO and search

| Step | What | Status | Notes |
|---|---|---|---|
| 5.1 | Locale-prefixed routing and per-language slugs | ⬜ To do | Decision F5: Sindhi at root, `/en` and `/ur` |
| 5.2 | Translation status, review and fallback policy | ⬜ To do | |
| 5.3 | Localised SEO, hreflang, structured data, redirect manager | ⬜ To do | |
| 5.4 | Search across languages | ⬜ To do | |
| 5.5 | Guest page caching | ⬜ To do | |

## Phase 6: Research, analytics and AI

| Step | What | Status | Notes |
|---|---|---|---|
| 6.1 | Scope this phase | ⬜ To do | After Phase 3 |

---

## Change log

| Date | Change |
|---|---|
| 22 Dec 2026 | 4.2: footnotes, sources and citations, links to entries. |
| 22 Dec 2026 | Phase 4 split into 27 steps; 4.1: Tiptap editor, media blocks, server-side cleaning and article styles. |
| 4 Nov 2026 | 3.7.1: page builder, templates and dev pages retired (decision F7); Phase 3 done except the live switch-over (A10, A11). |
| 4 Nov 2026 | 3.5: the public site, API, sitemaps and comments run on the shared entries when switched on; 27 existing tests re-run on the new storage. |
| 4 Nov 2026 | 3.4.3: revisions panel with compare and restore. |
| 4 Nov 2026 | 3.4.2: editorial workflow actions and history on the edit screen. |
| 4 Nov 2026 | 3.4.1: the content manager runs on the shared entries when cms.shared_entries is on. |
| 4 Nov 2026 | 3.3.2: cms:verify-entries checks the copy and writes the old-to-new URL map. |
| 4 Nov 2026 | 3.3.1: cms:migrate-entries copies the old storage into the shared entries. |
| 4 Nov 2026 | 3.2: entry services (create, publish, revise, translate, field changes, media usage); 7 tests. |
| 4 Nov 2026 | 3.1.4: models and scopes for the shared entries. |
| 4 Nov 2026 | Phase 3 split into 19 steps; 3.1.1–3.1.3: new tables for entries, terms, workflow and media usage. |
| 4 Nov 2026 | Owner request: settings that needed a .env edit are managed in the database (Settings › Integrations and system). |
| 4 Nov 2026 | Milestone 2.6: access-matrix, escalation and no-hard-coded-checks tests; Phase 2 complete (assets rebuilt in 880a9559). |
| 4 Nov 2026 | Milestone 2.5: access administration screens (role matrix, content-type allocation, user exceptions, effective-access preview, change log, approve as Contributor, read-only permissions, shared can map). |
| 4 Nov 2026 | Milestone 2.4 done in code: roles on the new permissions, one role per person. |
| 2 Nov 2026 | Milestone 2.3 done: module allocation. |
| 2 Nov 2026 | 2.2.4 routes on the new permission names; milestone 2.2 complete. |
| 2 Nov 2026 | 2.2.3 per-entry actions on content lists (also closes 0.5.6). |
| 2 Nov 2026 | 2.2.2 media, role and comment policies on the new names. |
| 2 Nov 2026 | 2.2.1 content policy on the new permission names. |
| 2 Nov 2026 | 2.1.2 and 2.1.4: permission modules in the database; recommended roles added. |
| 2 Nov 2026 | 2.1.1 and 2.1.3: permission registry and cached access service. |
| 3 Nov 2026 | Decisions A6–A8 recorded; Phase 2 split into steps. Phases 0 and 1 done except owner actions. |
| 2 Nov 2026 | 0.5.7 Contributor check; Create screen hides Publish for non-publishers. |
| 2 Nov 2026 | 1.6.6 assets rebuilt from the branch. |
| 2 Nov 2026 | 0.2.6 field saves stop redeclaring columns (D-04). |
| 2 Nov 2026 | Rest of 1.2: URLs without a page now open the screen that does the job; dead forced-password controller removed. |
| 2 Nov 2026 | 0.3.5 scheduled entries in relation pickers; picker connected to real data. |
| 2 Nov 2026 | 1.4.4 Super Admin log clean-up done. |
| 2 Nov 2026 | Database Updates work from 31 Oct adopted (owner's choice); milestone 1.10 done; 0.6.5 done. |
| 2 Nov 2026 | Milestone 1.9 done: backups to this server, Google Drive and S3, with a Backup screen and a daily schedule. |
| 2 Nov 2026 | 1.8.9 sign-ups get no role until approved (F6); milestone 1.8 complete. |
| 2 Nov 2026 | 1.8.8 AI provider calls checked at send time (M-05). |
| 2 Nov 2026 | 1.8.7 ffmpeg limited to local files; video preview path fixed (M-29). |
| 2 Nov 2026 | 1.8.6 magic-link mail sent after the response (M-25). |
| 2 Nov 2026 | 1.8.5 coming-soon password hashed (M-24). |
| 2 Nov 2026 | 1.8.4 chat channels made private or unguessable (M-12). |
| 2 Nov 2026 | 1.8.3 translations kept on create (M-11). |
| 2 Nov 2026 | 1.8.2 API input bounds; relation endpoints fixed (M-07). |
| 2 Nov 2026 | 1.8.1 comment targets validated (M-06). |
| 2 Nov 2026 | 1.7.4–1.7.6 plain sidebar, technical controls hidden from authors, "New article"; milestone 1.7 complete. |
| 2 Nov 2026 | 1.7.2 global toasts and 1.7.3 dialogs replacing alert/confirm done. |
| 2 Nov 2026 | 1.7.1 unsaved-changes warning done. |
| 2 Nov 2026 | Decisions A2, A3 and 0.3.5 recorded; `.github/workflows` removed (1.1.7). |
| 2 Nov 2026 | Owner decisions F1–F9 and A4 recorded (backups: Google Drive, S3 and Hostinger). Milestone 1.11 added: dark-mode public pages and blank dashboard after sign-in, both fixed. Step 1.9 split into steps. |
| 31 Oct 2026 | Tracker created from the roadmap checklist. Phase 0 complete except D-04 and two follow-ups; Phase 1 milestones 1.1, 1.3, 1.4 and 1.6 done, 1.2 partly done. |
