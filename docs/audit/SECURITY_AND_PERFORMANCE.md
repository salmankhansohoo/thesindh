# Security and Performance Report

**Audit date:** 30 October 2026. Read-only. No intrusive or destructive testing was performed against production.
Issue IDs refer to [ISSUES_AND_ROOT_CAUSES](ISSUES_AND_ROOT_CAUSES.md).

---

## 1. Security posture summary

| Control | Status | Notes |
|---|---|---|
| Dependency vulnerabilities | ✅ Clean | `composer audit`: 0 advisories. `npm audit` (prod and full): 0. `jenssegers/agent` is unmaintained. |
| CSRF | ✅ | Laravel defaults. No CSRF exceptions. `statefulApi()` gives same-origin API calls session-plus-CSRF protection. |
| SQL injection | ✅ Mostly | Query builder is used throughout. Dynamic table and column names come from admin-defined content types and are regex-checked. One `addslashes` default-value interpolation in `ContentType.php:330-339` is admin-only (low). |
| Mass assignment | ⚠️ | `User::$fillable` includes `account_status`, `approved_by` and `created_by`. Current controllers pass explicit arrays, so this is not exploitable today, but it is fragile. |
| XSS (rendering) | ✅ / ⚠️ | Markdown is rendered with `html:false` plus DOMPurify. **Risk via uploads** (S-08). Paginator labels rendered raw (`DynamicContentListing.tsx:168`, suspected via editable language files). |
| Authentication | ⚠️ | Login throttling is present (starter kit). Magic links are signed, single-use (`Cache::pull`) and expire after 10 minutes. 2FA UI exists but is not functional or enforced. Registration is open (M-02). |
| Authorization | ❌ | S-01, S-02, S-05, S-06 and S-07. |
| Session | ⚠️ Verify | `.env.example` sets `SESSION_ENCRYPT=true` and `SESSION_SECURE_COOKIE=true`; config defaults are false/null. Live cookies are `secure; httponly; samesite=lax`, which is good. Confirm production `.env`. |
| Security headers | ❌ | Only `upgrade-insecure-requests` CSP is present. No HSTS, XFO, nosniff (except media) or Referrer-Policy. `x-powered-by` is exposed (M-03). |
| Rate limiting | ⚠️ | Auth, chat, comments and the coming-soon password are throttled. The **`api` group is not** (S-11). |
| File uploads | ❌ | Extension-only check; content-sniffed serving (S-08). |
| Sensitive data exposure | ❌ | S-03 (chat), S-04 (trashed content), S-09 (audit), S-10 (2FA columns, AI keys), M-04 (route map). |
| Audit logging | ⚠️ | Auditing covers users, roles, permissions and settings, but **not content**. No log for permission changes initiated through the role pivot (`sync` bypasses model events). No retention policy. |
| Debug exposure | ✅ Verify | `APP_DEBUG=false` in `.env.example`. Debugbar is a dev dependency. Debug routes are local-only. Confirm production uses `composer install --no-dev` and `APP_ENV=production`. |
| Secrets in repo | ✅ | No `.env` tracked. AI keys are stored encrypted in the DB (but retrievable; S-10). |

---

## 2. Confirmed vulnerabilities

Ordered by priority. Full detail is in the issue register.

| ID | Title | Severity | Confidence | Exploit precondition | Fix summary |
|---|---|---|---|---|---|
| S-01 | Content actions not authorized beyond `access-content-manager` | Critical | High (code + DB) | Any Contributor/Author account | Content Policy with per-action and ownership checks |
| S-02 | `edit-users` can change the Super Admin's credentials | Critical | High | An Admin-role account | User Policy based on rank; `password.confirm` |
| S-03 | Chat transcripts readable and writable by email | Critical | High | Knowing a visitor's email | Conversation token cookie |
| S-04 | Trashed and future entries served publicly | Critical | High | Knowing a URL or ID (IDs are sequential) | Shared visibility scope |
| S-08 | Upload extension check plus MIME-sniffed serving | High | Medium-High (not exploited) | An `upload-media` account (Author/Contributor) | Validate content, re-encode, fixed Content-Type, sandbox CSP |
| S-10 | 2FA columns serialised; AI keys retrievable | High | High | An admin session / `manage-settings` | `$hidden`, Resources, masked keys |
| S-11 | Icons API CPU DoS; no API throttle | High | High | None (anonymous) | Cap, cache, throttle |
| S-05 | Role validation failure plus a missing guard in `store()` | High | High | `create-users` | `exists:cms_roles` plus a central guard |
| S-06 | Duplicate role rows defeat revocation | High | High (DB) | — | De-duplicate plus a generated unique key |
| S-07 | Inconsistent Super Admin checks; `id === 1` bypass | High | High | — | `isSuperAdmin()` plus `Gate::before` |
| M-12 | Chat broadcast channels public and unregistered | Medium | High | Reverb/Pusher enabled | Register private channels |
| M-05 | SSRF guard only at save time | Medium | High | `manage-settings` | Validate per request; no redirects |
| M-06 | Comments accepted for any entry ID | Medium | High | None | Validate the target |
| M-07 | Content API 500s on bad paging | Low-Med | High | None | FormRequest bounds |
| M-24 | Coming-soon password reversible; non-constant-time compare | Medium | High | — | Hash plus `hash_equals` |
| M-25 | Magic-link timing reveals whether an account exists | Low | Medium | None | Queue the mail |
| M-26 | `public/.DS_Store` downloadable | Low | High | None | Remove |

