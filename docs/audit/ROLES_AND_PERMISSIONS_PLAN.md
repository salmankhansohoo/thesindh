# Roles, Permissions and Module Allocation Plan

**Status:** Proposal for approval. Nothing is implemented.
**Related issues:** S-01, S-02, S-05, S-06, S-07, M-01, M-02 ([register](ISSUES_AND_ROOT_CAUSES.md))

---

## 1. Current state

### 1.1 Data model (it works and is reasonably capable)

| Table | Purpose | Notes |
|---|---|---|
| `cms_roles` | Roles (`name`, `slug`, `is_system_role`, `is_active`, `is_default`, JSON `content_type_permissions`) | 6 roles: Super Admin, Editor, Author, Contributor (system); Admin, Subscriber (custom) |
| `permissions` | 65 permission slugs, grouped | Legacy-oriented names: `*-posts`, `*-pages`, `manage-*`, `view-*` |
| `cms_role_permissions` | Role ↔ permission | Super Admin 65, Admin 56, Editor 28, Author 12, Contributor 9, Subscriber 1 |
| `user_roles` | User ↔ role, with `team_id`, `expires_at`, `assigned_by` | Duplicates exist (S-06) |
| `user_permissions` | Direct per-user grant **or deny** (`granted` boolean), team scope, expiry | 0 rows in use. Deny overrides are a useful capability. |
| `teams`, `team_user` | Team scoping | Not used in practice |

### 1.2 Enforcement layers (where the problems are)

| Layer | Implementation | Problem |
|---|---|---|
| Route middleware | `permission:<slug>` (`CheckPermission`, supports `a\|b`), `role:`, `role_or_permission:` | The content group stops at `access-content-manager` |
| Controller trait | `HasPermissionChecking::checkPermission()` in Users, Permissions, Teams, Categories, Tags, Fonts, Backup, Settings | Missing from ContentManager, ContentType, Media and others (these rely on route middleware only) |
| Gates | One gate per permission slug at boot; `access-admin` and `manage-*` then **redefined** as role checks | Gates and middleware can disagree (S-07) |
| Policies | **None** | No ownership or record-level rules |
| JSON `content_type_permissions` | Edited in Roles UI (view, create, edit, edit_own, delete, publish per type) | **Never enforced** (S-01) |
| Frontend | `usePermissions()` reads `auth.user.permissions` from shared props; the sidebar hides items | Cosmetic only. Correct to treat it as UX, not security. |
| Super Admin | `id === 1`, slug, name, `LIKE` checks | Inconsistent (S-07) |
| Escalation guard | `guardAgainstEscalation()` in `assignRole`, grant/deny, `CmsRole` store/update/assignUsers | Missing in `UserController::store/update`, `CmsRoleController::removeUser` (S-02, S-05) |

### 1.3 Can it support module allocation today?

**Partly.**
- **What works now:** roles can be given any subset of the 65 slugs, and individual users can be granted or denied slugs.
- **What doesn't work:**
  - There is no notion of a *module* that a permission belongs to.
  - There are no record-level rules (own / assigned / all).
  - Per-content-type rules are unenforced.
  - Permission names don't map to the modules that exist today: the legacy `posts`/`pages` slugs predate dynamic content types.

**Conclusion:** the schema is a sound base. The enforcement layer, the naming and the UI need redesigning.

---

## 2. Option analysis: extend the current system or adopt Spatie Laravel Permission

| Criterion | Extend current (recommended) | Spatie Laravel Permission |
|---|---|---|
| Migration effort | Low: tables stay; add `module`/`action` columns and a cache layer | Medium: migrate 6 roles, 65 permissions, assignments; rewrite middleware calls |
| Per-user **deny** overrides | Already supported (`user_permissions.granted=false`) | Not native (requires custom code) |
| Expiring assignments | Supported (`expires_at`) | Not native |
| Team scoping | Supported | Supported (teams feature) |
| Caching | Must be built (≈1 day) | Built-in |
| Wildcards | Can be added | Built-in (`content.*`) |
| Community familiarity | Custom | High |
| Laravel 13 compatibility | Not applicable | Must be confirmed at implementation time |

**Recommendation: extend the current system.** It already has the hard features (deny, expiry, team scope). The defects are in enforcement, not storage.

**Choose Spatie instead if** long-term maintainability by future developers matters more than per-user deny. Policies (below) are needed in either case.

---

## 3. Target architecture

```
Request
  → auth / verified / account.approved
  → route middleware  can:module.view   (coarse: may the user enter this module?)
  → controller        $this->authorize('publish', $entry)   (fine: this action on this record)
        → Policy      → AccessService::allows(user, 'content.publish', scope: type, record: entry)
                           ├─ Gate::before: isSuperAdmin() → true
                           ├─ user deny override?   → false
                           ├─ user grant override?  → true
                           ├─ role permissions (cached per user, version-keyed)
                           ├─ module allocation (role/user ↔ module, content type)
                           └─ record scope: own (created_by) / assigned (entry_assignments) / all
  → query scoping     Entry::visibleTo($user)  (listings show only what the user may see)
Frontend: shared prop `can` = effective permission map for the current user (UX only)
```

