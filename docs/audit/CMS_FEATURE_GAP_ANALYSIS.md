# CMS Feature Gap Analysis

**Status:** Proposal for approval.

Every row is checked against the code. "Missing" means the implementation was searched for and not found.

## Key

**Status:**

| Symbol | Meaning |
|---|---|
| ✅ | Exists and works |
| ⚠️ | Exists but is partial or broken |
| ❌ | Missing |

**Value:** business value for TheSindh.com, rated H, M or L.

**Effort:**

| Code | Size |
|---|---|
| S | 1 day or less |
| M | 2–5 days |
| L | More than 5 days |

**Priority** follows the [roadmap](IMPLEMENTATION_ROADMAP.md): P0 critical, P1 high, P2 medium, P3 enhancement.

---

## 1. Content authoring and editor

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Rich text editing | ⚠️ | MDXEditor (Markdown). Heavy, and weak at footnotes and blocks | H | L (Tiptap) | P2 |
| Headings and document outline | ⚠️ | Headings yes; no outline panel | M | S | P2 |
| Tables | ⚠️ | Markdown tables via MDXEditor | M | — | P2 |
| Images in body | ⚠️ | Inserted as absolute `/media/` URLs; **body corrupted on public render** (B-01) | H | S (fix) | **P0** |
| Galleries | ⚠️ | Gallery field type exists; not a body block | M | M | P2 |
| Video and embeds (YouTube etc.) | ❌ | — | M | S | P2 |
| Quotes and callouts | ⚠️ | Blockquote only | M | S | P2 |
| **Footnotes and citations** | ❌ | — | **H** (research credibility) | M | P2 |
| Internal article linking (search-and-link) | ❌ | Manual URLs only | H | M | P2 |
| Reusable content blocks | ❌ | — | L | M | P3 |
| Slash commands | ❌ | — | M | S (Tiptap) | P2 |
| Drag-and-drop blocks | ❌ | — | M | S (Tiptap) | P2 |
| **Autosave** | ❌ | U-03 | H | M | P1 (guard) / P2 (autosave) |
| **Unsaved-changes protection** | ❌ | U-03 | H | S | **P1** |
| **Revision history and restore** | ❌ | L-03 | H | M | P1/P3 phase |
| Version comparison | ❌ | — | M | M | P2 |
| Live preview | ⚠️ | Preview from the listing only; not in the editor | H | S | P1 |
| Word count and reading time | ❌ | — | M | S | P2 |
| Distraction-free mode | ❌ | — | L | S | P2 |
| Writing templates per type | ❌ | — | M | M | P2 |
| Slug auto-generation | ✅ | Edit page, editable | — | — | — |
| SEO fields with SERP preview | ⚠️ | Present in Edit, missing from Create; no labels or counters | H | S | P1 |
| Featured image picker | ✅ | FilePond-based | — | — | — |
| Category and tag selection | ✅ | Edit sidebar (validation missing; M-10) | — | — | — |
| Editorial comments | ❌ | — | M | M | P2 |

## 2. Content types and structure

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Admin-defined content types | ⚠️ | Works, but runtime table changes are destructive (D-01…D-06) | H | S (guards) / L (redesign) | **P0** / P1 |
| Field types (text, richtext, number, date, enum, boolean, media, relation, JSON) | ✅ | `ContentTypeField` | — | — | — |
| Safe field rename and type change | ❌ | D-02 | H | M | P0 (block) / P1 |
| Content-type create and edit screens | ⚠️ | Create/Edit/LayoutEdit pages missing (U-01) | H | M | P1 |
| Import and export of type schemas | ✅ | `ContentTypeImportExportService` (schema only) | L | — | — |
| Single types (singleton pages) | ✅ | `single*` routes | — | — | — |
| Relations between entries | ⚠️ | Relation field plus a search API; no typed relationships | H | M | P3 (research) |
| Dedicated research entities (places, people, events) | ❌ | — | H | L | P3 |
| Knowledge collections | ❌ | — | M | M | P3 |
| Seeded types: History, Culture, Geography | ✅ | Migration `2026_06_28_180000` | — | — | — |
| Posts / Articles type | ⚠️ | Type exists, **table missing** (D-05) | H | S | P0 |

### Recommended content-type mapping (shared vs dedicated)

| Content | Storage | Reason |
|---|---|---|
| Articles / Blogs, Research articles | Shared `entries` | Prose plus metadata |
| History, Culture, Literature, Traditions, Festivals | Shared `entries` (separate types) | Prose; taxonomy differentiates |
| Cities / Districts, Historical places | Shared `entries` plus a `places` extension | Coordinates, hierarchy, maps |
| Notable personalities | `entries` plus `people` | Birth and death dates with precision, relationships |
| Historical events | `entries` plus `events` | Date ranges, eras, timelines |
| Sources / Bibliography | Dedicated `sources` table | Reused across entries |
| Collections | Dedicated `collections` | Ordered curation |