### 2.1 Re-evaluation (31 October 2026)

- **All vulnerabilities in the table above are still open.** The affected files are unchanged at `c8349302`.
- **S-07 is worse:** 9 `id === 1` checks, including the new Database Updates page and the dashboard notice.
- **New Database Updates feature (N-01, N-02):**
  - Access control is good: Super Admin only, `password.confirm`, `throttle:6,1`, seeders whitelisted, typed RESET confirmation, cache lock.
  - Remaining gaps:
    - no backup is required before migrating
    - the action is recorded in the file log, not the audit trail
    - raw exception text is shown
    - the `roles-permissions` reset seeder can undo permission fixes
- **Root `.htaccess` (new), checked passively on the live site:**
  - `/.env`, `/.git/config` and `/storage/logs/laravel.log` return 403.
  - `/composer.json` and `/artisan` return 404.
  - Paths such as `/vendor/autoload.php`, `/config/app.php` and `/routes/web.php` return **200**, but the body is the site's own HTML shell, not the file. This is the soft-404 defect (SEO-01), not file exposure.
- **Live headers unchanged:** `x-powered-by: PHP/8.4.27` is still sent; no HSTS, XFO or nosniff (M-03).
- **Fonts:** font file uploads still validate `mimes:` against the allowed font formats with a 5 MB limit. The new duplicate-deletion endpoint is permission-checked (`delete-fonts`), only accepts IDs from the server's own report, and confines file deletion with `realpath` to the font folders.

## 3. Potential risks needing verification

| ID | Risk | How to verify safely |
|---|---|---|
| S-09 | Audit rows contain password hashes or secrets | Read-only SQL on production: `SELECT COUNT(*) FROM audits WHERE old_values LIKE '%password%' OR new_values LIKE '%password%' OR new_values LIKE '%coming_soon%'` |
| B-01 | Article bodies replaced by URLs | On staging, publish an entry with an inline image and view it publicly. Check `media_settings.protect_media_storage` in production. |
| D-05 | Content types without tables in production | `SELECT api_id, table_name FROM content_types` and compare with `SHOW TABLES LIKE 'content_%'` |
| D-04 | Unique index growth on content tables | `SHOW INDEX FROM content_history` on production |
| M-29 | ffmpeg protocol abuse via crafted uploads | Review only. Add `-protocol_whitelist`; do not test on production. |
| B5 | Production session encryption and secure cookie | Check the production `.env` (`SESSION_ENCRYPT`, `SESSION_SECURE_COOKIE`) |
| B4 | Debugbar and `APP_ENV` in production | `composer show --no-dev` on the server; the `APP_ENV` value |
| Paginator XSS | `link.label` rendered as HTML; labels editable through language files | Code review of `LanguageFileController` sanitisation |
| Analytics IDs | GA/Pixel IDs interpolated into inline scripts (`Frontend/Welcome/Index.tsx:158`) | Confirm no admin input writes them, or validate the format |

## 4. Security remediation plan

**Phase 0 (immediate, about 1.5 weeks):**
- S-01, S-02, S-03, S-04, S-05, S-06, S-07, S-08, S-09, S-10, S-11
- M-03 (headers)
- M-04 (Ziggy filter)
- `public/.DS_Store` removal

**Phase 1:**
- M-05, M-06, M-07, M-12, M-24, M-25, M-29
- Audit coverage for content and permission changes, plus retention

**Phase 2:**
- RBAC 2.0 with Policies everywhere and an access-matrix test suite (ROLES_AND_PERMISSIONS_PLAN)

**Ongoing:**
- `composer audit` / `npm audit` in CI
- Dependency review each quarter
- Remove unused packages