**Principles:**
1. **Deny by default.** Every controller action calls `authorize()`. A test asserts that every admin route has a policy check.
2. **One identity rule for Super Admin:** the `super-admin` role slug, via `Gate::before`. The `id === 1` checks are removed.
3. **Rank-based management.** Users can only manage users and roles of strictly lower rank, and only grant permissions they themselves hold.
4. **Server-side source of truth.** The sidebar and buttons use the same effective-permission map, but hiding them is UX only.
5. **Cached resolution.** `Cache::remember("perm:{user}:{version}")`, with the version bumped on any role, permission or assignment change.

---

## 4. Permission vocabulary

### 4.1 Format

The format is `{module}.{action}`. Content permissions can additionally be scoped per content type through module allocation.

### 4.2 Modules

| Module key | Covers |
|---|---|
| `content` | Entries of all content types (scoped per type by allocation) |
| `taxonomy` | Categories, tags |
| `media` | Media library, folders |
| `content_types` | Content-type builder / templates |
| `comments` | Comment moderation |
| `users` | User accounts, approval, suspension |
| `roles` | Roles, permission matrix, module allocation |
| `languages` | Languages, UI strings, fonts |
| `translations` | Content translations, AI translation |
| `seo` | SEO fields, redirects, sitemaps |
| `appearance` | Menus, themes, homepage sections |
| `settings` | Global settings, integrations, AI providers |
| `audit` | Audit log, login history |
| `system` | Backups, maintenance, cache |
| `chat` | Live chat inbox (if retained) |
| `analytics` | Dashboards and reports (Phase 6) |

### 4.3 Actions

| Action | Meaning | Applies to |
|---|---|---|
| `view` | Enter the module, list and read | all |
| `create` | Create records | content, taxonomy, media, users, roles, … |
| `edit_own` | Edit records where `created_by = me` | content, media |
| `edit_assigned` | Edit records assigned to me | content |
| `edit_all` | Edit any record | content, media, taxonomy |
| `submit` | Move a draft to Submitted | content |
| `review` | Comment, request changes | content |
| `approve` | Approve submitted content | content |
| `publish` | Publish or unpublish | content |
| `schedule` | Set a future publish date | content |
| `delete` | Move to trash (own or all, as per the edit scope) | content, media, taxonomy, comments |
| `restore` | Restore from trash | content, media |
| `force_delete` | Permanently delete | content, media (Super Admin / Admin) |
| `export` | Export data | content, users, audit |
| `translate` | Edit translations | translations |
| `manage` | Configure the module's settings | settings, seo, appearance, system |

### 4.4 Mapping legacy slugs (migration)

| Legacy | New |
|---|---|
| `access-content-manager` | `content.view` |
| `create-posts`, `create-pages` | `content.create` |
| `edit-posts`, `edit-pages` | `content.edit_all` (Editor) / `content.edit_own` (Author) per role |
| `publish-posts`, `publish-pages` | `content.publish` |
| `delete-posts`, `delete-pages` | `content.delete` |
| `manage-content-types` | `content_types.manage` |
| `view-media`/`upload-media`/`edit-media`/`delete-media` | `media.view`/`create`/`edit_all`/`delete` |
| `view-users`/`create-users`/`edit-users`/`delete-users` | `users.view`/`create`/`edit_all`/`delete` |
| `view-roles`/`manage-roles`/… | `roles.view`/`roles.manage` |
| `view-settings`/`edit-settings`/`manage-settings` | `settings.view`/`settings.manage` |
| `view-audits`, `view-login-history` | `audit.view` |
| `manage-backups` | `system.manage` |
| `access-admin`, `view-dashboard` | Implicit: any active module grants dashboard access |
| JSON `content_type_permissions` | Converted to module allocations (§5), then the column is dropped |

---

## 5. Module allocation

**Requirement:** administrators can assign modules to roles and, where justified, to individual users. Content access can be limited to specific content types.

### 5.1 Data model

```
module_allocations
  id, subject_type ('role'|'user'), subject_id,
  module           (e.g. 'content', 'media'),
  scope_type       (null | 'content_type'),
  scope_id         (content_types.id when scope_type = 'content_type'; null = all types),
  effect           ('allow'|'deny'),
  expires_at, created_by, timestamps
  UNIQUE(subject_type, subject_id, module, scope_type, scope_key)   -- scope_key = COALESCE(scope_id,0)
```

### 5.2 Effective access rule

