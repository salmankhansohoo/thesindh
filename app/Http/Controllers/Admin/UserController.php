<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Models\User;
use App\Models\CmsRole;
use App\Models\Permission;
use App\Models\ContentType;
use App\Models\ModuleAllocation;
use App\Models\Team;
use App\Services\Access\AccessChanges;
use App\Services\Access\AccessService;
use App\Services\Access\PermissionRegistry;
use App\Services\UserAccountStatusService;
use App\Services\UserContentVisibilityService;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class UserController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'users';

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $this->checkPermission(['view-users']);

        $query = User::with(['roles', 'teams']);

        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%");
            });
        }

        if ($request->has('role')) {
            $roleSlug = $request->get('role');
            $query->whereHas('roles', function ($q) use ($roleSlug) {
                $q->where('slug', $roleSlug);
            });
        }

        if ($request->has('team')) {
            $teamId = $request->get('team');
            $query->whereHas('teams', function ($q) use ($teamId) {
                $q->where('teams.id', $teamId);
            });
        }

        if ($request->has('account_status')) {
            $query->where('account_status', $request->get('account_status'));
        }

        $users = $query->orderBy('name')
            ->paginate(20);
        $users->getCollection()->each(fn (User $listed) => $listed->setAttribute('can_manage', Gate::allows('manage', $listed)));

        $pendingUsersCount = User::where('account_status', AccountStatus::Pending->value)->count();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => $request->only(['search', 'role', 'team', 'account_status']),
            'pendingUsersCount' => $pendingUsersCount,
            'accountStatuses' => AccountStatus::toSelectOptions(),
            'suspendedContentVisibilities' => SuspendedContentVisibility::toSelectOptions(),
            'defaultSuspendedContentVisibility' => app(UserContentVisibilityService::class)->defaultVisibility()->value,
            'canManageSuspendedContentVisibility' => $this->canManageSuspendedContentVisibility(),
            // Only roles the viewer may hand out, for the approve dialog.
            'roles' => CmsRole::active()->with('permissions:id,slug')->orderBy('level')->orderBy('sort_order')->get()
                ->filter(fn (CmsRole $role) => Auth::user()->isSuperAdmin() || Auth::user()->rank() < $role->rank())
                ->map(fn (CmsRole $role) => $role->only(['id', 'name', 'slug']))->values(),
            'teams' => Team::active()->get(['id', 'name', 'slug']),
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $this->checkPermission(['create-users']);

        return Inertia::render('Admin/Users/Create', [
            'roles' => CmsRole::active()->orderBy('sort_order')->get(),
            'teams' => Team::active()->orderBy('name')->get(),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->checkPermission(['create-users']);

        $validated = $request->validate([
            'first_name' => 'nullable|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'roles' => 'array',
            'roles.*' => 'integer|exists:cms_roles,id',
            'team_roles' => 'array',
            'team_roles.*.team_id' => 'required|integer|exists:teams,id',
            'team_roles.*.role_ids' => 'required|array',
            'team_roles.*.role_ids.*' => 'integer|exists:cms_roles,id',
        ]);

        // A new account can't receive more access than its creator holds.
        $roleIds = array_merge($validated['roles'] ?? [], ...array_column($validated['team_roles'] ?? [], 'role_ids'));
        foreach (CmsRole::whereIn('id', $roleIds)->get() as $role) {
            $this->guardAgainstEscalation($role->slug === 'super-admin', $role->permissions()->pluck('slug')->all());
        }

        $user = User::create([
            'name' => $validated['first_name'] . ' ' . $validated['last_name'],
            'first_name' => $validated['first_name'] ?? null,
            'last_name' => $validated['last_name'] ?? null,
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'account_status' => AccountStatus::Approved->value,
            'approved_at' => now(),
            'approved_by' => Auth::id(),
            'created_by' => Auth::id(),
        ]);

        // Assign global roles
        if (isset($validated['roles'])) {
            foreach ($validated['roles'] as $roleId) {
                $role = CmsRole::find($roleId);
                if ($role) {
                    $user->assignRole($role);
                }
            }
        }

        // Assign team roles
        if (isset($validated['team_roles'])) {
            foreach ($validated['team_roles'] as $teamRole) {
                $team = Team::find($teamRole['team_id']);
                if ($team) {
                    foreach ($teamRole['role_ids'] as $roleId) {
                        $role = CmsRole::find($roleId);
                        if ($role) {
                            $user->assignRole($role, $team);
                        }
                    }
                }
            }
        }

        return redirect()->route('admin.users.index')
            ->with('success', 'User created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(User $user)
    {
        $this->checkPermission(['view-users']);

        $user->load([
            'roles',
            'permissions',
            // 'teams',
            'userRoles.role',
            // 'userRoles.team',
            'userPermissions.permission',
            // 'userPermissions.team'
        ]);

        return Inertia::render('Admin/Users/Show', [
            'user' => $user,
            'available_roles' => CmsRole::active()->orderBy('name')->get(['id', 'name', 'slug', 'color']),
            'available_permissions' => Permission::active()->whereIn('slug', PermissionRegistry::all())->orderBy('group')->orderBy('sort_order')->get(['id', 'name', 'slug', 'group']),
            'available_teams' => Team::active()->orderBy('name')->get(['id', 'name', 'slug']),
            'accountStatuses' => AccountStatus::toSelectOptions(),
            'suspendedContentVisibilities' => SuspendedContentVisibility::toSelectOptions(),
            'defaultSuspendedContentVisibility' => app(UserContentVisibilityService::class)->defaultVisibility()->value,
            'canManageSuspendedContentVisibility' => $this->canManageSuspendedContentVisibility(),
            'access' => [
                'effective' => app(AccessService::class)->explain($user),
                'matrix' => PermissionRegistry::matrix(),
                'content_types' => ContentType::orderBy('name')->get(['id', 'name']),
                'allocations' => ModuleAllocation::where('subject_type', 'user')->where('subject_id', $user->id)->where('module', 'content')
                    ->with('contentType:id,name')->orderBy('effect')->get()
                    ->map(fn (ModuleAllocation $row) => ['id' => $row->id, 'content_type' => $row->contentType?->name ?? 'All content types', 'effect' => $row->effect, 'expires_at' => $row->expires_at?->toDateString()]),
                'changes' => app(AccessChanges::class)->for('user', $user->id),
                'can_manage' => Gate::allows('manage', $user),
            ],
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(User $user)
    {
        $this->checkPermission(['edit-users']);

        $user->load([
            'userRoles.role',
            // 'userRoles.team',
            'userPermissions.permission',
            // 'userPermissions.team'
        ]);

        return Inertia::render('Admin/Users/Edit', [
            'user' => $user,
            'roles' => CmsRole::active()->orderBy('sort_order')->get(),
            'permissions' => Permission::active()->orderBy('group')->orderBy('sort_order')->get()->groupBy('group'),
            'teams' => Team::active()->orderBy('name')->get(),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);
        Gate::authorize('update', $user);

        $validated = $request->validate([
            'first_name' => 'nullable|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => ['nullable', 'confirmed', Rules\Password::defaults()],
        ]);

        $userData = [
            'name' => $validated['first_name'] . ' ' . $validated['last_name'],
            'first_name' => $validated['first_name'] ?? null,
            'last_name' => $validated['last_name'] ?? null,
            'email' => $validated['email'],
            'updated_by' => Auth::id(),
        ];

        if (!empty($validated['password'])) {
            $userData['password'] = Hash::make($validated['password']);
        }

        $user->update($userData);

        return redirect()->route('admin.users.index')
            ->with('success', 'User updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        $this->checkPermission(['delete-users']);

        // Prevent deletion of current user
        if ($user->is(Auth::user())) {
            return redirect()->route('admin.users.index')
                ->with('error', 'You cannot delete your own account.');
        }

        Gate::authorize('manage', $user);

        if ($user->isLastSuperAdmin()) {
            return redirect()->route('admin.users.index')
                ->with('error', 'The last super admin account cannot be deleted.');
        }

        $user->delete();

        return redirect()->route('admin.users.index')
            ->with('success', 'User deleted successfully.');
    }

    /**
     * Assign role to user.
     */
    public function assignRole(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-roles']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'role_id' => 'required|integer|exists:cms_roles,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $role = CmsRole::find($validated['role_id']);
        $team = isset($validated['team_id']) ? Team::find($validated['team_id']) : null;

        $this->guardRoleChoice($role);

        // Check if the user already has this role for this team
        $existingAssignment = $user->userRoles()
            ->where('role_id', $validated['role_id'])
            ->where('team_id', $validated['team_id'] ?? null)
            ->first();

        if ($existingAssignment) {
            return redirect()->back()
                ->with('error', 'User already has this role' . ($team ? ' for this team' : '') . '.');
        }

        if (! $team) {
            if ($role->slug !== 'super-admin' && $user->isLastSuperAdmin()) {
                return redirect()->back()
                    ->with('error', 'The last super admin must keep the super admin role.');
            }

            $this->setGlobalRole($user, $role, $validated['expires_at'] ?? null);

            return redirect()->back()
                ->with('success', "Role set to {$role->name}.");
        }

        $before = $this->rolesOf($user);
        $user->assignRole($role, $team, $validated['expires_at'] ?? null);
        app(AccessChanges::class)->record('user', $user->id, 'roles', $before, $this->rolesOf($user->fresh()));

        return redirect()->back()
            ->with('success', 'Role assigned successfully.');
    }

    /**
     * Remove role from user.
     */
    public function removeRole(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-roles']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'user_role_id' => 'required|integer|exists:user_roles,id',
        ]);

        // Find the user role and remove it
        $userRole = $user->userRoles()->find($validated['user_role_id']);

        if (!$userRole) {
            return redirect()->back()
                ->with('error', 'Role assignment not found.');
        }

        if ($userRole->role?->slug === 'super-admin' && $user->isLastSuperAdmin()) {
            return redirect()->back()
                ->with('error', 'The last super admin must keep the super admin role.');
        }

        $before = $this->rolesOf($user);
        $userRole->delete();
        app(AccessChanges::class)->record('user', $user->id, 'roles', $before, $this->rolesOf($user->fresh()));

        return redirect()->back()
            ->with('success', 'Role removed successfully.');
    }

    /**
     * Grant permission to user.
     */
    public function grantPermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'permission_id' => 'required|integer|exists:permissions,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $permission = Permission::find($validated['permission_id']);
        $team = isset($validated['team_id']) ? Team::find($validated['team_id']) : null;

        abort_unless(PermissionRegistry::isPermission($permission->slug), 422, 'Exceptions use the permissions from the matrix.');
        $this->guardAgainstEscalation(false, [$permission->slug]);

        // Check if the user already has this permission for this team
        $existingAssignment = $user->userPermissions()
            ->where('permission_id', $validated['permission_id'])
            ->where('team_id', $validated['team_id'] ?? null)
            ->first();

        if ($existingAssignment) {
            return redirect()->back()
                ->with('error', 'User already has this permission' . ($team ? ' for this team' : '') . '.');
        }

        $before = $this->exceptionsOf($user);
        $user->givePermissionTo($permission, $team, $validated['expires_at'] ?? null);
        app(AccessChanges::class)->record('user', $user->id, 'exceptions', $before, $this->exceptionsOf($user));

        return redirect()->back()
            ->with('success', 'Permission granted successfully.');
    }

    /**
     * Revoke permission from user.
     */
    public function revokePermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'user_permission_id' => 'required|integer|exists:user_permissions,id',
        ]);

        // Find the user permission and remove it
        $userPermission = $user->userPermissions()->find($validated['user_permission_id']);

        if (!$userPermission) {
            return redirect()->back()
                ->with('error', 'Permission assignment not found.');
        }

        $before = $this->exceptionsOf($user);
        $userPermission->delete();
        app(AccessChanges::class)->record('user', $user->id, 'exceptions', $before, $this->exceptionsOf($user));

        return redirect()->back()
            ->with('success', 'Permission revoked successfully.');
    }

    /**
     * Deny permission to user.
     */
    public function denyPermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'permission_id' => 'required|integer|exists:permissions,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $permission = Permission::find($validated['permission_id']);
        $team = isset($validated['team_id']) ? Team::find($validated['team_id']) : null;

        abort_unless(PermissionRegistry::isPermission($permission->slug), 422, 'Exceptions use the permissions from the matrix.');

        $before = $this->exceptionsOf($user);
        $user->denyPermissionTo($permission, $team, $validated['expires_at'] ?? null);
        app(AccessChanges::class)->record('user', $user->id, 'exceptions', $before, $this->exceptionsOf($user));

        return redirect()->back()
            ->with('success', 'Permission denied successfully.');
    }

    /**
     * Give this person one more content type, or take one away, possibly until a date
     * (user-level module allocation, roles plan §5).
     */
    public function allocateContentType(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-roles']);
        Gate::authorize('manage', $user);

        $validated = $request->validate([
            'content_type_id' => 'required|integer|exists:content_types,id',
            'effect' => ['required', Rule::in(['allow', 'deny'])],
            'expires_at' => 'nullable|date|after:now',
        ]);

        abort_unless(app(AccessService::class)->mayUseContentType(Auth::user(), (int) $validated['content_type_id']), 403, 'You can only allocate content types you work in yourself.');

        $before = $this->exceptionsOf($user);
        ModuleAllocation::updateOrCreate(
            ['subject_type' => 'user', 'subject_id' => $user->id, 'module' => 'content', 'content_type_id' => $validated['content_type_id'], 'effect' => $validated['effect']],
            ['expires_at' => $validated['expires_at'] ?? null, 'created_by' => Auth::id()]
        );
        app(AccessChanges::class)->record('user', $user->id, 'exceptions', $before, $this->exceptionsOf($user));

        return redirect()->back()
            ->with('success', $validated['effect'] === 'allow' ? 'Content type added for this person.' : 'Content type taken away from this person.');
    }

    public function removeContentTypeAllocation(User $user, ModuleAllocation $allocation)
    {
        $this->checkPermission(['edit-users', 'edit-roles']);
        Gate::authorize('manage', $user);
        abort_unless($allocation->subject_type === 'user' && (int) $allocation->subject_id === $user->id, 404);

        $before = $this->exceptionsOf($user);
        $allocation->delete();
        app(AccessChanges::class)->record('user', $user->id, 'exceptions', $before, $this->exceptionsOf($user));

        return redirect()->back()
            ->with('success', 'Content type exception removed.');
    }

    public function approve(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);
        Gate::authorize('manage', $user);

        // The approve dialog pre-selects Contributor (decision A8); the approver may pick another role.
        $validated = $request->validate([
            'role_id' => 'nullable|integer|exists:cms_roles,id',
        ]);
        $role = isset($validated['role_id']) ? CmsRole::find($validated['role_id']) : null;
        if ($role) {
            $this->guardRoleChoice($role);
        }

        app(UserAccountStatusService::class)->approve($user, Auth::id());

        if ($role) {
            $this->setGlobalRole($user, $role);

            return redirect()->back()
                ->with('success', "User approved as {$role->name}.");
        }

        // Without a role the approver is reminded to give them one (decision F6).
        return redirect()->back()
            ->with('success', $user->roles()->exists()
                ? 'User approved successfully.'
                : 'User approved. They have no role yet: assign one so they can start working.');
    }

    public function reject(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);
        Gate::authorize('manage', $user);

        if ($user->isLastSuperAdmin()) {
            return redirect()->back()
                ->with('error', 'The last super admin cannot be rejected.');
        }

        $validated = $request->validate([
            'content_visibility' => ['nullable', 'in:'.implode(',', SuspendedContentVisibility::values())],
        ]);

        $visibility = isset($validated['content_visibility'])
            ? SuspendedContentVisibility::from($validated['content_visibility'])
            : null;

        if ($visibility && ! $this->canManageSuspendedContentVisibility()) {
            abort(403, 'Only super administrators can control publication visibility.');
        }

        app(UserAccountStatusService::class)->reject($user, $visibility, Auth::id());

        return redirect()->back()
            ->with('success', 'User registration rejected.');
    }

    public function suspend(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);
        Gate::authorize('manage', $user);

        if ($user->isLastSuperAdmin()) {
            return redirect()->back()
                ->with('error', 'The last super admin cannot be suspended.');
        }

        $validated = $request->validate([
            'content_visibility' => ['nullable', 'in:'.implode(',', SuspendedContentVisibility::values())],
        ]);

        $visibility = isset($validated['content_visibility'])
            ? SuspendedContentVisibility::from($validated['content_visibility'])
            : null;

        if ($visibility && ! $this->canManageSuspendedContentVisibility()) {
            abort(403, 'Only super administrators can control publication visibility.');
        }

        app(UserAccountStatusService::class)->suspend($user, $visibility, Auth::id());

        return redirect()->back()
            ->with('success', 'User suspended successfully.');
    }

    public function unsuspend(User $user)
    {
        $this->checkPermission(['edit-users']);
        Gate::authorize('manage', $user);

        app(UserAccountStatusService::class)->unsuspend($user, Auth::id());

        return redirect()->back()
            ->with('success', 'User restored successfully.');
    }

    public function updateContentVisibility(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);

        if (! $this->canManageSuspendedContentVisibility()) {
            abort(403, 'Only super administrators can control publication visibility.');
        }

        $validated = $request->validate([
            'content_visibility' => ['required', 'in:'.implode(',', SuspendedContentVisibility::values())],
        ]);

        app(UserAccountStatusService::class)->updateContentVisibility(
            $user,
            SuspendedContentVisibility::from($validated['content_visibility']),
            Auth::id()
        );

        return redirect()->back()
            ->with('success', 'Publication visibility updated successfully.');
    }

    protected function canManageSuspendedContentVisibility(): bool
    {
        $actor = Auth::user();

        return $actor && $actor->isSuperAdmin();
    }

    /**
     * Only a Super Admin gives the Super Admin role; others give roles below their own whose
     * permissions they hold themselves.
     */
    private function guardRoleChoice(CmsRole $role): void
    {
        $this->guardAgainstEscalation($role->slug === 'super-admin', PermissionRegistry::normalise($role->permissions()->pluck('slug')));

        $actor = Auth::user();
        abort_unless($actor->isSuperAdmin() || $actor->rank() < $role->rank(), 403, 'You can only give roles below your own.');
    }

    /**
     * One global role per person (decision A7): the new role replaces the old ones.
     */
    private function setGlobalRole(User $user, CmsRole $role, $expiresAt = null): void
    {
        $actor = Auth::user();
        $before = $this->rolesOf($user);

        foreach ($user->userRoles()->whereNull('team_id')->with('role')->get() as $current) {
            abort_unless($actor->isSuperAdmin() || $actor->rank() < ($current->role?->rank() ?? 99), 403, 'You can only change roles below your own.');
            $current->delete();
        }

        $user->assignRole($role, null, $expiresAt);
        app(AccessChanges::class)->record('user', $user->id, 'roles', $before, $this->rolesOf($user->fresh()));
    }

    /**
     * The person's roles, as the change log shows them.
     *
     * @return list<string>
     */
    private function rolesOf(User $user): array
    {
        return $user->userRoles()->with(['role:id,name', 'team:id,name'])->get()->toBase()
            ->map(fn ($row) => ($row->role?->name ?? '?').($row->team ? " ({$row->team->name})" : '').($row->expires_at ? ' until '.$row->expires_at->toDateString() : ''))
            ->sort()->values()->all();
    }

    /**
     * The person's own grants, denials and content-type exceptions, as the change log shows them.
     *
     * @return list<string>
     */
    private function exceptionsOf(User $user): array
    {
        $until = fn ($date) => $date ? ' until '.$date->toDateString() : '';

        $permissions = $user->userPermissions()->with('permission:id,slug')->get()->toBase()
            ->map(fn ($row) => ($row->granted ? 'Granted ' : 'Denied ').PermissionRegistry::label((string) $row->permission?->slug).$until($row->expires_at));
        $types = ModuleAllocation::where('subject_type', 'user')->where('subject_id', $user->id)->with('contentType:id,name')->get()->toBase()
            ->map(fn ($row) => ($row->effect === 'allow' ? 'Content type added: ' : 'Content type removed: ').($row->contentType?->name ?? 'all').$until($row->expires_at));

        return $permissions->merge($types)->sort()->values()->all();
    }

    /**
     * Non-super-admins may only hand out access they already hold themselves.
     */
    private function guardAgainstEscalation(bool $grantsSuperAdmin, array $permissionSlugs): void
    {
        $actor = auth()->user();

        if ($actor->isSuperAdmin()) {
            return;
        }

        abort_if($grantsSuperAdmin, 403, 'Only a super admin can assign the super admin role.');

        foreach ($permissionSlugs as $slug) {
            abort_unless($actor->hasPermission($slug), 403, "You cannot grant the \"{$slug}\" permission because you do not hold it.");
        }
    }
}