### Security headers baseline (to add as middleware)

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Frame-Options: DENY                      (or CSP frame-ancestors 'none'; admin must not be framed)
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: (report-only first; tighten after inventorying inline scripts and Vite assets)
```

---

## 5. Performance findings

### 5.1 Measured

| Finding | Measurement | Cause | Fix | Target |
|---|---|---|---|---|
| P-01: public JS weight | Homepage: 74 JS files, ≈930 KB compressed. `mdx-editor` 473 KB, `recharts` 95 KB, `react-vendor` 60 KB, `lucide-dynamic` 49 KB, `framer-motion` 41 KB, `dnd` 30 KB. | `manualChunks` in `vite.config.ts:31-65` pulls shared modules into vendor chunks that the entry imports statically | Remove or narrow `manualChunks`; keep the editor and charts out of public imports; drop unused libraries | ≤250 KB compressed on public pages |
| HTML payload | Homepage HTML 209 KB; Inertia props 88.7 KB (Ziggy 42 KB, translations 40 KB) | Full route list and translations shared on every page | Filter Ziggy for guests; serve translations as a cacheable versioned JSON file, or lazily | Props ≤20 KB |
| Server time | `x-hcdn-upstream-rt` 0.185 s on the homepage; total 0.5–1.7 s from the audit location; `DOMContentLoaded` about 3.7 s on a cold load (one sample) | About 30 uncached queries per request; not edge-cached (`cache-control: no-cache, private`) | Settings cache (M-13); page caching for guests once locale URLs exist (SEO-02) | TTFB ≤200 ms |
| Build output | `public/build`: 14 MB, 2,006 files, committed to git | Assets committed with no cleanup | Build in CI/deploy; stop committing build output (or prune it) | — |

**Re-measured 31 Oct:**
- The live homepage `Link` header still preloads `mdx-editor`, `recharts`, `dnd` and `framer-motion` (57 module preloads), so P-01 is still open.
- The large `lucide-dynamic` chunk is gone, replaced by about 40 lazy icon buckets.
- Font CSS is now versioned and cached, and font files get `Cache-Control: public, max-age=604800`.
- Shared props no longer include font settings.

### 5.2 Confirmed by code (not timed: the local DB is empty)

| Finding | Evidence | Fix |
|---|---|---|
| About 22 + 9 uncached `GlobalSetting` queries per request, plus `Schema::hasColumn`/`hasTable` (information_schema) queries | `HandleInertiaRequests.php:72-106, 182-218`; `ComingSoonMiddleware` | One cached settings map; remove schema checks |
| Permission resolution: 2–4 queries per `hasPermission`, many per admin page (sidebar plus props); all permissions loaded at boot for dynamic gates | `User.php:327-375`; `AuthorizationServiceProvider.php:95` | Memoised permission set per request, cached per user with a version key |
| Admin badge counts (chat, comments, pending users) on every admin request | `HandleInertiaRequests.php:210-220` | Lazy props, or cache for 60 s |
| N+1 in the frontend presenter (fields, translations, languages per row) | `ContentManagerFrontendPresenter.php:40,61-71` | Batch loading |
| Admin listing selects `e.*`, including longtext bodies | `ContentManagerController.php:1261-1283` | Column projection |
| Public queries `ORDER BY COALESCE(published_at, created_at)` cannot use an index; no composite `(status, deleted_at, published_at)` index | Dynamic table DDL | Composite index; non-null `published_at` |
| Leading-wildcard `LIKE` search | 3 locations | FULLTEXT (ngram) / Scout |
| Sitemap: uncached `SELECT *` across all types | `SitemapController` | Cache (1 h) and select columns |
| `ALTER TABLE MODIFY` on every column per field save | `ContentType.php:322-339` | Changed columns only (Phase 0); no DDL (Phase 3) |
| Icons: 495 KB JSON parsed per icon | `IconRenderService.php:57-107` | Parse once; cache |
| Synchronous `view_count` UPDATE per view | `FrontendController.php:915-917` | Queue, or batch from cache |
| Dynamic routes registered per boot; not cacheable | `DynamicRouteServiceProvider` | Single resolver route |

### 5.3 Hypothetical (not measured)

- **Image delivery:** thumbnails are generated in the original format, with no WebP/AVIF and little `srcset` (about 8 uses). Likely a significant LCP cost once articles carry photos.
- **Queue:** `database` queue with no confirmed worker on Hostinger. Media processing and font conversion jobs may never run. Verify.
- **Animation:** framer-motion entrance animations on almost every admin and public page; perceived slowness on low-end devices.
- **Library duplication:** duplicated libraries add weight, but the effect is currently masked by the chunking problem.

### 5.4 Core Web Vitals

Not formally measured: there was no field data or Lighthouse run against production during the audit. Recommended for Phase 1:
- Lighthouse CI (mobile) on `/`, a listing and an article, budget-gated.
- Search Console Core Web Vitals once articles are published.

### 5.5 Performance remediation plan

| Phase | Items | Expected effect |
|---|---|---|
| 0 | S-11 (icons cap and cache), API throttle | Removes the DoS vector |
| 1 | P-01 chunking; settings cache; Ziggy filter; remove Schema checks; presenter batching; sitemap cache; composite indexes | Public JS cut by an estimated 60–75%; about 25 fewer queries per request |
| 3 | Shared entries model with indexed generated columns; revisions written asynchronously | Predictable query plans; no DDL locks |
| 4 | Image pipeline (WebP plus `srcset`, sizes); lazy media | Faster LCP |
| 5 | Locale-prefixed URLs enabling guest page caching (edge or `Cache-Control: public, s-maxage`); FULLTEXT search | Large TTFB reduction; faster search |