```
allowed(user, module.action, scope) =
      isSuperAdmin(user)
  OR (  module allocated to user or any of user's roles for scope (or all scopes)
    AND not denied for user at that scope
    AND action permitted by user's role permissions or user grants
    AND not denied by user permission overrides
    AND record scope satisfied (own / assigned / all) )
```

**Example:** a "Section Editor (Culture)" role with `content` allocated for the Culture type only, and the actions `edit_all`, `publish` and `review`. That role can publish Culture articles but cannot see the History type at all, in the sidebar or by direct URL.

### 5.3 Why per-user allocation is justified

- Guest researchers who only need one collection.
- Temporary translators with expiring access.
- Suspending one module for a user without changing their role.

User-level allocations are visually flagged in the UI as **exceptions** so they don't become a shadow permission system.

---

## 6. Recommended roles

Defaults are seeded; all roles are editable except Super Admin. Matrix key:

| Symbol | Meaning |
|---|---|
| ● | All records |
| ◐ | Own or assigned records only |
| — | No access |

| Module.action | Super Admin | Admin | Managing Editor | Section Editor¹ | Reviewer | Author | Contributor | Translator | Researcher | Media Manager | SEO Manager | Viewer |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| content.view | ● | ● | ● | ● | ● | ◐ | ◐ | ● | ● | ● | ● | ● |
| content.create | ● | ● | ● | ● | — | ● | ● | — | ● | — | — | — |
| content.edit | ● | ● | ● (all) | ● (all in section) | — | ◐ | ◐ (draft only) | — | ◐ | — | ◐ (SEO fields) | — |
| content.submit | ● | ● | ● | ● | — | ● | ● | — | ● | — | — | — |
| content.review | ● | ● | ● | ● | ● | — | — | — | — | — | — | — |
| content.approve | ● | ● | ● | ● | — | — | — | — | — | — | — | — |
| content.publish / schedule | ● | ● | ● | ● | — | — | — | — | — | — | — | — |
| content.delete / restore | ● | ● | ● | ● | — | ◐ (drafts) | ◐ (drafts) | — | — | — | — | — |
| content.force_delete | ● | ● | — | — | — | — | — | — | — | — | — | — |
| translations.translate | ● | ● | ● | ● | — | ◐ | — | ● | — | — | — | — |
| taxonomy.* | ● | ● | ● | ● (section) | — | view | view | view | view | — | view | view |
| media.view / create | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| media.edit / delete | ● | ● | ● | ● | — | ◐ | ◐ | — | ◐ | ● | — | — |
| seo.manage | ● | ● | ● | — | — | — | — | — | — | — | ● | — |
| comments.* | ● | ● | ● | ● (section) | — | — | — | — | — | — | — | — |
| content_types.manage | ● | ● | — | — | — | — | — | — | — | — | — | — |
| users.* / roles.* | ● | ● (lower ranks only) | — | — | — | — | — | — | — | — | — | — |
| settings / appearance / languages | ● | ● | — | — | — | — | — | — | — | — | — | — |
| audit.view | ● | ● | ● (content only) | — | — | — | — | — | — | — | — | — |
| system.manage | ● | — | — | — | — | — | — | — | — | — | — | — |

¹ Section Editor is allocated one or more content types (for example History). Researcher has the same rights as Author, plus the sources and bibliography modules (Phase 6).

**Rank order for managing users:** Super Admin > Admin > Managing Editor > all others.

**Mapping existing users:**

| Existing role | Proposed role |
|---|---|
| Super Admin | Super Admin |
| Admin | Admin |
| Editor | Managing Editor |
| Author | Author |
| Contributor | Contributor |
| Subscriber | Viewer, or remove (Subscriber has no CMS purpose) |

Users currently hold multiple roles (for example Editor + Author + Contributor). The migration keeps only the highest role per user, after owner review.

---

## 7. Management rules (escalation prevention)

1. **Single path.** All role, permission and allocation changes go through an `AccessManager` service, with no direct `sync`/`attach` in controllers. Every change is audited (actor, target, before/after).
2. **No granting what you don't hold.** An actor may only grant permissions and allocations they hold themselves (Super Admin excepted).
3. **Rank.** An actor may only edit, suspend or delete users, or assign roles, of **lower rank**.
4. **Super Admin is protected.** Only a Super Admin can assign or remove the Super Admin role. The last active Super Admin cannot be removed, demoted, suspended or deleted. A self-service account deletion by a Super Admin is blocked.
5. **No self-escalation.** Nobody can edit their own roles or permissions, or a role they hold.
6. **Credential changes to other users** require `password.confirm`. A reset link is preferred.
7. **Registration.** New self-registered accounts receive no role until approval. The approver chooses the role, defaulting to Contributor (owner decision; M-02).

---

## 8. Workflow permissions (ties to L-04)

