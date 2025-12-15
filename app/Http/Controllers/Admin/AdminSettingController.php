<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AdminSettingController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'settings';

    public function index()
    {
        $this->checkPermission(['manage-settings']);

        return Inertia::render('Admin/Settings/Security');
    }

    public function show()
    {
        $this->checkPermission(['manage-settings']);

        $settings = Setting::first() ?? new Setting();

        return Inertia::render('Admin/Settings/Security', [
            'settings' => $settings
        ]);
    }

    public function update(Request $request)
    {
        $this->checkPermission(['manage-settings']);

        $validatedData = $request->validate([
            'password_expiry' => ['boolean'],
            'passwordless_login' => ['boolean'],
            'two_factor_authentication' => ['boolean'],
        ]);

        Setting::updateOrCreate([], $validatedData);

        return redirect()->back()->with('success', 'Settings updated successfully.');
    }

    public function security()
    {
        $this->checkPermission(['manage-settings']);
        
        $settings = Setting::first() ?? new Setting();
        
        return Inertia::render('Admin/Settings/Security', [
            'settings' => $settings
        ]);
    }

    public function updateSecurity(Request $request)
    {
        $this->checkPermission(['manage-settings']);

        $validatedData = $request->validate([
            'password_expiry' => ['boolean'],
            'passwordless_login' => ['boolean'],
            'two_factor_authentication' => ['boolean'],
        ]);

        Setting::updateOrCreate([], $validatedData);

        return redirect()->back()->with('success', 'Security settings updated successfully.');
    }
}
