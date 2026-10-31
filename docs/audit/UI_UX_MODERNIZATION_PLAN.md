# UI/UX Modernisation Plan

**Status:** Proposal for approval. Nothing is implemented.
**Related issues:** U-01, U-02, U-03, M-21, M-22, M-23, P-01, SEO-01 ([register](ISSUES_AND_ROOT_CAUSES.md))

The goal is a platform powerful enough for professional editors and researchers that a non-technical author can still use without help.

---

## 1. Current experience: findings

### 1.1 The author journey today (create and publish one article)

| Step | Screen | What the author sees | Problem |
|---|---|---|---|
| 1 | Sidebar → **Content Manager** | A table of *content types* and a "create content type" button | Jargon; this is the wrong level for an author |
| 2 | Choose the type | "Manage content for … (type: collection)", "View Content Type" button | Technical subtitle; a link into the schema builder |
| 3 | **Add** | An empty draft is created and they're redirected to Edit | The "Draft created" message never shows; errors display the raw exception text |
| 4 | Edit | Title, auto-slug, MDXEditor, sidebar (status, Published At, categories, tags, featured image, SEO) | No autosave, no unsaved-changes guard, no preview, no word count; "Published At" input is ignored (L-01); the locale tab shows a technical explainer; JSON fields appear as raw textareas |
| 5 | Publish | Select status and save | No review step; Contributors can publish (S-01) |

That is at least 4 clicks across 3 screens. The alternative "full Create form" has no SEO or date fields and redirects to the list without feedback, so that route takes 6–7 clicks.

### 1.2 Cross-cutting findings

| Area | Finding | Evidence |
|---|---|---|
| Broken screens | 43 invalid route names; missing page components; `LanguageFiles/Create` crash; broken dashboard quick links | U-01 |
| Navigation | Strapi-style terms; no "Articles" entry; orphaned screens (Teams, AI Providers, Navigation); all 8 settings pages share one permission | `app-sidebar.tsx` |
| Dashboard | Global totals and charts; no "my drafts", "awaiting review", "scheduled", "pending comments" | `Dashboard/Index.tsx` |
| Feedback | 19 `alert()`/`confirm()` calls; flash messages read on only 4 pages; 3 toast libraries | M-21 |
| Consistency | Forms built 4 ways (`useForm`, `router`, axios, fetch); 3 table components; mixed modals and pages; 8+ layouts with different padding; framer-motion entrance animation on every page; hard-coded colours | UI audit |
| Accessibility | ~35 icon-only buttons vs 15 `aria-label`s; placeholder-as-label in SEO fields; custom overlays without focus trap; drag-and-drop menu builder without a keyboard alternative; tiny uppercase labels | UI audit |
| RTL / i18n | 356 physical direction classes vs 0 logical; RTL patched in CSS; 3 providers write `dir`; mobile sheet hard-coded `side="left"`; only 22/88 admin pages translated; Nastaliq line-height not accommodated in compact inputs | M-23 |
| Mobile | Wide tables overflow; Publish far from content; double scroll in the content sidebar | UI audit |
| Settings sprawl | ~10 settings screens; fonts in 4 places; dead "#" cards | M-20 |
| Users | Role tabs computed per page; role assignment only on the Show page | M-22 |
| Code health | `Edit.tsx` 1,783 lines; three page-builder canvases; stray `.vue` and `.bak` files; 90 tsc errors | Q-01 |

---

### 1.3 Re-evaluation (31 October 2026)

**Improved since the audit:**
- **Fonts:** configured in 2 places instead of 4 (the font library, plus per-language roles: body, headings, UI). The duplicate-font report is a good example of plain-language explanations.
- **New admin pages follow the target conventions:**
  - `System/Updates`: sonner toasts from flash messages, typed confirmation, `t()` strings.
  - `Fonts/Duplicates`: AlertDialog, sonner, `t()` with placeholders.
  - Use these two as reference implementations.
- **Public site:**
  - redesigned homepage, header and footer
  - WebP images
  - `MotionConfig reducedMotion="user"`
  - a `#main-content` skip-link target
  - shared `PageHero` and `SectionHeading` components

**Still open:**
- U-01: 28 invalid route names, missing Categories/Tags/ContentTypes pages, the `LanguageFiles/Create` crash.
- U-02: `ui/Modal` casing.
- U-03: no unsaved-changes guard.
- About 20 `alert()`/`confirm()` calls.
- Author-facing jargon in navigation.
- Physical-direction CSS utilities.
- ESLint errors rose to 2,002 with the new code. Lint new files before merging.

## 2. Design principles

