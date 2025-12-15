<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CmsSetting;
use App\Traits\HasPermissionChecking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CmsSettingController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'cms-settings';
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $this->checkPermission('view');

        $query = CmsSetting::query();
        if ($request->has('group') && $request->group) {
            $query->where('group', $request->group);
        }
        if ($request->has('search') && $request->search) {
            $query->where(function($q) use ($request) {
                $q->where('key', 'like', '%' . $request->search . '%')
                  ->orWhere('label', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }
        $settings = $query->orderBy('group')->orderBy('label')->paginate(20);
        $groups = CmsSetting::distinct()->pluck('group')->toArray();
        // In a real application, you would return a view:
        // return view('admin.cms_settings.index', compact('settings', 'groups'));
        return response()->json(['settings' => $settings, 'groups' => $groups]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $this->checkPermission('create');

        // In a real application, you would return a view:
        // return view('admin.cms_settings.create');
        return response()->json(['message' => 'Show create form']);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->checkPermission('create');

        $validator = Validator::make($request->all(), [
            'key' => 'required|string|unique:cms_settings,key|max:255',
            'value' => 'nullable|string',
            'type' => 'required|string|in:text,textarea,image,json,boolean,number,url,email,color',
            'group' => 'required|string|max:255',
            'label' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'is_editable' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
            'options' => 'nullable|json',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $request->all();
        // Ensure boolean values are correctly stored
        $data['is_editable'] = $request->boolean('is_editable', true);
        $data['is_active'] = $request->boolean('is_active', true);

        $setting = CmsSetting::create($data);

        // In a real application, you would redirect with a success message:
        // return redirect()->route('admin.cms_settings.index')->with('success', 'Setting created successfully.');
        return response()->json(['message' => 'Setting created successfully.', 'setting' => $setting], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(CmsSetting $cmsSetting) // Route model binding
    {
        $this->checkPermission('view');

        // return view('admin.cms_settings.show', compact('cmsSetting'));
        return response()->json($cmsSetting);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(CmsSetting $cmsSetting)
    {
        $this->checkPermission('edit');
        // In a real application, you would return a view:
        // return view('admin.cms_settings.edit', compact('cmsSetting'));
        return response()->json($cmsSetting);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, CmsSetting $cmsSetting)
    {
        $this->checkPermission('edit');

        $validator = Validator::make($request->all(), [
            'key' => 'required|string|max:255|unique:cms_settings,key,' . $cmsSetting->id,
            'value' => 'nullable|string',
            'type' => 'required|string|in:text,textarea,image,json,boolean,number,url,email,color',
            'group' => 'required|string|max:255',
            'label' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'is_editable' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
            'options' => 'nullable|json',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $data = $request->all();
        // Ensure boolean values are correctly stored
        $data['is_editable'] = $request->boolean('is_editable', $cmsSetting->is_editable);
        $data['is_active'] = $request->boolean('is_active', $cmsSetting->is_active);


        $cmsSetting->update($data);

        // In a real application, you would redirect with a success message:
        // return redirect()->route('admin.cms_settings.index')->with('success', 'Setting updated successfully.');
        return response()->json(['message' => 'Setting updated successfully.', 'setting' => $cmsSetting]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(CmsSetting $cmsSetting)
    {
        $this->checkPermission('delete');

        if (!$cmsSetting->is_editable) {
            // return redirect()->route('admin.cms_settings.index')->with('error', 'This setting cannot be deleted.');
             return response()->json(['message' => 'This setting cannot be deleted.'], 403);
        }
        $cmsSetting->delete();
        // In a real application, you would redirect with a success message:
        // return redirect()->route('admin.cms_settings.index')->with('success', 'Setting deleted successfully.');
        return response()->json(['message' => 'Setting deleted successfully.']);
    }

    /**
     * API endpoint to get all settings or by group.
     */
    public function getSettings(Request $request)
    {
        $this->checkPermission('view');

        $group = $request->query('group');
        $keys = $request->query('keys'); // Comma-separated string of keys

        $query = CmsSetting::active();

        if ($group) {
            $query->where('group', $group);
        }

        if ($keys) {
            $query->whereIn('key', explode(',', $keys));
        }

        $settings = $query->get()->pluck('value', 'key');

        // Process settings based on their type
        $processedSettings = $settings->mapWithKeys(function ($value, $key) {
            $settingModel = CmsSetting::where('key', $key)->first(); // inefficient, better to use the collection
            if ($settingModel) {
                 if (in_array($settingModel->type, ['json', 'array']) && is_string($value)) {
                    $decoded = json_decode($value, true);
                    return [$key => json_last_error() === JSON_ERROR_NONE ? $decoded : $value];
                }
                if ($settingModel->type === 'boolean') {
                    return [$key => filter_var($value, FILTER_VALIDATE_BOOLEAN)];
                }
                if ($settingModel->type === 'number') {
                    return [$key => is_numeric($value) ? (float)$value : $value];
                }
            }
            return [$key => $value];
        });


        return response()->json($processedSettings);
    }
}