## 3. Workflow and publishing

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Draft / Published | ✅ | — | — | — | — |
| Submitted, In review, Changes requested, Approved | ❌ | L-04 | H | L | P1 (Phase 3) |
| Scheduled publishing | ⚠️ | Future dates filtered in some places; override ignored; no scheduler (L-01, L-02) | H | M | P1 |
| Archive | ❌ | Enum value never used | M | S | P1 |
| Trash and restore | ⚠️ | Works; **trashed entries still public** (S-04) | H | S | **P0** |
| Publication date integrity | ❌ | L-01 | H | S | P1 |
| Assignments | ❌ | — | M | M | P2 |
| Editorial notifications | ❌ | No notification classes for content | M | M | P2 |
| Editorial calendar | ❌ | — | M | M | P2 |
| Content locking and conflict prevention | ❌ | — | M | M | P2 |
| Publishing history | ❌ | — | M | S (with transitions) | P2 |
| Bulk actions | ⚠️ | Publish, unpublish, delete, restore, duplicate; unauthorized (S-01); duplicate copies `published` status | M | S | P0 (authz) |

## 4. Roles, permissions and users

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Roles and permissions CRUD | ✅ | — | — | — | — |
| Backend enforcement per action / ownership | ❌ | S-01 | **H** | M | **P0** |
| Module allocation (role and user) | ❌ | ROLES_AND_PERMISSIONS_PLAN §5 | H | M | P1 |
| Per-content-type permissions | ⚠️ | UI only, not enforced | H | M | P0/P1 |
| Permission matrix UI | ⚠️ | Partial in CmsRoles/Edit | M | M | P1 |
| Effective-permission preview | ❌ | — | M | S | P1 |
| User grant/deny overrides with expiry | ✅ (backend) | Not surfaced well in the UI | M | S | P1 |
| Account approval and suspension | ✅ | Recent work; suspended-content visibility | — | — | — |
| Invitations | ❌ | Open registration instead | M | S | P1 (decision) |
| 2FA | ⚠️ | UI exists; backend not wired | M | M | P2 |
| Escalation prevention | ⚠️ | Partial (S-02, S-05) | H | S | **P0** |
| Access-change audit | ⚠️ | Model audits; pivot syncs not audited | M | S | P1 |

## 5. Media

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Central library with folders | ✅ | — | — | — | — |
| Drag-and-drop upload | ✅ | react-dropzone | — | — | — |
| Alt text, title, caption | ✅ | MediaDetailModal; not enforced | — | S | P2 |
| Credits / copyright / licence | ❌ | — | H (heritage photos) | S | P2 |
| Safe upload validation | ❌ | S-08 | H | S | **P0** |
| Image optimisation (WebP/AVIF, srcset) | ❌ | — | H | M | P2 |
| Duplicate detection (checksum) | ❌ | — | L | S | P2 |
| Usage tracking ("used in") | ❌ | — | M | M | P2 |
| Safe deletion (block in-use) | ❌ | — | M | S | P2 |
| Galleries | ⚠️ | Field only | M | M | P2 |
| Protected or private media | ✅ | Signed URLs (but see B-01, M-16) | — | — | — |

## 6. Multilingual

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| English, Sindhi and Urdu languages configured | ✅ | `languages` table, RTL flag | — | — | — |
| Per-field content translations | ✅ | `translatable_contents` | — | — | — |
| RTL rendering (public) | ✅ | `dir` from language | — | — | — |
| RTL admin editing | ⚠️ | Patched CSS; three direction providers (M-23) | M | L | P2 |
| Language-specific URLs | ❌ | SEO-02 | H | L | P2 |
| Language-specific slugs | ❌ | — | H | M | P2 |
| Independent translation review | ❌ | — | M | M | P2 |
| Localised SEO (meta per language) | ⚠️ | SEO JSON is base-language | H | S | P2 |
| hreflang | ⚠️ | Invalid codes; `?lang=` targets | H | S | P1 (fix codes) / P2 |
| AI-assisted translation | ✅ | 8 providers; batch only, not in the editor | M | M | P3 |
| Translated listings and search | ❌ | — | M | M | P2 |