```
Draft ──submit──▶ Submitted ──claim──▶ In Review ──approve──▶ Approved ──schedule──▶ Scheduled ──(time)──▶ Published ──archive──▶ Archived
  ▲                    │                   │                       │                                        │
  └──── changes ◀──────┴──request_changes──┘                       └────────────publish (now)───────────────┘
```

| Transition | Required permission | Notes |
|---|---|---|
| create → Draft | `content.create` | Author, Contributor, Researcher |
| Draft → Submitted | `content.submit` plus edit rights on the record | Locks author edits until returned |
| Submitted → In Review | `content.review` | Assigns a reviewer |
| In Review → Changes requested | `content.review` | Comment required |
| In Review → Approved | `content.approve` | |
| Approved → Scheduled | `content.schedule` | Future `published_at` |
| Approved/Scheduled → Published | `content.publish` | Or the scheduler at the set time |
| Published → Draft (unpublish) | `content.publish` | First publish date preserved |
| Any → Archived | `content.publish` | Removed from public listings, URL kept (410 or banner, owner decision) |
| Edit a Published entry | `content.edit_*` | Creates a **pending revision**; goes live only on re-approval or publish (configurable per type) |

Translations follow the same states independently, per language (`translations.translate` and `content.approve`).

---

## 9. Administration UI

1. **Roles list:** name, rank, number of users, modules. "Duplicate role" is the starting point for custom roles.
2. **Permission matrix:**
   - Rows are modules (expandable to content types); columns are actions; cells are checkboxes with tri-state for "own / all".
   - Column and row "select all".
   - Disabled cells where an action doesn't apply.
   - A sticky header and horizontal scroll on mobile, plus an accessible table with keyboard navigation.
3. **Module allocation tab:** a checklist of modules, with a type picker for `content`.
4. **User → Access tab:**
   - roles (multi-select with rank warnings)
   - user-level allocations and grant/deny overrides, shown as **exceptions** with optional expiry
5. **Effective-permission preview:**
   - Shows the resolved matrix for a user, with the source of each cell (role X / user grant / user deny / super admin).
   - A "View as this user" sidebar preview (read-only), which does not impersonate a session.
6. **Change log:** an audit trail of access changes per role and per user.
7. **Remove the free-form "Permissions" CRUD.** Permission slugs are defined in code (an enum or registry), because code must check them. Admins compose roles from them; they don't invent slugs.

---

## 10. Implementation steps (Phase 2, after the Phase 0 interim fix)

| Step | Work | Migration |
|---|---|---|
| 1 | `PermissionRegistry` (code-defined modules and actions); `AccessService` with cache; `Gate::before` Super Admin | Add `module` and `action` to `permissions`; seed new slugs |
| 2 | Policies: `EntryPolicy`, `MediaPolicy`, `UserPolicy`, `RolePolicy`, `TaxonomyPolicy`, `CommentPolicy`, `SettingsPolicy` | — |
| 3 | `module_allocations` table; convert JSON `content_type_permissions` | Create table; data migration; drop JSON later |
| 4 | Replace route `permission:` strings with `can:` plus `authorize()`; `Entry::visibleTo()` scopes | — |
| 5 | Data migration from legacy slugs to new ones (§4.4); de-duplicated assignments; one role per user after review | Reversible; dry-run report first |
| 6 | Frontend: `can` map in shared props; sidebar and buttons from `can`; matrix and preview UI | — |
| 7 | Tests: an **access matrix test** generated from the role table × every admin route; escalation tests | — |

**Keep the seeder in step (added 31 Oct, N-01):**
- `RolePermissionSeeder` defines the "default" permissions for built-in roles.
- Admins can now re-run it from **Database Updates → Roles & permissions (reset)**.
- Every RBAC change (the Phase 0 interim matrix, and Phase 2 steps 1, 3 and 5) must update this seeder in the same change. Otherwise a reset silently restores the old defaults, including `access-content-manager` for Contributor and Author.
- Add a test that runs the seeder and then checks the generated access matrix.
- Also replace the `id === 1` checks in `SystemUpdateController` and `DashboardController` with `isSuperAdmin()`.

**Acceptance criteria:**
- Running the role reset seeder produces exactly the approved default matrix.
- Every admin route returns 403 for a role lacking the permission, including by direct URL, API, bulk endpoints and Inertia partial reloads.
- Changing a role takes effect on the next request (cache version bump).
- The effective-permission preview matches the server's decision for 100% of the matrix test cases.
- No `id === 1`, role-name or `LIKE` checks remain (grep check in CI).
- An access-change audit entry exists for each change.

**Rollback:** legacy slugs are kept, mapped in parallel, until the release is verified. A feature flag switches between the legacy and new resolvers, and the migrations are reversible.

**Approvals needed:**
- extend the current system vs Spatie
- the final role list and default matrix
- the registration default role
- whether edits to published content require re-approval (per type)
