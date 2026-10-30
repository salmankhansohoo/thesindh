<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Models\User;
use App\Models\CmsRole;
use App\Models\Permission;
use App\Models\Team;
use App\Services\UserAccountStatusService;
use App\Services\UserContentVisibilityService;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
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

        $pendingUsersCount = User::where('account_status', AccountStatus::Pending->value)->count();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => $request->only(['search', 'role', 'team', 'account_status']),
            'pendingUsersCount' => $pendingUsersCount,
            'accountStatuses' => AccountStatus::toSelectOptions(),
            'suspendedContentVisibilities' => SuspendedContentVisibility::toSelectOptions(),
            'defaultSuspendedContentVisibility' => app(UserContentVisibilityService::class)->defaultVisibility()->value,
            'canManageSuspendedContentVisibility' => $this->canManageSuspendedContentVisibility(),
            'roles' => CmsRole::active()->get(['id', 'name', 'slug']),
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
            'roles.*' => 'integer|exists:roles,id',
            'team_roles' => 'array',
            'team_roles.*.team_id' => 'required|integer|exists:teams,id',
            'team_roles.*.role_ids' => 'required|array',
            'team_roles.*.role_ids.*' => 'integer|exists:roles,id',
        ]);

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
            'available_permissions' => Permission::active()->orderBy('group')->orderBy('name')->get(['id', 'name', 'slug', 'group']),
            'available_teams' => Team::active()->orderBy('name')->get(['id', 'name', 'slug']),
            'accountStatuses' => AccountStatus::toSelectOptions(),
            'suspendedContentVisibilities' => SuspendedContentVisibility::toSelectOptions(),
            'defaultSuspendedContentVisibility' => app(UserContentVisibilityService::class)->defaultVisibility()->value,
            'canManageSuspendedContentVisibility' => $this->canManageSuspendedContentVisibility(),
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

        $currentUser = Auth::user();

        // Main superadmin (ID 1) can never be deleted
        if ($user->id === 1) {
            return redirect()->route('admin.users.index')
                ->with('error', 'The main superadmin account cannot be deleted.');
        }

        // Prevent deletion of current user
        if ($user->id === $currentUser->id) {
            return redirect()->route('admin.users.index')
                ->with('error', 'You cannot delete your own account.');
        }

        // Check if target user has superadmin role
        $targetHasSuperadminRole = $user->userRoles()
            ->whereHas('role', function ($query) {
                $query->where('name', 'like', '%superadmin%')
                      ->orWhere('name', 'like', '%super admin%');
            })
            ->exists();

        // If target is a superadmin, only the main superadmin (ID 1) can delete them
        if ($targetHasSuperadminRole && $currentUser->id !== 1) {
            return redirect()->route('admin.users.index')
                ->with('error', 'Only the main superadmin can delete other superadmin users.');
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

        $validated = $request->validate([
            'role_id' => 'required|integer|exists:roles,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $role = CmsRole::find($validated['role_id']);
        $team = $validated['team_id'] ? Team::find($validated['team_id']) : null;

        $this->guardAgainstEscalation($role->slug === 'super-admin', $role->permissions()->pluck('slug')->all());

        // Check if the user already has this role for this team
        $existingAssignment = $user->userRoles()
            ->where('role_id', $validated['role_id'])
            ->where('team_id', $validated['team_id'])
            ->first();

        if ($existingAssignment) {
            return redirect()->back()
                ->with('error', 'User already has this role' . ($team ? ' for this team' : '') . '.');
        }

        $user->assignRole($role, $team, $validated['expires_at'] ?? null);

        return redirect()->back()
            ->with('success', 'Role assigned successfully.');
    }

    /**
     * Remove role from user.
     */
    public function removeRole(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-roles']);

        $validated = $request->validate([
            'user_role_id' => 'required|integer|exists:user_roles,id',
        ]);

        // Find the user role and remove it
        $userRole = $user->userRoles()->find($validated['user_role_id']);

        if (!$userRole) {
            return redirect()->back()
                ->with('error', 'Role assignment not found.');
        }

        $userRole->delete();

        return redirect()->back()
            ->with('success', 'Role removed successfully.');
    }

    /**
     * Grant permission to user.
     */
    public function grantPermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);

        $validated = $request->validate([
            'permission_id' => 'required|integer|exists:permissions,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $permission = Permission::find($validated['permission_id']);
        $team = $validated['team_id'] ? Team::find($validated['team_id']) : null;

        $this->guardAgainstEscalation(false, [$permission->slug]);

        // Check if the user already has this permission for this team
        $existingAssignment = $user->userPermissions()
            ->where('permission_id', $validated['permission_id'])
            ->where('team_id', $validated['team_id'])
            ->first();

        if ($existingAssignment) {
            return redirect()->back()
                ->with('error', 'User already has this permission' . ($team ? ' for this team' : '') . '.');
        }

        $user->givePermissionTo($permission, $team, $validated['expires_at'] ?? null);

        return redirect()->back()
            ->with('success', 'Permission granted successfully.');
    }

    /**
     * Revoke permission from user.
     */
    public function revokePermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);

        $validated = $request->validate([
            'user_permission_id' => 'required|integer|exists:user_permissions,id',
        ]);

        // Find the user permission and remove it
        $userPermission = $user->userPermissions()->find($validated['user_permission_id']);

        if (!$userPermission) {
            return redirect()->back()
                ->with('error', 'Permission assignment not found.');
        }

        $userPermission->delete();

        return redirect()->back()
            ->with('success', 'Permission revoked successfully.');
    }

    /**
     * Deny permission to user.
     */
    public function denyPermission(Request $request, User $user)
    {
        $this->checkPermission(['edit-users', 'edit-permissions']);

        $validated = $request->validate([
            'permission_id' => 'required|integer|exists:permissions,id',
            'team_id' => 'nullable|integer|exists:teams,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $permission = Permission::find($validated['permission_id']);
        $team = $validated['team_id'] ? Team::find($validated['team_id']) : null;

        $user->denyPermissionTo($permission, $team, $validated['expires_at'] ?? null);

        return redirect()->back()
            ->with('success', 'Permission denied successfully.');
    }

    public function approve(User $user)
    {
        $this->checkPermission(['edit-users']);

        app(UserAccountStatusService::class)->approve($user, Auth::id());

        return redirect()->back()
            ->with('success', 'User approved successfully.');
    }

    public function reject(Request $request, User $user)
    {
        $this->checkPermission(['edit-users']);

        if ($user->id === 1) {
            return redirect()->back()
                ->with('error', 'This user cannot be rejected.');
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

        if ($user->id === 1) {
            return redirect()->back()
                ->with('error', 'This user cannot be suspended.');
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

        return $actor && ($actor->id === 1 || $actor->hasRole('super-admin'));
    }

    /**
     * Non-super-admins may only hand out access they already hold themselves.
     */
    private function guardAgainstEscalation(bool $grantsSuperAdmin, array $permissionSlugs): void
    {
        $actor = auth()->user();

        if ($actor->id === 1 || $actor->hasRole('super-admin')) {
            return;
        }

        abort_if($grantsSuperAdmin, 403, 'Only a super admin can assign the super admin role.');

        foreach ($permissionSlugs as $slug) {
            abort_unless($actor->hasPermission($slug), 403, "You cannot grant the \"{$slug}\" permission because you do not hold it.");
        }
    }
}