1. **Author-first language.** "Articles", "History entries", "New article". Technical concepts (API ID, content-type kind, JSON) are visible only to users with `content_types.manage`.
2. **One way to do each thing.** One editor screen for create and edit, one table component, one form pattern (Inertia `useForm`), one toast system (sonner), one dialog (Radix AlertDialog), one upload component.
3. **Never lose work.** Autosave, an unsaved-changes guard, revisions, and restore.
4. **Server-enforced, UI-reflected permissions.** Buttons and menu items come from the same `can` map the server enforces.
5. **RTL and multilingual by construction.** Logical CSS properties, `dir` per locale, translated UI strings, appropriate Arabic-script fonts.
6. **Accessible by default.** WCAG 2.2 AA: labels, focus management, keyboard paths, contrast, no colour-only status.
7. **Calm interface.** Remove decorative per-page animations from the admin, use design tokens instead of hard-coded colours, and keep visual hierarchy consistent.

---

## 3. Information architecture (admin)

```
Dashboard                         (role-specific)
Content
  ├─ All content                  (cross-type list: my drafts / needs review / scheduled / published)
  ├─ Articles                     (one entry per content type the user is allocated)
  ├─ History · Culture · Geography · …
  ├─ Collections                  (Phase 6)
  └─ Categories & tags
Editorial
  ├─ Review queue
  ├─ Calendar
  └─ Comments
Media library
Research (Phase 6)                Sources · Places · People · Events · Timelines
Translations                      (queue by language & status)
SEO                               Redirects · Sitemaps · Defaults
Administration                    (Admins only)
  ├─ Users · Roles & access
  ├─ Content types                (renamed from "Content-Type Builder")
  ├─ Languages & fonts
  ├─ Appearance (menus, homepage)
  ├─ Settings                     (one area, tabbed: General · Media · URLs · Security · Integrations/AI · Coming soon)
  └─ Audit log · Login history · System (backups)
```

**Visibility:**
- Each item appears only when the user's effective permissions allow it.
- Direct URLs return a friendly 403 page.
- The "Content" group lists only the content types allocated to the user.

---

## 4. Editor experience

### 4.1 Editor technology (decision F3)

