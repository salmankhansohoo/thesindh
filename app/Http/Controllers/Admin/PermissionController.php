<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PermissionController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'permissions';

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $this->checkPermission(['view-permissions']);

        $permissions = Permission::with('roles')
            ->withCount(['roles', 'users'])
            ->orderBy('group')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate(50);

        $groups = Permission::getGroups();

        return Inertia::render('Admin/Permissions/Index', [
            'permissions' => $permissions,
            'groups' => $groups,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $this->checkPermission(['create-permissions']);

        $groups = Permission::getGroups();

        return Inertia::render('Admin/Permissions/Create', [
            'groups' => $groups,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->checkPermission(['create-permissions']);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'group' => 'nullable|string|max:100',
            'is_active' => 'boolean',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        $validated['slug'] = Str::slug($validated['name']);

        // Check if slug already exists
        $counter = 1;
        $originalSlug = $validated['slug'];
        while (Permission::where('slug', $validated['slug'])->exists()) {
            $validated['slug'] = $originalSlug . '-' . $counter;
            $counter++;
        }

        Permission::create($validated);

        return redirect()->route('admin.permissions.index')
            ->with('success', 'Permission created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Permission $permission)
    {
        $this->checkPermission(['view-permissions']);

        $permission->load(['roles', 'users']);

        return Inertia::render('Admin/Permissions/Show', [
            'permission' => $permission,
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Permission $permission)
    {
        $this->checkPermission(['edit-permissions']);

        $groups = Permission::getGroups();

        return Inertia::render('Admin/Permissions/Edit', [
            'permission' => $permission,
            'groups' => $groups,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Permission $permission)
    {
        $this->checkPermission(['edit-permissions']);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'group' => 'nullable|string|max:100',
            'is_active' => 'boolean',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        $validated['slug'] = Str::slug($validated['name']);

        // Check if slug already exists (excluding current permission)
        $counter = 1;
        $originalSlug = $validated['slug'];
        while (Permission::where('slug', $validated['slug'])
            ->where('id', '!=', $permission->id)
            ->exists()) {
            $validated['slug'] = $originalSlug . '-' . $counter;
            $counter++;
        }

        $permission->update($validated);

        return redirect()->route('admin.permissions.index')
            ->with('success', 'Permission updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Permission $permission)
    {
        $this->checkPermission(['delete-permissions']);

        // Prevent deletion of permissions that are assigned to roles or users
        if ($permission->roles()->count() > 0 || $permission->users()->count() > 0) {
            return redirect()->route('admin.permissions.index')
                ->with('error', 'Cannot delete permission that is assigned to roles or users.');
        }

        $permission->delete();

        return redirect()->route('admin.permissions.index')
            ->with('success', 'Permission deleted successfully.');
    }

    /**
     * Get permissions for API/AJAX requests.
     */
    public function getPermissions(Request $request)
    {
        $this->checkPermission(['view-permissions']);

        $query = Permission::active();

        if ($request->has('group')) {
            $query->where('group', $request->get('group'));
        }

        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $permissions = $query->orderBy('group')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'description', 'group']);

        if ($request->has('grouped') && $request->get('grouped')) {
            return response()->json($permissions->groupBy('group'));
        }

        return response()->json($permissions);
    }

    /**
     * Bulk update permissions order.
     */
    public function updateOrder(Request $request)
    {
        $this->checkPermission(['edit-permissions']);

        $validated = $request->validate([
            'permissions' => 'required|array',
            'permissions.*.id' => 'required|integer|exists:permissions,id',
            'permissions.*.sort_order' => 'required|integer|min:0',
        ]);

        foreach ($validated['permissions'] as $permissionData) {
            Permission::where('id', $permissionData['id'])
                ->update(['sort_order' => $permissionData['sort_order']]);
        }

        return response()->json(['message' => 'Permission order updated successfully.']);
    }
}
