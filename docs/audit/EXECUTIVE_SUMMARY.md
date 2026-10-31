# Executive Summary: TheSindh.com CMS Audit

**Date:** 30 October 2026
**Type:** Read-only technical and functional audit. Nothing was changed.

**Detailed documents:**
- [Project audit](PROJECT_AUDIT.md)
- [Issues and root causes](ISSUES_AND_ROOT_CAUSES.md)
- [Security and performance](SECURITY_AND_PERFORMANCE.md)
- [Feature gaps](CMS_FEATURE_GAP_ANALYSIS.md)
- [Roles and permissions](ROLES_AND_PERMISSIONS_PLAN.md)
- [Database and architecture](DATABASE_AND_ARCHITECTURE_PLAN.md)
- [UI/UX](UI_UX_MODERNIZATION_PLAN.md)
- [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## Update: re-evaluation on 31 October 2026

After the latest changes (commit `c8349302`), the audit was repeated against the current code and the live site.

**Improved:**
- **Fonts:** language fonts are simpler and safer, duplicates can be cleaned up, and font files are cached.
- **Database Updates:** a well-protected admin page now applies updates without needing the server command line.
- **Hosting:** a tracked `.htaccess` blocks access to secret files on the live site; this was checked.
- **Public site:** the homepage design was refreshed.
- **Tests:** 13 new automated tests.
- **SEO:** a detailed SEO plan now exists in `mdfiles/seo-plan/`.

**Not yet changed:**
- All nine "most important problems" below are still present.
- The code behind them has not been touched.
- Phase 0 remains the recommended next step.

**Plan adjustments:**
- When permissions are fixed, the "reset roles" option in Database Updates must be updated too, or it would undo the fix.
- Database Updates should require a fresh backup and record who ran it.
- SEO work follows the new SEO plan, so the two plans don't compete.

---

## Current state

TheSindh.com is built on a **modern, supported technology stack**: Laravel 13, PHP 8.4, React 19 and Inertia. No known vulnerabilities were found in its third-party packages. A lot of functionality already exists:
- custom content types (History, Culture, Geography)
- a media library
- roles and permissions
- English, Sindhi and Urdu support with right-to-left layout
- AI-assisted translation
- comments, a live chat, and account approval

The problems are not the technology choice. They are in **how key parts were built**:
- **Permissions are configured but not enforced.** The screens let administrators restrict what each role can do, but the system does not check most of those settings.
- **The way content is stored is fragile.** Each content type gets its own database table, which the CMS restructures automatically whenever fields are edited. That has led to silent data loss.
- **Publishing is basic.** There is draft and published only: no review step, no version history, no autosave and no working scheduling.
- **Search engines see a blank page.** Titles, descriptions and previews only appear after JavaScript runs in the browser.
- **Several admin screens are broken or unfinished.**

The live site currently shows **no published articles**. This is good timing: the structural fixes can be made now at very low risk, before content volume grows.

---

## Most important problems

| # | Problem | Why it matters |
|---|---|---|
| 1 | **Any author or contributor can publish, edit or delete anyone's content.** The role settings that should prevent this are not enforced. | Unreviewed or altered material on a history and heritage site damages credibility. |
| 2 | **An Admin account can take over the Super Admin account** by changing its password. | Full platform takeover from a single compromised account. |
| 3 | **Editing a content type's fields can silently delete data:** featured flags, view counts, or a whole field's content if it is renamed. History, Culture and Geography can be deleted in one click, tables included. | Irreversible content loss from routine admin actions. |
| 4 | **Articles containing images display as a bare link** on the public site when media protection is on. | Breaks core publishing. Invisible inside the admin. |
| 5 | **Deleted or not-yet-due articles remain publicly reachable** by link, through the public API, and in the sitemap. | Content you removed is still out there. |
| 6 | **Visitors' support-chat conversations can be read by anyone who knows their email.** | Privacy breach. |
| 7 | **Uploaded files are checked by name only**, a likely route to malicious scripts running in an administrator's browser. | Account compromise risk. |
| 8 | **Search engines and social networks see an empty page title**; the sitemap lists test pages and no articles. | The site will struggle to be found. |
| 9 | **Several admin screens are broken**, and authors can lose unsaved work. | Lost productivity and frustration. |

---

## Main risks if nothing changes

- Data loss and unreviewed publishing, the moment real editorial work begins.
- Security incidents: account takeover, privacy breach of chat users.
- Poor discoverability in Google and on social media, especially for Sindhi and Urdu readers.
- Growing cost of change: every article published on the current structure makes the later restructuring harder.

---

## Recommended improvements

1. **Phase 0: Stabilise and secure** (about 2 weeks):
   - Enforce publishing and editing permissions.
   - Protect the Super Admin.
   - Stop the data-loss paths.
   - Fix the image bug.
   - Hide deleted content.
   - Secure the chat and uploads.
2. **Phase 1: Reliability** (about 2 weeks):
   - Repair broken admin screens.
   - Keep correct publication dates and enable scheduled publishing.
   - Make search engines see titles and descriptions, and clean the sitemap.
   - Cut public page weight by roughly two-thirds.
   - Warn authors before they lose unsaved work.
3. **Phase 2: Roles and permissions 2.0** (2–3 weeks):
   - Clear roles such as Managing Editor, Section Editor, Reviewer, Author, Contributor, Translator, Researcher, Media Manager and SEO Manager.
   - Assign modules and content sections to roles or individuals.
   - A permission matrix and a "what can this person do?" preview.
   - Everything enforced on the server.
4. **Phase 3: A sound content foundation** (4–6 weeks):
   - One reliable content store.
   - Full version history with restore.
   - Editorial workflow (Draft → Submitted → In review → Approved → Scheduled → Published).
   - Content locking.
5. **Phase 4: A modern writing experience** (4–5 weeks):
   - A block editor (Tiptap) with autosave, preview, footnotes and citations, internal linking and image credits.
   - Role-specific dashboards.
   - A proper media library with optimised images.
6. **Phase 5: Multilingual and search** (2–3 weeks):
   - Separate web addresses for Sindhi, Urdu and English.
   - Independent translation review.
   - Search that works in all three scripts.
7. **Phase 6 (later):**
   - Research features: timelines, maps, people and events, bibliographies and curated collections.
   - Analytics.
   - Optional AI suggestions (never silent edits, never invented facts or citations).

Estimated total for Phases 0–5: **about 76–109 developer-days**, with ±30–40% uncertainty in the later phases.

---

## Expected benefits

- **Trust:** only the right people can publish. Every change is recorded and can be undone.
- **Safety:** no more silent data loss; the confirmed security holes are closed.
- **Productivity:** a simple, guided writing flow; no lost work; clear review and approval.
- **Reach:** content visible to search engines and social networks in all three languages; faster pages on mobile.
- **Credibility:** footnotes, sources and image credits suited to historical and research content.
- **Maintainability:** less duplicated code, automated tests, and a structure future developers can understand.

---

## Implementation priorities

| Priority | What | When |
|---|---|---|
| **P0: Critical** | Security and data-loss fixes (Phase 0) | Immediately after approval |
| **P1: High** | Reliability, SEO basics (Phase 1); roles and permissions (Phase 2); content foundation and workflow (Phase 3) | Next |
| **P2: Medium** | Editor and author experience, media (Phase 4); multilingual URLs and search (Phase 5) | After the foundation |
| **P3: Enhancement** | Research visualisations, analytics, AI (Phase 6) | Later |

Corrective work (Phases 0–1) is kept separate from new features (Phases 2–6).

---

## Decisions requiring your approval

1. **Approve Phase 0** to start the security and data-safety fixes. This is recommended immediately.
2. **Content storage:** move to one shared content store (recommended), or harden the current per-type tables?
3. **Permissions:** extend the existing system (recommended), or adopt the Spatie package?
4. **Editor:** adopt Tiptap (recommended)?
5. **Web addresses:** Sindhi at the root with `/en/` and `/ur/` (recommended), or prefixes for all languages?
6. **Registration:** keep public sign-up (and which role new users get), or move to invitation-only?
7. **Retire unused modules:** page builder, templates, developer demo pages; decide on Teams and Live chat.
8. **Backups:** install application backups with off-site storage, or rely on hosting backups?
9. **Hosting:** confirm what the Hostinger plan allows (scheduled tasks, background workers, Node, staging site).
10. **SEO plan:** confirm that `mdfiles/seo-plan/` is the authoritative plan for SEO work (recommended).

---

## Readiness

| Phase | Ready to start? | What is needed first |
|---|---|---|
| Phases 0 and 1 | Yes, on approval | Every item has an identified cause and a test plan. |
| Phases 2–5 | No | The decisions above, plus read-only checks from production (listed in the roadmap). |

**One note for the team:** during the audit, other changes were being made in the same working copy (public homepage components, images, a rebuild). They were not part of this audit and were left untouched. Coordinate before implementation begins, so that work streams don't collide.