| Option | Licence | Data format | React integration | Footnotes / custom blocks | Bundle | Verdict |
|---|---|---|---|---|---|---|
| **Tiptap 2/3 (recommended)** | MIT core (paid Pro extensions optional) | ProseMirror JSON (+ HTML export) | First-class (`@tiptap/react`) | Custom nodes straightforward; footnote extensions exist | Moderate, tree-shakable | ✅ Best fit |
| Raw ProseMirror | MIT | ProseMirror JSON | Manual | Full control | Small | Too much plumbing |
| Lexical (MDXEditor's base) | MIT | Lexical JSON | First-class | Possible, but fewer ecosystem nodes | Moderate | Viable second choice |
| MDXEditor (current) | MIT | Markdown | Yes | Awkward (Markdown limits) | Heavy (≈473 KB gz) | ❌ Replace |
| Editor.js | Apache-2.0 | Block JSON | Wrapper | Plugin-based | Small | Weaker inline formatting and RTL |

**Data format:**
- Store **ProseMirror JSON** as the source of truth, per locale.
- Store a **sanitised HTML render** (generated server-side or on save), used by the public site and by server-side SEO.
- Store **plain text** for search and word count.

**Migration:**
- Existing Markdown is converted once via markdown-it → HTML → Tiptap `generateJSON`.
- Production content volume is near zero, so this is cheap.

**Public bundle impact:** the editor is never shipped to public pages (P-01).

### 4.2 Editor feature set

| Group | Features | Phase |
|---|---|---|
| Writing | Paragraph, H2–H4, bold/italic/underline, lists, links, blockquote, code, horizontal rule; slash command menu; drag handles; markdown shortcuts | 4 |
| Media | Image block (from the library, with alt/caption/credit required), gallery block, video/embed (YouTube, Vimeo, Facebook; allow-listed), file attachment | 4 |
| Research | **Footnote** node (auto-numbered, rendered as notes plus a reference list), **citation** node linked to `sources` (CSL-formatted bibliography at the end), callout (note/warning/quote), pull-quote | 4 / 6 |
| Linking | Internal link picker (search entries by title in any language → stable entry ID link that survives slug changes) | 4 |
| Tables | Insert table, header row, merge (basic) | 4 |
| Structure | Document outline panel (from headings), word count, reading time, language direction per block (`dir="auto"`) | 4 |
| Safety | Autosave every 10 s idle / 60 s max to a draft revision; unsaved-changes guard (Inertia `before` plus `beforeunload`); conflict banner if someone else saved; lock indicator | 1 (guard) / 4 |
| History | Revisions panel (who, when, note), compare (side-by-side), restore | 3/4 |
| Preview | Live preview pane, or a new tab showing the public template, per locale and device width | 4 |
| Focus | Distraction-free mode (hide sidebars), keyboard shortcuts cheat-sheet | 4 |
| Templates | Per-type writing templates (for example a "Historical place" skeleton with sections) | 4 |
| Collaboration | Editorial comments anchored to text ranges (stored in `entry_comments`), resolve/unresolve | 4 |

### 4.3 Editor layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ← Articles   Title of the article…            Saved 10:42 ✓   [Preview] [Submit for review ▾] │
├───────────────────────────────────────────────┬──────────────────────────┤
│ [SD] [EN] [UR] (translation status dots)      │ Status: Draft            │
│                                               │ Author / Assignee        │
│  Title (large)                                │ Publish: Now | Schedule  │
│  Slug: /tareekh/… ✎                           │ Categories / Tags        │
│                                               │ Featured image           │
│  Body (Tiptap)                                │ Excerpt                  │
│   / slash menu, drag handles                  │ ▸ SEO (title 0/60, desc 0/160, preview) │
│                                               │ ▸ Sources & footnotes    │
│                                               │ ▸ Revisions              │
│  842 words · 4 min read · Outline ▾           │ ▸ Advanced (admins)      │
└───────────────────────────────────────────────┴──────────────────────────┘
Mobile: sidebar becomes a bottom sheet; primary action button sticky at bottom.
```

- **The primary action changes with the user's permission:** "Submit for review" (Contributor/Author), "Approve", "Publish" or "Schedule" (Editor).
- **Advanced fields** (raw JSON, custom fields, page-builder toggles) are collapsed, and visible only to administrators.
- **Every field** has a visible `<label>`, help text and an inline error. A summary of errors appears at the top, with scroll-to-first-error.

---

## 5. Dashboards (role-specific)

| Role | Widgets |
|---|---|
| Author / Contributor / Researcher | "New article" button; My drafts; Returned with changes; Submitted (waiting); Recently published (mine); Tips |
| Reviewer / Section Editor | Review queue (by age); Assigned to me; Scheduled this week (my sections); Pending comments |
| Managing Editor | All the above across sections; editorial calendar mini-view; translation backlog by language; stale drafts |
| SEO Manager | Missing meta, missing alt text, broken links (Phase 6), top pages |
| Admin / Super Admin | Pending user approvals; security notices (failed logins, new admins); system health (queue, scheduler last run, backups); access changes |

All widgets respect permissions. Counts are cached for 60 s.

---

## 6. Content listing

- **One `DataTable` component** (TanStack Table or the existing shadcn table, standardised):
  - server-side pagination, sort and filter
  - saved views ("My drafts", "Needs review")
  - column chooser
  - bulk actions bar (each action authorised per row)
  - empty, loading and error states
  - responsive card layout on mobile
- **Filters:** status, author, assignee, category, tag, language status, date range, featured.
- **Row actions:** edit, preview, duplicate, submit/approve/publish (by permission), trash.
- **Trash view:** restore and permanently delete (permission-gated), plus a retention note.

---

## 7. Media library

- **Upload:** grid/list toggle; drag-and-drop anywhere; upload progress; client-side resize hints.
- **Required metadata at upload:** alt text (per language), caption, **credit and licence**, source. The upload queue shows any missing fields.
- **Detail panel:** variants (WebP sizes), dimensions, "Used in" list (from `media_usages`), replace-file (keeps the ID), and copy URL.
- **Safe delete:** blocked when the file is in use, unless forced by an Admin with a list of affected entries.
- **Duplicate detection** on upload (checksum) offers "use existing".
- **One upload component** across the library, pickers and featured image (replacing FilePond + Dropzone + sweetalert2).

---

## 8. Roles and access UI

As specified in [ROLES_AND_PERMISSIONS_PLAN §9](ROLES_AND_PERMISSIONS_PLAN.md):
- permission matrix
- module allocation
- user access tab with exceptions
- effective-permission preview
- access change log

---

## 9. Editorial workflow UI

- **Status chips** with icon and text (never colour alone).
- **Submit dialog** with an optional note to the reviewer.
- **Review mode:** a read-only view with inline comments; "Request changes" (comment required) or "Approve".
- **Calendar:** a month/week view of scheduled and published items; drag to reschedule (permission-gated, with a keyboard alternative).
- **Notifications:** in-app bell plus optional email, for submitted, changes requested, approved, published, and mentions.
- **Lock indicator:** "Being edited by Ayesha (2 min ago)", with "Request edit" or "Take over" (Editors).

---

## 10. Global UX infrastructure

| Item | Implementation |
|---|---|
| Feedback | One flash → sonner bridge in the app shell; AlertDialog replaces every `alert()`/`confirm()`; friendly error messages (no raw exceptions) |
| Command palette | `cmdk` (already installed): search entries, users and media; navigate; quick actions ("New article", "Go to review queue"); `⌘K` / `Ctrl+K` |
| Keyboard shortcuts | Save (`⌘S`), Preview (`⌘⇧P`), Publish dialog, palette; a shortcuts help sheet (`?`) |
| Theme | Keep light/dark; design tokens on `:root`; remove hard-coded colours and decorative entrance animations from admin pages |
| Layout | One admin layout (sidebar + header + content width rules); remove `AdminLayout`/`app-layout` duplication |
| Forms | `useForm` everywhere; shared `Field` component (label, help, error, required marker, character counter) |
| Tables | One `DataTable` |
| Loading | Skeletons for lists; Inertia progress bar; optimistic toggles where safe |

---

## 11. RTL, typography and i18n

- Replace physical utilities with logical ones (`ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`/`text-start`), and remove the `.rtl .ml-auto` overrides in `language.css`.
- **One** language/direction provider. Delete the other two.
- Sheets, drawers and popovers take their side from `dir`.
- **Fonts:**
  - A Naskh UI face for Sindhi and Urdu admin text (for example Noto Naskh Arabic, which covers the Sindhi letters).
  - Nastaliq (Noto Nastaliq Urdu) optional for Urdu reading on the public site.
  - Input heights and line-heights adjusted for Arabic script.
  - Fonts self-hosted for performance.
- **Strings:** extract all admin strings to translation files, with a lint rule against untranslated literals in JSX (gradual).
- **Numbers and dates** use `Intl` with the locale (Sindhi/Urdu digits optional; owner decision).

---

## 12. Accessibility checklist (target: WCAG 2.2 AA)

- Every icon-only button has an `aria-label` or visible text.
- All inputs have associated labels. Placeholders are examples, never labels.
- Custom overlays are replaced with Radix Dialog/Popover (focus trap, `aria-modal`, Escape to close).
- Drag-and-drop has keyboard alternatives (move up/down buttons). `@hello-pangea/dnd` already supports the keyboard; the menu builder must be migrated to it.
- Colour contrast ≥4.5:1, with focus rings visible in both themes.
- Status communicated by text and icon, not colour alone. Charts get data tables.
- Automated checks: `eslint-plugin-jsx-a11y` plus axe in Playwright smoke tests (Phase 4).

---

## 13. Public website UX

- **SEO:** server-rendered head tags (SEO-01). Valid hreflang. Per-language URLs (Phase 5).
- **Article page:**
  - readable measure (60–75 characters per line in English; wider line-height for Arabic script)
  - table of contents for long articles
  - footnotes and bibliography
  - image credits
  - related entries (by terms and relations)
  - breadcrumb with BreadcrumbList schema
  - share
  - language switcher that keeps the current page
- **Listings:** working category and tag filters (M-15), real pagination, empty states, and real counts instead of the hard-coded population and zero stats.
- **Search:** a results page across languages, with filters by type.
- **Performance:** public bundle ≤250 KB compressed; responsive WebP images; no editor, chart or drag-and-drop code (P-01).
- **Remove** dummy pages from the sitemap and their routes (SEO-01).

---

## 14. Delivery plan (UI-specific)

| Phase | UI deliverables | Acceptance criteria |
|---|---|---|
| 1 | Fix the U-01 screens; casing fix; unsaved-changes guard; global flash/toast; replace `alert()`; plain-language sidebar labels; hide technical controls from non-admins; "New article" quick action | 0 invalid route names (CI check); every admin GET route renders for Super Admin; no `alert(` in `resources/js` |
| 2 | Roles and access UI (matrix, allocation, preview) | Matrix changes reflected in the server decision on the next request |
| 3 | Workflow UI (status chips, submit/review/approve, review queue) on the existing editor | A Contributor cannot see the Publish action; the full workflow runs end-to-end in a browser test |
| 4 | Tiptap editor, autosave, revisions, preview, footnotes/citations, media library upgrade, DataTable, role dashboards, command palette, RTL logical-property migration, accessibility pass | An author creates, submits and gets an article published without help in a moderated usability test (5 participants, ≥4 succeed unaided); axe: 0 serious violations on key screens |
| 5 | Public multilingual UX, search page, article template upgrades | Lighthouse mobile ≥80 performance, ≥95 accessibility and SEO on the article template |

**Usability validation:** before and after Phase 4, run a 30-minute task-based session with 3–5 real authors (Sindhi- and Urdu-first included). Record the time to publish a draft and the number of help requests.