## 7. Administration experience

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Permission-aware sidebar | ✅ | Client-side, from props | — | — | — |
| Plain-language navigation for authors | ❌ | "Content-Type Builder" / "Content Manager" jargon | H | S | P1 |
| Role-specific dashboard | ❌ | Generic totals | M | M | P2 |
| Global search / command palette | ❌ | `cmdk` installed but unused for this | M | M | P2 |
| Quick actions ("New article") | ⚠️ | Dashboard quick links point to missing pages | H | S | P1 |
| Reusable tables, filters, bulk actions | ⚠️ | Three table components; inconsistent | M | M | P2 |
| Light/dark mode | ✅ | `HandleAppearance` | — | — | — |
| Keyboard shortcuts | ❌ | — | L | S | P2 |
| Responsive admin | ⚠️ | Sidebar OK; tables overflow | M | M | P2 |
| Consistent notifications | ⚠️ | 3 toast libraries; `alert()`; ignored flash (M-21) | M | S | P1 |
| Accessible forms | ⚠️ | Placeholder-as-label; icon buttons without labels | M | M | P2 |
| Working admin screens | ⚠️ | U-01 | H | M | **P1** |

## 8. SEO and analytics

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| SEO metadata per entry | ✅ | `seo_settings` JSON, `SeoService` | — | — | — |
| Server-rendered meta and structured data | ❌ | SEO-01 (client-only) | **H** | M | **P1** |
| Canonical URLs | ⚠️ | Client-only | H | (with above) | P1 |
| Redirect manager (301) | ❌ | — | H (needed for URL changes) | M | P2 |
| XML sitemap | ⚠️ | Lists test pages, no articles, uncached | H | S | P1 |
| News sitemap | ⚠️ | Route exists; depends on correct dates (L-01) | M | S | P1 |
| Structured data (Article, Place, Person, Event, BreadcrumbList) | ⚠️ | WebSite/Organization only | H | M | P2 |
| Social previews (OG/Twitter) | ⚠️ | Client-only | H | (with SSR fix) | P1 |
| Internal linking suggestions | ❌ | — | M | M | P3 |
| Broken-link detection | ❌ | — | M | M | P3 |
| Author performance / content analytics | ❌ | `view_count` only (and missing on three tables) | M | M | P3 |
| Publishing activity reports | ❌ | — | L | S | P3 |

## 9. Platform

| Capability | Status | Evidence / note | Value | Effort | Priority |
|---|---|---|---|---|---|
| Apply database updates without SSH | ✅ (new 31 Oct) | Admin › Database Updates and `app:update`; follow-ups N-01 and N-02 (backup first, audit entry, role-seeder sync) | M | S | P0/P1 (follow-ups) |
| Font management per language | ✅ (reworked 31 Oct) | Font IDs per language role, duplicate report, cached stylesheet | — | — | — |
| Scheduler | ❌ | L-02 | H | S | P1 |
| Backups | ⚠️ | UI exists; `backup:run` not installed | H | S | P1 (decide: install or host-level backups) |
| Search | ⚠️ | `LIKE` only (M-19) | H | M | P2 |
| Test coverage of content | ❌ | Q-01 | H | M | P0 (per fix) / P1 |
| CI | ❌ | Q-01 | H | S | P1 |
| Comments | ⚠️ | Works; validation gaps (M-06) | M | S | P1 |
| Live chat | ⚠️ | S-03; channels unregistered | L–M | S | P0 (fix) / decide |
| Page builder | ⚠️ | Never rendered | L | — | Retire |
| Templates | ⚠️ | Not used in rendering | L | — | Retire |

## 10. Optional AI assistance (P3, later stage)

| Capability | Status | Recommendation |
|---|---|---|
| Translation assistance | ✅ (batch) | Move into the editor as a *suggestion* panel: a side-by-side diff, accept or reject per field, `is_machine_translated` flag, and mandatory human review before publishing |
| Summaries / excerpt suggestions | ❌ | Suggest only; the author accepts |
| Title and SEO description suggestions | ❌ | Suggest only, with a character-limit check |
| Grammar assistance | ❌ | Inline suggestions; never auto-apply |
| Related-content recommendations | ❌ | Prefer deterministic similarity (shared terms, relations, FULLTEXT); AI optional |
| **Guardrails** | — | AI never edits silently. It never generates facts, dates or citations into content. All output is labelled and logged (`ai_translation_activities` pattern). Configurable per role. No AI calls on unpublished content without consent where providers retain data. |

---

## 11. Highest-value gaps (ranked)

1. **Enforced permissions and module allocation** (S-01, §4): protects editorial integrity.
2. **Data-safe content types and a unified content model** (D-01…D-06): stops silent data loss.
3. **Editorial workflow plus revisions** (L-03, L-04): professional publishing for a research site.
4. **Server-rendered SEO and a correct sitemap** (SEO-01): discoverability of a content site.
5. **Author-friendly editor with autosave, footnotes and citations** (U-03, §1): authors stay productive and the content is credible.
6. **Per-language URLs and slugs** (SEO-02): Sindhi and Urdu audiences reachable through search.
7. **Media metadata (credits, licence) and optimisation** (§5): heritage imagery done right.
8. **Research entities: places, people, events, sources, timelines** (§2): the platform's distinctive value.
