<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsRole;
use App\Models\ContentType;
use App\Models\ModuleAllocation;
use App\Models\Permission;
use App\Models\User;
use App\Services\Access\AccessChanges;
use App\Services\Access\AccessService;
use App\Services\Access\PermissionRegistry;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CmsRoleController extends Controller
{
    /**
     * Display a listing of CMS roles.
     */
    public function index(): Response
    {
        $roles = CmsRole::with(['createdBy', 'updatedBy', 'permissions'])
            ->withCount(['users', 'permissions'])
            ->orderBy('level', 'asc')
            ->orderBy('sort_order', 'asc')
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug,
                    'description' => $role->description,
                    'color' => $role->color,
                    'level' => $role->level,
                    'users_count' => $role->users_count,
                    'permissions_count' => count(PermissionRegistry::normalise($role->permissions->pluck('slug'))),
                    'permission_slugs' => $role->permissions->pluck('slug')->toArray(),
                    'is_system_role' => $role->is_system_role,
                    'is_active' => $role->is_active,
                    'created_at' => $role->created_at,
                    'created_by' => $role->createdBy?->name,
                    'updated_at' => $role->updated_at,
                    'updated_by' => $role->updatedBy?->name,
                ];
            });

        return Inertia::render('Admin/CmsRoles/Index', [
            'roles' => $roles,
        ]);
    }

    /**
     * Show the form for creating a new CMS role.
     */
    public function create(): Response
    {
        return Inertia::render('Admin/CmsRoles/Create', $this->formProps());
    }

    /**
     * Store a newly created CMS role.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateRole($request);

        Gate::authorize('change', [CmsRole::class, null, $validated['permissions']]);
        $this->guardAllocation($validated['content_types']);

        $slug = Str::slug($validated['name']);
        $baseSlug = $slug;
        $counter = 1;
        while (CmsRole::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter++;
        }

        $role = CmsRole::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'is_system_role' => false,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => Auth::id(),
            'updated_by' => Auth::id(),
        ]);

        $this->saveAccess($role, $validated['permissions'], $validated['content_types']);

        return redirect()->route('admin.cms-roles.index')
            ->with('success', 'CMS role created successfully.');
    }

    /**
     * Display the specified CMS role.
     */
    public function show(CmsRole $cmsRole): Response
    {
        $cmsRole->load(['createdBy', 'updatedBy', 'users', 'permissions']);

        return Inertia::render('Admin/CmsRoles/Show', [
            'role' => [
                'id' => $cmsRole->id,
                'name' => $cmsRole->name,
                'slug' => $cmsRole->slug,
                'description' => $cmsRole->description,
                'permissions' => PermissionRegistry::normalise($cmsRole->permissions->pluck('slug')),
                'content_types' => $this->allocationOf($cmsRole),
                'is_system_role' => $cmsRole->is_system_role,
                'is_active' => $cmsRole->is_active,
                'created_at' => $cmsRole->created_at,
                'created_by' => $cmsRole->createdBy?->name,
                'updated_at' => $cmsRole->updated_at,
                'updated_by' => $cmsRole->updatedBy?->name,
                'users' => $cmsRole->users->map(function ($user) {
                    return [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'pivot_created_at' => $user->pivot->created_at,
                    ];
                }),
            ],
            'matrix' => PermissionRegistry::matrix(),
            'contentTypes' => ContentType::orderBy('name')->get(['id', 'name']),
            'changes' => app(AccessChanges::class)->for('role', $cmsRole->id),
            'canEdit' => Gate::allows('change', [CmsRole::class, $cmsRole]),
        ]);
    }

    /**
     * Show the form for editing the specified CMS role.
     */
    public function edit(CmsRole $cmsRole): Response
    {
        $cmsRole->load('permissions');

        return Inertia::render('Admin/CmsRoles/Edit', [
            'role' => [
                'id' => $cmsRole->id,
                'name' => $cmsRole->name,
                'description' => $cmsRole->description,
                'permissions' => PermissionRegistry::normalise($cmsRole->permissions->pluck('slug')),
                'content_types' => $this->allocationOf($cmsRole),
                'is_system_role' => $cmsRole->is_system_role,
                'is_active' => $cmsRole->is_active,
            ],
            'changes' => app(AccessChanges::class)->for('role', $cmsRole->id),
            ...$this->formProps(),
        ]);
    }

    /**
     * Update the specified CMS role.
     */
    public function update(Request $request, CmsRole $cmsRole): RedirectResponse
    {
        $validated = $this->validateRole($request, $cmsRole);

        // Only what is being added has to be held by the person saving; keeping what the role
        // already has is not an escalation.
        $added = array_values(array_diff($validated['permissions'], PermissionRegistry::normalise($cmsRole->permissions()->pluck('slug'))));
        Gate::authorize('change', [CmsRole::class, $cmsRole, $added]);
        $this->guardAllocation($validated['content_types']);

        $cmsRole->update([
            'name' => $cmsRole->is_system_role ? $cmsRole->name : $validated['name'],
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'updated_by' => Auth::id(),
        ]);

        $this->saveAccess($cmsRole, $validated['permissions'], $validated['content_types']);

        return redirect()->route('admin.cms-roles.index')
            ->with('success', 'CMS role updated successfully.');
    }

    /**
     * Remove the specified CMS role.
     */
    public function destroy(CmsRole $cmsRole): RedirectResponse
    {
        if ($cmsRole->is_system_role) {
            return redirect()->back()
                ->withErrors(['error' => 'Cannot delete system roles.']);
        }

        if ($cmsRole->users()->count() > 0) {
            return redirect()->back()
                ->withErrors(['error' => 'Cannot delete role that has assigned users.']);
        }

        $cmsRole->delete();

        return redirect()->route('admin.cms-roles.index')
            ->with('success', 'CMS role deleted successfully.');
    }

    /**
     * Assign users to a role.
     */
    public function assignUsers(Request $request, CmsRole $cmsRole): RedirectResponse
    {
        $validated = $request->validate([
            'user_ids' => 'required|array',
            'user_ids.*' => 'exists:users,id',
        ]);

        $this->guardAgainstEscalation($cmsRole->permissions()->pluck('slug')->all(), $cmsRole, allowHeldRole: true);

        // The user list replaces the role's members, so check everyone who would lose the role.
        $removed = $cmsRole->users()->whereNotIn('users.id', $validated['user_ids'])->get();
        foreach ($removed as $member) {
            Gate::authorize('manage', $member);
        }
        if ($cmsRole->slug === 'super-admin' && ! User::whereIn('id', $validated['user_ids'])->where('account_status', 'approved')->exists()) {
            return redirect()->back()->with('error', 'At least one approved user must keep the super admin role.');
        }

        $cmsRole->users()->sync($validated['user_ids']);

        return redirect()->back()
            ->with('success', 'Users assigned to role successfully.');
    }

    /**
     * Remove user from role.
     */
    public function removeUser(CmsRole $cmsRole, User $user): RedirectResponse
    {
        Gate::authorize('manage', $user);

        if ($cmsRole->slug === 'super-admin' && $user->isLastSuperAdmin()) {
            return redirect()->back()->with('error', 'The last super admin must keep the super admin role.');
        }

        $cmsRole->users()->detach($user->id);

        return redirect()->back()
            ->with('success', 'User removed from role successfully.');
    }

    /**
     * What the create and edit forms need: the permission matrix, the content types the person
     * editing may hand out, and the permissions they hold (only those can be granted).
     *
     * @return array<string, mixed>
     */
    private function formProps(): array
    {
        $access = app(AccessService::class);
        $typeIds = $access->contentTypeIds(Auth::user());

        return [
            'matrix' => PermissionRegistry::matrix(),
            'contentTypes' => ContentType::when($typeIds !== null, fn ($query) => $query->whereKey($typeIds))->orderBy('name')->get(['id', 'name']),
            'grantable' => $access->permissions(Auth::user()),
            'mayLeaveUnlimited' => $typeIds === null,
        ];
    }

    /**
     * @return array{name: string, description?: string|null, permissions: list<string>, content_types: list<int>|null, is_active?: bool}
     */
    private function validateRole(Request $request, ?CmsRole $role = null): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('cms_roles', 'name')->ignore($role?->id)],
            'description' => 'nullable|string|max:500',
            'permissions' => 'present|array',
            'permissions.*' => ['string', Rule::in(PermissionRegistry::all())],
            'content_types' => 'nullable|array',
            'content_types.*' => 'integer|exists:content_types,id',
            'is_active' => 'boolean',
        ]);

        $validated['permissions'] = array_values(array_unique($validated['permissions']));
        $validated['content_types'] = isset($validated['content_types']) ? array_values(array_unique(array_map('intval', $validated['content_types']))) : null;

        return $validated;
    }

    /**
     * Someone limited to some content types can only allocate those, and can't make a role unlimited.
     *
     * @param  list<int>|null  $typeIds
     */
    private function guardAllocation(?array $typeIds): void
    {
        $allowed = app(AccessService::class)->contentTypeIds(Auth::user());

        abort_if($allowed !== null && ($typeIds === null || array_diff($typeIds, $allowed) !== []), 403, 'You can only allocate content types you work in yourself.');
    }

    /**
     * The content types a role is limited to in the content module (null = all of them).
     *
     * @return list<int>|null
     */
    private function allocationOf(CmsRole $role): ?array
    {
        $rows = ModuleAllocation::where('subject_type', 'role')->where('subject_id', $role->id)
            ->where('module', 'content')->where('effect', 'allow')->pluck('content_type_id');

        return ($rows->isEmpty() || $rows->contains(null)) ? null : $rows->map(fn ($id) => (int) $id)->sort()->values()->all();
    }

    /**
     * Replace the role's permissions (new names only: the old slugs it held are now spelled out by
     * the matrix) and its content-type allocation, and log both changes.
     *
     * @param  list<string>  $permissions
     * @param  list<int>|null  $typeIds
     */
    private function saveAccess(CmsRole $role, array $permissions, ?array $typeIds): void
    {
        $log = app(AccessChanges::class);
        $beforePermissions = PermissionRegistry::normalise($role->permissions()->pluck('slug'));
        $beforeTypes = $this->allocationOf($role);

        DB::transaction(function () use ($role, $permissions, $typeIds) {
            $role->permissions()->sync(Permission::whereIn('slug', $permissions)->pluck('id'));

            ModuleAllocation::where('subject_type', 'role')->where('subject_id', $role->id)->where('module', 'content')->delete();
            foreach ($typeIds ?? [] as $typeId) {
                ModuleAllocation::create(['subject_type' => 'role', 'subject_id' => $role->id, 'module' => 'content', 'content_type_id' => $typeId, 'effect' => 'allow', 'created_by' => Auth::id()]);
            }
        });

        sort($permissions);
        $log->record('role', $role->id, 'permissions', $beforePermissions, $permissions);
        $log->record('role', $role->id, 'allocation', $this->typeNames($beforeTypes), $this->typeNames($this->allocationOf($role)));

        app(AccessService::class)->flush();
    }

    /**
     * @param  list<int>|null  $typeIds
     * @return list<string>
     */
    private function typeNames(?array $typeIds): array
    {
        return $typeIds === null ? ['All content types'] : ContentType::whereKey($typeIds)->orderBy('name')->pluck('name')->all();
    }

    /**
     * The escalation rules live in RolePolicy::change().
     */
    private function guardAgainstEscalation(array $permissionSlugs, ?CmsRole $role = null, bool $allowHeldRole = false): void
    {
        Gate::authorize('change', [CmsRole::class, $role, array_values($permissionSlugs), $allowHeldRole]);
    }
}
