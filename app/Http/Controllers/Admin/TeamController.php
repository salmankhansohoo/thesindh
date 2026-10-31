<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Team;
use App\Models\User;
use App\Models\CmsRole;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TeamController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'teams';

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $this->checkPermission(['view-teams']);

        $query = Team::with(['owner', 'users'])
            ->withCount(['users as members_count']);

        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $teams = $query->orderBy('name')
            ->paginate(20);

        return Inertia::render('Admin/Teams/Index', [
            'teams' => $teams,
            'filters' => $request->only(['search']),
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $this->checkPermission(['create-teams']);

        $users = User::orderBy('name')->get(['id', 'name', 'email']);

        return Inertia::render('Admin/Teams/Create', [
            'users' => $users,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->checkPermission(['create-teams']);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'owner_id' => 'required|integer|exists:users,id',
            'is_active' => 'boolean',
            'settings' => 'nullable|array',
        ]);

        $validated['slug'] = Str::slug($validated['name']);

        // Check if slug already exists
        $counter = 1;
        $originalSlug = $validated['slug'];
        while (Team::where('slug', $validated['slug'])->exists()) {
            $validated['slug'] = $originalSlug . '-' . $counter;
            $counter++;
        }

        Team::create($validated);

        return redirect()->route('admin.teams.index')
            ->with('success', 'Team created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Team $team)
    {
        $this->checkPermission(['view-teams']);

        $team->load([
            'owner',
            'users.roles' => function ($query) use ($team) {
                $query->wherePivot('team_id', $team->id);
            },
            'userRoles.user',
            'userRoles.role',
            'userPermissions.user',
            'userPermissions.permission'
        ]);

        return Inertia::render('Admin/Teams/Show', [
            'team' => $team,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Team $team)
    {
        $this->checkPermission(['edit-teams']);

        $users = User::orderBy('name')->get(['id', 'name', 'email']);

        return Inertia::render('Admin/Teams/Edit', [
            'team' => $team,
            'users' => $users,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Team $team)
    {
        $this->checkPermission(['edit-teams']);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'owner_id' => 'required|integer|exists:users,id',
            'is_active' => 'boolean',
            'settings' => 'nullable|array',
        ]);

        $validated['slug'] = Str::slug($validated['name']);

        // Check if slug already exists (excluding current team)
        $counter = 1;
        $originalSlug = $validated['slug'];
        while (Team::where('slug', $validated['slug'])
            ->where('id', '!=', $team->id)
            ->exists()) {
            $validated['slug'] = $originalSlug . '-' . $counter;
            $counter++;
        }

        $team->update($validated);

        return redirect()->route('admin.teams.index')
            ->with('success', 'Team updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Team $team)
    {
        $this->checkPermission(['delete-teams']);

        // Remove all user role and permission assignments for this team
        $team->userRoles()->delete();
        $team->userPermissions()->delete();

        $team->delete();

        return redirect()->route('admin.teams.index')
            ->with('success', 'Team deleted successfully.');
    }

    /**
     * Add member to team.
     */
    public function addMember(Request $request, Team $team)
    {
        $this->checkPermission(['edit-teams']);

        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'role_id' => 'required|integer|exists:cms_roles,id',
            'expires_at' => 'nullable|date|after:now',
        ]);

        $user = User::find($validated['user_id']);
        $role = CmsRole::find($validated['role_id']);

        // Team roles can't hand out more access than the person adding the member holds.
        $actor = Auth::user();
        if (! $actor->isSuperAdmin()) {
            abort_if($role->slug === 'super-admin', 403, 'Only a super admin can assign the super admin role.');
            foreach ($role->permissions()->pluck('slug') as $slug) {
                abort_unless($actor->hasPermission($slug), 403, "You cannot grant the \"{$slug}\" permission because you do not hold it.");
            }
        }

        $team->addMember($user, $role, $validated['expires_at'] ?? null);

        return response()->json(['message' => 'Member added to team successfully.']);
    }

    /**
     * Remove member from team.
     */
    public function removeMember(Request $request, Team $team)
    {
        $this->checkPermission(['edit-teams']);

        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
        ]);

        $user = User::find($validated['user_id']);
        $team->removeMember($user);

        return response()->json(['message' => 'Member removed from team successfully.']);
    }

    /**
     * Get team members with their roles.
     */
    public function getMembers(Team $team)
    {
        $this->checkPermission(['view-teams']);

        $members = $team->getMembersWithRoles();

        return response()->json($members);
    }

    /**
     * Get teams for API/AJAX requests.
     */
    public function getTeams(Request $request)
    {
        $this->checkPermission(['view-teams']);

        $query = Team::active();

        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $teams = $query->orderBy('name')
            ->get(['id', 'name', 'slug', 'description']);

        return response()->json($teams);
    }
}
