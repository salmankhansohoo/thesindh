<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsRole;
use App\Models\Permission;
use App\Services\Access\PermissionRegistry;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PermissionController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'permissions';

    /**
     * The permissions the CMS checks, by module, and which roles hold each. Permissions come from
     * code (PermissionRegistry), so this screen is a reference: roles are changed on the role screens.
     */
    public function index()
    {
        $this->checkPermission(['view-permissions']);

        $ids = Permission::whereIn('slug', PermissionRegistry::all())->pluck('id', 'slug');
        $holders = [];
        foreach (CmsRole::with('permissions:id,slug')->orderBy('level')->get() as $role) {
            foreach (PermissionRegistry::normalise($role->permissions->pluck('slug')) as $slug) {
                $holders[$slug][] = $role->name;
            }
        }

        $modules = collect(PermissionRegistry::matrix()['modules'])->map(fn (array $module) => [
            'key' => $module['key'],
            'label' => $module['label'],
            'permissions' => collect($module['actions'])->map(function (string $action) use ($module, $ids, $holders) {
                $slug = "{$module['key']}.{$action}";

                return ['id' => $ids[$slug] ?? null, 'slug' => $slug, 'label' => PermissionRegistry::ACTION_LABELS[$action] ?? $action, 'roles' => $holders[$slug] ?? []];
            })->all(),
        ])->all();

        return Inertia::render('Admin/Permissions/Index', [
            'modules' => $modules,
        ]);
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
}
