<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsRole;
use App\Models\ContentType;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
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
                    'permissions_count' => $role->permissions_count,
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
        $availablePermissions = CmsRole::getAvailablePermissions();
        $rawActions = CmsRole::getAvailableContentTypeActions();
        $contentTypeActions = collect($rawActions)->map(function ($name, $key) {
            return ['key' => $key, 'name' => $name, 'description' => ''];
        })->values()->all();
        $contentTypes = ContentType::select('id', 'name', 'api_id', 'singular_name', 'plural_name')
            ->where('is_published', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/CmsRoles/Create', [
            'availablePermissions' => $availablePermissions,
            'contentTypeActions' => $contentTypeActions,
            'contentTypes' => $contentTypes,
        ]);
    }

    /**
     * Store a newly created CMS role.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:cms_roles,name',
            'description' => 'nullable|string|max:500',
            'permissions' => 'required|array',
            'permissions.*' => 'string',
            'content_type_permissions' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        $this->guardAgainstEscalation($validated['permissions']);

        $slug = Str::slug($validated['name']);
        $baseSlug = $slug;
        $counter = 1;
        while (CmsRole::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter++;
        }

        $role = CmsRole::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'],
            'content_type_permissions' => $validated['content_type_permissions'] ?? [],
            'is_system_role' => false,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => Auth::id(),
            'updated_by' => Auth::id(),
        ]);

        $permissionIds = Permission::whereIn('slug', $validated['permissions'])->pluck('id');
        $role->permissions()->sync($permissionIds);
        app(\App\Services\Access\AccessService::class)->flush();

        return redirect()->route('admin.cms-roles.index')
            ->with('success', 'CMS role created successfully.');
    }

    /**
     * Display the specified CMS role.
     */
    public function show(CmsRole $cmsRole): Response
    {
        $cmsRole->load(['createdBy', 'updatedBy', 'users', 'permissions']);

        $availablePermissions = CmsRole::getAvailablePermissions();
        $rawActions = CmsRole::getAvailableContentTypeActions();
        $contentTypeActions = collect($rawActions)->map(function ($name, $key) {
            return ['key' => $key, 'name' => $name, 'description' => ''];
        })->values()->all();
        $contentTypes = ContentType::select('id', 'name', 'api_id', 'singular_name', 'plural_name')
            ->where('is_published', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/CmsRoles/Show', [
            'role' => [
                'id' => $cmsRole->id,
                'name' => $cmsRole->name,
                'description' => $cmsRole->description,
                'permissions' => $cmsRole->permissions->pluck('slug'),
                'content_type_permissions' => $cmsRole->content_type_permissions,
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
            'availablePermissions' => $availablePermissions,
            'contentTypeActions' => $contentTypeActions,
            'contentTypes' => $contentTypes,
        ]);
    }

    /**
     * Show the form for editing the specified CMS role.
     */
    public function edit(CmsRole $cmsRole): Response
    {
        $cmsRole->load('permissions');
        $availablePermissions = CmsRole::getAvailablePermissions();
        $rawActions = CmsRole::getAvailableContentTypeActions();
        $contentTypeActions = collect($rawActions)->map(function ($name, $key) {
            return ['key' => $key, 'name' => $name, 'description' => ''];
        })->values()->all();
        $contentTypes = ContentType::select('id', 'name', 'api_id', 'singular_name', 'plural_name')
            ->where('is_published', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/CmsRoles/Edit', [
            'role' => [
                'id' => $cmsRole->id,
                'name' => $cmsRole->name,
                'description' => $cmsRole->description,
                'permissions' => $cmsRole->permissions->pluck('slug'),
                'content_type_permissions' => $cmsRole->content_type_permissions,
                'is_system_role' => $cmsRole->is_system_role,
                'is_active' => $cmsRole->is_active,
            ],
            'availablePermissions' => $availablePermissions,
            'contentTypeActions' => $contentTypeActions,
            'contentTypes' => $contentTypes,
        ]);
    }

    /**
     * Update the specified CMS role.
     */
    public function update(Request $request, CmsRole $cmsRole): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:cms_roles,name,' . $cmsRole->id,
            'description' => 'nullable|string|max:500',
            'permissions' => 'required|array',
            'permissions.*' => 'string',
            'content_type_permissions' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        $this->guardAgainstEscalation($validated['permissions'], $cmsRole);

        $cmsRole->update([
            'name' => $validated['name'],
            'description' => $validated['description'],
            'content_type_permissions' => $validated['content_type_permissions'] ?? [],
            'is_active' => $validated['is_active'] ?? true,
            'updated_by' => Auth::id(),
        ]);

        $permissionIds = Permission::whereIn('slug', $validated['permissions'])->pluck('id');
        $cmsRole->permissions()->sync($permissionIds);
        app(\App\Services\Access\AccessService::class)->flush();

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
     * Stop non-super-admins from granting permissions they don't hold, or from
     * editing the super-admin role or a role assigned to themselves.
     */
    private function guardAgainstEscalation(array $permissionSlugs, ?CmsRole $role = null, bool $allowHeldRole = false): void
    {
        $actor = Auth::user();

        if ($actor->isSuperAdmin()) {
            return;
        }

        abort_if($role?->slug === 'super-admin', 403, 'Only a super admin can change the super admin role.');

        if ($role && ! $allowHeldRole) {
            abort_if($role->users()->whereKey($actor->id)->exists(), 403, 'You cannot change a role that is assigned to you.');
        }

        foreach ($permissionSlugs as $slug) {
            abort_unless($actor->hasPermission($slug), 403, "You cannot grant the \"{$slug}\" permission because you do not hold it.");
        }
    }
}
