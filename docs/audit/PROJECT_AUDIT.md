# TheSindh.com CMS: Project Audit

**Audit date:** 30 October 2026
**Scope:** Read-only audit of the repository at `main` (`b0ecc608`), the local MySQL database, and the public site at https://thesindh.com.
**Status:** Planning document. No source code, configuration, dependency or database record was changed during the audit.
**Re-evaluated:** 31 October 2026 against commit `c8349302`. See [§9 Changes since the audit](#9-changes-since-the-audit-re-evaluation-31-october-2026).

Related documents: [EXECUTIVE_SUMMARY](EXECUTIVE_SUMMARY.md) · [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md) · [SECURITY_AND_PERFORMANCE](SECURITY_AND_PERFORMANCE.md) · [CMS_FEATURE_GAP_ANALYSIS](CMS_FEATURE_GAP_ANALYSIS.md) · [ROLES_AND_PERMISSIONS_PLAN](ROLES_AND_PERMISSIONS_PLAN.md) · [DATABASE_AND_ARCHITECTURE_PLAN](DATABASE_AND_ARCHITECTURE_PLAN.md) · [UI_UX_MODERNIZATION_PLAN](UI_UX_MODERNIZATION_PLAN.md) · [IMPLEMENTATION_ROADMAP](IMPLEMENTATION_ROADMAP.md)

---

## 1. Method and limitations

**What was done:**
- Read the code across `app/`, `routes/`, `bootstrap/`, `config/`, `database/` and `resources/js/`.
- Ran `php artisan route:list` and `migrate:status`.
- Ran read-only `SELECT`/`SHOW`/`information_schema` queries against the local database.
- Ran `npx tsc --noEmit` and ESLint without `--fix`.
- Ran `composer audit` and `npm audit`.
- Made `curl` requests and an in-app browser inspection of public pages on thesindh.com. These were non-intrusive and anonymous.

**Not done:**

| Limitation | Effect |
|---|---|
| The automated test suite was not executed. The run was blocked because the tests use `RefreshDatabase`, even though `phpunit.xml` points at in-memory SQLite. | Test pass/fail status is unknown. Test coverage was assessed statically. |
| No access to the production database, `.env`, server config or logs. | Production-only findings are marked *suspected* and list what to check. |
| No exploit attempts were made against production. | Security findings are traced through code, not proven by exploit, unless observed passively. |
| The local database holds almost no content (0 entries, 12 users, 4 content types). | Data-volume and performance findings rely on query shape, not timing. |
| A concurrent edit session was active in the working tree during the audit (public frontend components, new `.webp` images, an asset rebuild). | Line numbers in `resources/js/components/Frontend/*`, `PublicLayout.tsx` and a few pages may have shifted. |

Each finding in the issue register is labelled as one of:
- **Confirmed (code):** traced in source.
- **Confirmed (observed):** seen in the database or on the live site.
- **Suspected:** needs verification.

---

## 2. Technology stack

| Concern | Finding | Assessment |
|---|---|---|
| Framework | Laravel **13.39.0** (`laravel/framework ^13.0`) | Current and supported. |
| PHP | 8.4.27 locally and in production (`x-powered-by` header). `composer.json` requires `^8.3`. | Current. |
| Inertia | `inertiajs/inertia-laravel` 3.5.2, `@inertiajs/react` ^3.9 | Current. |
| Frontend | React 19.2, **TypeScript** 5.8 | Current. Type safety is weak: 90 `tsc` errors and 437 `no-explicit-any`. |
| Build | Vite 8, `laravel-vite-plugin` 3, custom `manualChunks` | Chunking defeats code splitting (see P-01). |
| CSS / UI | Tailwind 4.3, shadcn-style Radix components, `class-variance-authority`, `lucide-react`, framer-motion | Reasonable base, but used inconsistently. |
| Duplicate UI libraries | 3 toast systems (`sonner`, `sweetalert2`, `react-hot-toast` unused, plus `toastr.ts` importing a package that isn't installed); 2 date libraries (`date-fns`, `dayjs` unused); 2 upload libraries (`filepond`, `react-dropzone`); `@headlessui` used for 2 transitions | Consolidate. |
| Editor | `@mdxeditor/editor` 4 (Lexical-based), stores **Markdown** | Heavy (≈473 KB gz) and Markdown-centric. |
| Database | MySQL (local: port 8889, `jeaysindh`). `.env.example` defaults to SQLite. | Fine. |
| Auth | Session auth from the Laravel React starter kit; magic-link login and registration; email verification; account approval/suspension states; Sanctum (`statefulApi()`) for same-origin API | Custom 2FA screens exist, but Fortify is not installed and 2FA is not enforced. |
| Authorization | Custom RBAC: `cms_roles`, `permissions`, `cms_role_permissions`, `user_roles`, `user_permissions` (grant/deny, expiry, team scope); `CheckPermission`/`CheckRole` middleware; `HasPermissionChecking` controller trait; dynamic Gates. **No Policies.** | The schema is capable; enforcement is incomplete. |
| Audit | `owen-it/laravel-auditing` 14 on a few models (User, ContentType, Category, Tag, CmsRole, Permission, GlobalSetting, …) | Content entries are not audited. |
| Real-time | `laravel/reverb`, `laravel-echo`, `pusher-js`; chat widget with polling fallback | Channels are not registered (`routes/channels.php` is not loaded). |
| Images | `intervention/image` 3, ffmpeg/fpcalc services for video preview and audio fingerprint | No WebP/AVIF output; thumbnails stay in the original format. |
| Routing in JS | `tightenco/ziggy` 2. The full route list is emitted via `@routes` **and** shared as an Inertia prop. | Leaks 275 admin route names to anonymous visitors. |
| Queue | `database` driver | No evidence of a worker in production. |
| Scheduler | None defined (`routes/console.php` contains only `inspire`) | No scheduled publishing and no pruning. |
| Cache | `database` store. `GlobalSetting::getSetting()` is not cached. | About 30 uncached queries per request. |
| Search | `LIKE %term%` in three places. `config/scout.php` exists but `laravel/scout` is not installed. | Not scalable, and not multilingual. |
| Testing | Pest 4. 18 test files (≈68 cases) plus 52 ad-hoc scripts in `tests/` root. | No coverage of content CRUD, publishing or content types. |
| CI | `.github/workflows/{lint,tests}.yml`, but the git remote is **GitLab** | The workflows probably never run. `lint.yml` runs `--fix`. |
| Deployment | Production on **Hostinger** (`platform: hostinger`, `panel: hpanel`, `server: hcdn`). Compiled `public/build` is committed. | Shared hosting limits long-running processes (SSR, Reverb, queue worker). Needs confirmation. |
| Dependency vulnerabilities | `composer audit`: 0. `npm audit`: 0. `jenssegers/agent` is effectively unmaintained. | Clean. |

### Orphaned configuration and providers

These files reference packages that are not installed. They are inert today, but they mislead readers:
- **Config files:** `config/telescope.php`, `health.php`, `backup.php`, `geoip.php`, `notify.php`, `scout.php`, `authentication-log.php`.
- **Unregistered providers:** `TelescopeServiceProvider`, `LaravelHealthProvider` and `EventServiceProvider`.
- **A live consequence:** `AdminBackupController::createBackup` calls `backup:run`, which does not exist.

### Upgrade position

No framework or package upgrade is needed: the stack is current. The recommended dependency changes are **removals**:
- `react-hot-toast`, `dayjs`, `sweetalert2`
- `toastr.ts`
- the orphaned configs and providers
- (later) MDXEditor, replaced by Tiptap in Phase 4

---

## 3. Project structure

```
app/
  Console/Commands      GenerateVideoPreviews, RegisterDynamicRoutes, SyncIcons
  Enums                 AccountStatus, SuspendedContentVisibility, Font*, StorageDiskType, …
  Http/Controllers
    Admin/              31 controllers (ContentManager 2,836 lines, ContentType 1,135, …)
    Api/                ChatController, CommentController, ContentApiController, IconController
    Appearance/         Menus, MenuItems, Themes
    Auth/               starter-kit auth + MagicLink + PendingAccount
    Examples/           8 example controllers (unrouted dead code)
    Frontend/           FrontendController (1,246 lines), Sitemap, Robots, Welcome, ComingSoonPassword
    TestControllers/    PublicPageBuilderController (local-only routes)
  Http/Middleware       CheckPermission, CheckRole, CheckRoleOrPermission, Resource*Permission (unused),
                        EnsureAccountApproved, LanguageMiddleware, ComingSoonMiddleware, HandleInertiaRequests, …
  Models                31 models (ContentType 1,319 lines, User 676, …)
  PageBuilder/          a second PageBuilderData model + controller
  Services              ContentType*, DynamicContentTableService, DynamicRouteService, SeoService,
                        Translation*, AI/* (8 providers), Font*, Media/Video/Audio, ProtectedStorage, …
  Traits                HasPermissionChecking, Translatable, FileUploadTrait, HasFrontendUrl
database/migrations     88 files (4 `.skip`), including ~10 data-fix migrations
resources/js            394 files: pages/ (Admin, Public, Frontend, auth, settings, Dev, TestPreview,
                        Documentation, UserAccount, Customize), components/, layouts/ (8+), hooks/, contexts/
routes                  web.php (522 lines), api.php, auth.php, settings.php, pagebuilder.php, dev.php, channels.php (not loaded)
mdfiles/                40 loose markdown notes
```

**Code-size hotspots:**
- `ContentManagerController.php`: 2,836 lines, about 630 of them unrouted legacy methods.
- `ContentType.php`: 1,319 lines. Model, DDL engine and permission helpers in one class.
- `FrontendController.php`: 1,246 lines.
- Frontend: `ContentManager/Edit.tsx` 1,783 lines, plus three page-builder canvases of 1,000+ lines each.

---

## 4. How the application works

### 4.1 Request lifecycle

1. **`bootstrap/app.php`** appends to the `web` group, in order: `CheckDomain` → `LanguageMiddleware` → `ComingSoonMiddleware` → `HandleAppearance` → `HandleInertiaRequests` → `AddLinkHeadersForPreloadedAssets`.
2. **`HandleInertiaRequests::share`**, on every request, loads:
   - about 22 `GlobalSetting` values
   - languages and current language
   - frontend translations (and admin translations if logged in)
   - the full Ziggy route list
   - for logged-in users: all permissions, roles with permissions, and three admin badge counts
   - `Schema::hasColumn` checks
3. **`DynamicRouteServiceProvider`** registers routes for each content type at boot. These routes cannot be route-cached.
4. **Errors** (403/404/500/503) render an Inertia `Error` page, except for API and JSON requests.

### 4.2 Admin access chain

```
auth → verified → account.approved → permission:access-admin → (optional) permission:<slug>
                                                             → controller checkPermission() (some controllers)
```
Content Manager routes stop at `permission:access-content-manager`. **There are no further checks on publish, delete, ownership or content type** (see S-01).

### 4.3 Content storage and retrieval

- **Content types** (`content_types`) store their field schema twice: as JSON in `content_types.fields` and as rows in `content_type_fields`.
- **Each content type has its own physical table**, `content_{api_id}`, with one column per field plus system columns (`slug`, `status`, `seo_settings`, `created_by`, `updated_by`, `published_by`, `published_at`, timestamps, manual `deleted_at`).
- **Table changes run automatically.** Creating or saving a content type triggers `ContentType::createDynamicTable()` / `updateDynamicTable()` from model hooks.
- **Entries bypass Eloquent.** They are read and written with `DB::table()`, so they get no model events, no auditing and no casts.
- **Body content** is Markdown from MDXEditor, rendered on the client with `markdown-it` (`html:false`) and DOMPurify.
- **Translations** are stored as EAV rows in `translatable_contents` (type, id, language, field).
- **Taxonomies** live in `categories`/`tags`, scoped by a `content_type` column, and are linked through `content_categories`/`content_tags` with `categorizable_type = 'App\Models\ContentManager'`.

### 4.4 Publishing

- **Status values:** the table enum allows `draft | trash | published | archived`, but the code only writes `draft` and `published`.
- **Trash** is the manual `deleted_at` column.
- **No review step, no schedule runner, no revisions.**

### 4.5 Public pages

- **Hand-built section pages:** `/history`, `/culture`, `/geography` and `/{collection}/{identifier}` (Public/* pages).
- **Posts:** `/posts` and `/posts/{slug}`.
- **Authors:** `/author/{slug}`.
- **Dynamic content:** content-type routes via `DynamicRouteService` (Frontend/DynamicContent* pages).
- **Language** is chosen by `?lang=` and then held in the session. URLs are the same in every language.

### 4.6 Frontend–backend communication

- **Inertia page visits:** `useForm` (47 pages) or `router.*`.
- **Axios/fetch:** used in about 15 places (dashboard charts, sidebar, media, chat).
- **Ziggy `route()` helper** for URLs. **43 route names used in the frontend do not exist.**

---

## 5. Module inventory

Recommendation key:
- **Retain**: keep as is.
- **Improve**: incremental fixes.
- **Refactor**: restructure.
- **Replace**: new implementation.
- **Retire**: remove.

| # | Module | Purpose | Tables | Backend | Frontend | Permissions | Limitations / issues | Rec. |
|---|---|---|---|---|---|---|---|---|
| 1 | **Authentication** | Login, register, magic link, reset, verify, approval states | `users`, `sessions`, `password_reset_tokens`, `login_history` | `Auth/*`, `LoginRequest`, `EnsureAccountApproved`, `LogAuthenticationActivity` | `pages/auth/*` | guest / auth | Open self-registration assigns Editor; magic-link registration marks the email verified; 2FA not enforced; `Auth/ChangePassword` page missing | Improve |
| 2 | **Users** | Manage accounts, approval, suspension, content visibility | `users`, `user_roles`, `user_permissions` | `Admin/UserController` | `Admin/Users/*` (+ stray `.vue`, `.bak`) | `checkPermission` view/create/edit/delete-users | Super Admin takeover via update (S-02); `exists:roles` validation fails (S-05); tabs computed on paginated data | Refactor |
| 3 | **Roles and permissions** | CMS roles, permission CRUD, per-type permissions | `cms_roles`, `permissions`, `cms_role_permissions` | `CmsRoleController`, `PermissionController`, `AuthorizationServiceProvider`, middleware, trait | `Admin/CmsRoles/*`, `Admin/Permissions/*` | view/create/edit/delete-roles, *-permissions | Per-type matrix not enforced (S-01); 4 different Super Admin checks; uncached checks; duplicate assignments | Refactor (see ROLES_AND_PERMISSIONS_PLAN) |
| 4 | **Teams** | Team-scoped roles | `teams`, `team_user`, `user_roles.team_id` | `TeamController` | `Admin/Teams/*` (orphan in nav) | *-teams | Unused in practice; `exists:roles` validation fails | Retire, or defer until needed |
| 5 | **Content-Type Builder** | Define types and fields | `content_types`, `content_type_fields`, `content_*` | `ContentTypeController`, `ContentType` model, `ContentTypeService` (dead), `ContentTypeImportExportService` | `Admin/ContentTypes/*` (Create/Edit/LayoutEdit missing) | `manage-content-types` | Destructive table changes (D-01…D-04); system types deletable (D-03); bulk duplicate throws TypeError | Replace (DATABASE_AND_ARCHITECTURE_PLAN) |
| 6 | **Content Manager** | Create, edit, publish entries | `content_*`, `content_categories`, `content_tags`, `translatable_contents` | `ContentManagerController` (collection*/single*) | `Admin/ContentManager/{IndexCMS, Create, Edit, Show, SingleIndex, …}` | `access-content-manager` only | No per-action or ownership authorization; no workflow, revisions or autosave; publication dates lost; date override discarded | Refactor |
| 7 | **Categories and tags** | Global plus per-type taxonomies | `categories`, `tags`, pivots | `CategoryController`, `TagController`, ContentManager taxonomy methods | `Admin/ContentManager/Categories|Tags` (Create/Edit pages missing); `Admin/Categories|Tags` missing entirely | *-categories, *-tags | Global unique slugs; no FK on pivots; demo seed data; public filters not applied | Improve |
| 8 | **Media library** | Upload, folders, metadata, protected delivery | `media`, `media_folders`, `media_settings` | `MediaController`, `ProcessMediaUpload`, `ProtectedStorageService`, `PublicMediaController`, Video/Audio services | `Admin/Media/*`, `components/Media/*` | view/upload/edit/delete-media | Extension-only validation (S-08); body URL signing destroys articles (B-01); no usage tracking, no WebP | Improve |
| 9 | **Languages and translations** | Languages, UI string files, content translations, AI translation | `languages`, `translatable_contents`, `ai_translation_activities`, `ai_provider_configs` | `LanguageController`, `LanguageFileController`, `TranslationController`, `AITranslationController`, `TranslationService`, `AI/*` | `Admin/Languages/*`, `LanguageFiles/*` (Create crashes), `Translations/*` | *-languages, *-translations | Language held in the session; no per-language URLs or slugs; mixed-language fallback; plaintext key retrieval (S-10) | Refactor |
| 10 | **Fonts** | Upload, convert, assign fonts per language | `fonts`, `languages.{body,heading,ui}_font_id` | `FontController`, `FontService`, `FontDuplicateService`, conversion services (`WebFontEncoder`, `PureBrotliCompressor`), `ConvertFontJob` | `Admin/Fonts/*` (incl. `Duplicates`), `FontSettingsModal` | *-fonts | Reworked 31 Oct: fonts are referenced by ID, configured in 2 places, duplicates handled, versioned stylesheet | Retain |
| 11 | **Appearance (menus, themes, templates)** | Navigation menus, themes, templates | `navigation_menus`, `navigation_items`, `templates` | `MenusController`, `MenuItemsController`, `ThemesController`, `TemplateController` | `Admin/Appearance/*`, `Admin/Templates/*`, `Admin/Navigation` | `manage-appearance` (+ `Gate edit-settings` inside) | Templates not used when rendering; column-name typo `custom__id`; drag-and-drop menu builder not keyboard-accessible | Improve menus; retire templates |
| 12 | **Page builder** | Visual layouts | `page_builder_data` | `PageBuilderController` ×2, `PageBuilderContentController` | 3 canvases, `Admin/PageBuilderContent/*`, Dev/TestPreview | `access-content-manager` | Never rendered (key mismatch); disabled on every type | Retire |
| 13 | **Settings** | Global, CMS, media, URL structure, security, personalisation, AI providers, coming soon | `global_settings`, `cms_settings`, `settings`, `media_settings`, `personalisations` | `GlobalSettingController`, `GeneralSettingsController`, `AdminSettingController`, `CmsSettingController`, `MediaSettingsController`, `AdminPersonalisationController`, `AIProviderSettingsController` | `Admin/Settings/*` (≈10 screens) | view-settings / edit-settings / manage-settings (mixed) | 4 settings stores; uncached; dead hub cards | Refactor (single settings service) |
| 14 | **Audit and login history** | Admin activity visibility | `audits`, `login_history` | `AdminAuditController`, `AdminLoginHistoryController` | `Admin/Settings/AuditLogs`, `LoginHistory` | view-audits, view-login-history | Possibly stores secrets (S-09); `per_page` not capped; no pruning | Improve |
| 15 | **Backup** | DB/file backups | — | `AdminBackupController` | `Admin/Backup/*` | `manage-backups` | `backup:run` not installed; delete route name wrong | Replace (install spatie/laravel-backup) or retire |
| 16 | **Comments** | Public comments and moderation | `comments` | `Api/CommentController`, `Admin/CommentController` | `Admin/Comments/Index`, public widgets | `publish-posts|publish-pages` | Entry existence, published state and allowed setting not validated | Improve |
| 17 | **Live chat** | Visitor support chat | `chat_conversations`, `chat_messages` | `Api/ChatController`, `AdminChatController`, events | `ChatWidget`, `Admin/Chat/Index` | public / `manage-settings` | Transcripts readable by email (S-03); channels not registered | Improve or retire (business decision) |
| 18 | **Public website** | Reader-facing site | `content_*` | `FrontendController`, presenters, `DynamicRouteService`, `SeoService`, Sitemap/Robots | `Public/*`, `Frontend/*` (two rendering stacks) | public | Trashed entries leak (S-04); SEO is client-only; soft 404s; fake stats; per-item queries | Refactor |
| 19 | **Public content API** | JSON API | `content_*` | `ContentApiController` | — | public | No `deleted_at`/`published_at` filter; raw rows; crashes on bad paging | Improve |
| 20 | **Icons** | Lucide icon catalogue | `icons`, `lucide-icons.json` | `IconController`, `IconRenderService`, `SyncIcons` | Icon pickers | public / auth:sanctum | CPU DoS through uncapped `limit` (S-11) | Improve |
| 21 | **Dashboard** | Admin overview | — | `DashboardController` | `Admin/Dashboard/Index` | `view-dashboard` | Not role-tailored; quick links point to missing pages | Replace (role dashboards) |
| 22 | **Coming soon** | Pre-launch gate | `global_settings` | `ComingSoonMiddleware`, `ComingSoonPasswordController` | `coming-soon.tsx` | public | Reversible password storage; comparison not constant-time; runs ~9 uncached queries per request | Improve, or retire after launch |
| 24 | **System updates** (new 31 Oct) | Run pending migrations and whitelisted seeders from the admin; `php artisan app:update` for deploys | `migrations` | `SystemUpdateController`, `SystemUpdateService`, `AppUpdate` command, `config/system-update.php` | `Admin/System/Updates` | Super Admin plus `password.confirm` | Well guarded. Follow-ups N-01 (role reset seeder) and N-02 (backup, audit, long migrations) | Retain, improve |
| 23 | **Documentation / Dev / Examples** | Internal demos | — | `DocumentationController`, `Examples/*`, `TestControllers/*` | `Documentation/*` (+ `.vue`), `Dev/*`, `TestPreview/*`, `Customize/*` | various | Shipped in the bundle | Retire |

---

## 6. Architectural inconsistencies and duplication

1. **Two ways to change content-type tables:**
   - `ContentType::createDynamicTable/updateDynamicTable` is what's used.
   - `ContentTypeService` is never referenced, and is the only copy that adds `is_featured`, `view_count` and `comments_override`.
2. **Two content models:** physical `content_*` tables (used) and `dynamic_contents` JSON via the `ContentManager` model (0 rows, still queried by `PageBuilderController`).
3. **Two permission models:**
   - Relational permissions are enforced at the route level.
   - The JSON `cms_roles.content_type_permissions` is edited in the UI but never enforced.
4. **Four "who is Super Admin" checks:** `id === 1`, role slug `super-admin`, role name `'Super Admin'`, and `LIKE '%superadmin%'`.
5. **Four settings stores:** `settings`, `global_settings`, `cms_settings`, `media_settings`.
6. **Four ways of referring to a content entry:**
   - translations use the table name
   - taxonomies use `App\Models\ContentManager` plus `content_type`
   - the page builder uses `'content-manager'` or the api_id
   - comments use `content_type_id` plus `entry_id`
7. **Two public rendering stacks:** `pages/Public/*` (curated) and `pages/Frontend/*` (dynamic).
8. **Three page-builder canvases, three language/direction providers, three toast systems, three table components.**
9. **Gates redefined after registration:**
   - `registerDynamicPermissionGates()` defines a gate per permission slug.
   - Later `Gate::define` calls then redefine `access-admin` (as a role check) and the `manage-*` gates (adding an `admin` role bypass).
   - So `Gate::allows('access-admin')` and `permission:access-admin` can disagree.
10. **Providers registered twice:** `bootstrap/providers.php` and `->withProviders([...])` both list `AppServiceProvider` and `AuthorizationServiceProvider`. Laravel de-duplicates this, so it is harmless but confusing.

---

## 7. Testing and quality baseline

| Metric | Value |
|---|---|
| Pest test files | 18 (≈68 test cases) |
| Areas covered | auth flows, profile/password, admin authorization, the role/permission system, protected storage, public media URLs, video previews, the destructive-command guard |
| Areas **not** covered | content types, content create/update/publish/delete, taxonomies, the public frontend, the API, comments, chat, translations |
| Scratch scripts in `tests/` root | 52 (`test_*.php`, `.js`) plus `.bak` copies |
| TypeScript | 90 errors (TS2322 ×23, TS2339 ×19, casing TS1149 ×5, missing modules ×4, …) |
| ESLint | 1,941 errors and 30 warnings in 165 files (`no-useless-escape` 789, `no-unused-vars` 706, `no-explicit-any` 437) |
| `console.log` in admin code | 138, plus Echo configuration logged on every page in production |
| CI | GitHub Actions files in a GitLab-hosted repository |

---

## 8. Deployment observations (live site, 30 Oct 2026)

- **Hosting:** Hostinger edge (`server: hcdn`), PHP 8.4.27. Responses send `cache-control: no-cache, private` and are not edge-cached (`x-hcdn-cache-status: DYNAMIC`).
- **Security headers:** the only one is `content-security-policy: upgrade-insecure-requests`. There is no HSTS, `X-Frame-Options`, `X-Content-Type-Options` or `Referrer-Policy`, and `x-powered-by` is exposed.
- **Server-side rendering:** not running. The raw HTML contains an empty `<title data-inertia>`. After JavaScript runs, title, description, OG, canonical, hreflang and JSON-LD appear.
- **Homepage weight:**
  - HTML is about 209 KB, of which the Inertia props are 88.7 KB: Ziggy 42 KB (349 routes, 275 of them admin) and translations 40 KB.
  - JavaScript is 74 files and ≈930 KB compressed, including `mdx-editor` 473 KB, `recharts` 95 KB, `framer-motion` 41 KB and `dnd` 30 KB.
- **Content:** the homepage `stats` show 0 articles, 0 historical sites, 0 festivals and 0 wonders. `/history` and `/posts` are empty.
- **Sitemap:**
  - It lists `/page-one`, `/sample-page`, `/et-impedit-nemo-et` (faker text), three `*-copy-686d…` duplicates and `/about_us/aboutustitle`.
  - It lists no articles.
  - `/et-impedit-nemo-et` returns HTTP 200.
- **Language:**
  - Default language Sindhi (`<html lang="sd" dir="rtl">`).
  - hreflang `en_US` and `sd_PK` are invalid codes, and they point to `?lang=` URLs.
  - No Urdu alternate is emitted.

---

## 9. Changes since the audit (re-evaluation, 31 October 2026)

Compared `b0ecc608` → `c8349302` (all changes committed; working tree clean).

| Area | Change | Effect on this audit |
|---|---|---|
| Fonts and languages | Font foreign keys on `languages` (reversible migration); font settings consolidated; duplicate report and safe delete; versioned, preloaded and cached font CSS; fonts removed from shared Inertia props | M-20 and M-13 partly addressed; Fonts module now "Retain" |
| Database Updates (new) | Admin page plus `app:update` command to run migrations and whitelisted seeders | New module 24; new findings N-01, N-02; adds 2 more `id === 1` checks (S-07) |
| Hosting | Root `.htaccess` tracked: rewrites into `public/`, denies dotfiles, no directory listing | Confirms the document root is the project root on Hostinger; live checks show `.env`, `.git` and logs are blocked |
| Build | Lucide icons served in about 40 small lazy buckets | P-01 partly addressed (the editor, chart and drag-and-drop libraries are still preloaded on public pages) |
| Public site | Homepage, header and footer redesigned; WebP images; reduced-motion support; skip-link target `#main-content` | UX improvements; SEO-01 unchanged (head still client-only) |
| Tests | `LanguageFontSettingsTest` (6), `SystemUpdateTest` (7) | Q-01 partly addressed |
| Planning | `mdfiles/seo-plan/` (separate SEO audit and 7-phase plan) | SEO detail is delegated to that plan (see IMPLEMENTATION_ROADMAP) |
| Code health | `tsc` 90 → 82 errors; ESLint 1,941 → 2,002 errors | Mixed |

**Unchanged:** every core file behind the Critical and High backend findings (content manager, content types, public controllers, API, chat, media, users, roles, audit config, icons, bootstrap, scheduler). All P0 items remain open. The per-issue status table is in [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md#re-evaluation-31-october-2026).
