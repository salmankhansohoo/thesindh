<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Traits\HasPermissionChecking;
use App\Models\Personalisation;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;

class AdminPersonalisationController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'personalisation';

    public function index()
    {
        $this->checkPermission(['view-personalisation']);

        $personalisation = Personalisation::first();

        return Inertia::render('Admin/Settings/Personalisation', [
            'personalisation' => $personalisation,
        ]);
    }

    public function upload(Request $request)
    {
        $this->checkPermission(['view-personalisation']);

        // FilePond sends files as individual uploads
        $request->validate([
            'filepond' => ['required', 'file', 'max:5120'], // 5MB max
        ]);

        if ($request->hasFile('filepond')) {
            $file = $request->file('filepond');
            
            // Validate file type based on the file extension
            $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'ico'];
            $extension = strtolower($file->getClientOriginalExtension());
            
            if (!in_array($extension, $allowedExtensions)) {
                return response()->json(['error' => 'Invalid file type'], 422);
            }

            $fileName = uniqid() . '.' . $extension;

            $path = $file->storeAs(
                'personalisation',
                $fileName,
                'public'
            );

            // Return the path for FilePond to use as serverId
            return response($path);
        }
        
        return response()->json(['error' => 'No file uploaded'], 400);
    }

    public function store(Request $request)
    {
        $this->checkPermission(['view-personalisation']);

        $validated = $request->validate([
            'app_name' => ['nullable', 'string', 'max:100'],
            'copyright_text' => ['nullable', 'string', 'max:500'],
            'app_logo' => ['nullable', 'string'],
            'app_logo_dark' => ['nullable', 'string'],
            'favicon' => ['nullable', 'string'],
        ]);

        $personalisation = Personalisation::firstOrCreate();

        // Clean up old files if new ones are provided
        $fieldsWithFiles = ['app_logo', 'app_logo_dark', 'favicon'];
        foreach ($fieldsWithFiles as $field) {
            if (!empty($validated[$field]) && $personalisation->$field && $personalisation->$field !== $validated[$field]) {
                if (Storage::disk('public')->exists($personalisation->$field)) {
                    Storage::disk('public')->delete($personalisation->$field);
                }
            }
        }

        $personalisation->update($validated);

        return redirect()->back()->with('success', 'Personalisation settings updated successfully.');
    }    public function updateInfo(Request $request)
    {
        $this->checkPermission(['view-personalisation']);
        
        $this->authorize('update-personalisation');

        $validated = $request->validate([
            'app_name' => ['nullable', 'string', 'max:100'],
            'copyright_text' => ['nullable', 'string', 'max:50'],
        ]);

        $personalisation = Personalisation::firstOrCreate();

        $personalisation->update($validated);

        return redirect()->back()->with('success', 'Settings updated successfully.');
    }

    public function delete(Request $request)
    {
        $this->checkPermission(['view-personalisation']);
        
        $this->authorize('delete-personalisation-files');

        $request->validate([
            'field' => ['required', 'string', 'in:app_logo,app_logo_dark,favicon'],
        ]);

        $field = $request->input('field');
        $personalisation = Personalisation::first();

        if ($personalisation && $personalisation->$field) {
            if (Storage::disk('public')->exists($personalisation->$field)) {
                Storage::disk('public')->delete($personalisation->$field);
            }
            $personalisation->update([$field => null]);
        }

        return response()->json(['success' => true]);
    }
}
