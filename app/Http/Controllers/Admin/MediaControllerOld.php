<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\MediaFolder;
use App\Models\MediaSetting;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Intervention\Image\Laravel\Facades\Image;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    /**
     * Display a listing of media files.
     */
    public function index(Request $request): Response
    {
        $folderId = $request->get('folder');
        $search = $request->get('search');
        $type = $request->get('type');

        $query = Media::query()->with(['folder']);

        if ($folderId) {
            $query->where('folder_id', $folderId);
        } else {
            $query->whereNull('folder_id');
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('original_name', 'like', "%{$search}%")
                  ->orWhere('alt', 'like', "%{$search}%");
            });
        }

        if ($type) {
            $query->where('mime_type', 'like', "{$type}/%");
        }

        $media = $query->orderBy('created_at', 'desc')->paginate(20);
        $folders = MediaFolder::getTree($folderId);
        $currentFolder = $folderId ? MediaFolder::find($folderId) : null;

        // Get breadcrumbs
        $breadcrumbs = [];
        if ($currentFolder) {
            $current = $currentFolder;
            while ($current) {
                array_unshift($breadcrumbs, [
                    'id' => $current->id,
                    'name' => $current->name,
                ]);
                $current = $current->parent;
            }
        }

        return Inertia::render('Admin/Media/Index', [
            'media' => $media,
            'folders' => $folders,
            'currentFolder' => $currentFolder,
            'breadcrumbs' => $breadcrumbs,
            'filters' => [
                'search' => $search,
                'type' => $type,
                'folder' => $folderId,
            ],
        ]);
    }

    /**
     * Store a newly uploaded media file.
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|max:20480', // 20MB max
            'folder_id' => 'nullable|exists:media_folders,id',
            'alt' => 'nullable|string|max:255',
            'title' => 'nullable|string|max:255',
            'caption' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $file = $request->file('file');
        $settings = MediaSetting::getSettings();
        
        try {
            // Generate unique filename
            $originalName = $file->getClientOriginalName();
            $extension = $file->getClientOriginalExtension();
            $name = pathinfo($originalName, PATHINFO_FILENAME);
            $fileName = Str::slug($name) . '_' . time() . '.' . $extension;
            
            // Store file
            $path = $file->storeAs('media', $fileName, 'public');
            
            // Get file info
            $size = $file->getSize();
            $mimeType = $file->getMimeType();
            $width = null;
            $height = null;
            
            // Process image if it's an image
            if (str_starts_with($mimeType, 'image/')) {
                $image = Image::read($file->getRealPath());
                $width = $image->width();
                $height = $image->height();
                
                // Apply settings
                if ($settings['auto_orientation']) {
                    $image->orientate();
                }
                
                if ($settings['size_optimization']) {
                    $image->save(storage_path('app/public/' . $path), $settings['image_quality']);
                }
                
                // Generate thumbnails if enabled
                if ($settings['generate_thumbnails']) {
                    $this->generateThumbnails($path, $image, $settings['thumbnail_sizes']);
                }
            }
            
            // Create media record
            $media = Media::create([
                'uuid' => Str::uuid(),
                'name' => $name,
                'file_name' => $fileName,
                'original_name' => $originalName,
                'path' => $path,
                'mime_type' => $mimeType,
                'extension' => $extension,
                'size' => $size,
                'storage_disk' => 'public',
                'width' => $width,
                'height' => $height,
                'folder_id' => $request->folder_id,
                'alt' => $request->alt,
                'title' => $request->title,
                'caption' => $request->caption,
                'custom_properties' => [],
                'generated_conversions' => [],
            ]);
            
            return response()->json([
                'success' => true,
                'media' => $media->load('folder'),
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to upload file: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified media file.
     */
    public function show(Media $media): JsonResponse
    {
        return response()->json([
            'media' => $media->load('folder'),
        ]);
    }

    /**
     * Update the specified media file.
     */
    public function update(Request $request, Media $media): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'alt' => 'nullable|string|max:255',
            'title' => 'nullable|string|max:255',
            'caption' => 'nullable|string|max:1000',
            'folder_id' => 'nullable|exists:media_folders,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $media->update($request->only([
            'name',
            'alt', 
            'title',
            'caption',
            'folder_id',
        ]));

        return response()->json([
            'success' => true,
            'media' => $media->load('folder'),
        ]);
    }

    /**
     * Remove the specified media file.
     */
    public function destroy(Media $media): JsonResponse
    {
        try {
            // Delete physical file
            if ($media->path && Storage::disk($media->storage_disk)->exists($media->path)) {
                Storage::disk($media->storage_disk)->delete($media->path);
            }

            // Delete thumbnails
            if ($media->generated_conversions) {
                foreach ($media->generated_conversions as $conversion => $path) {
                    if (Storage::disk($media->storage_disk)->exists($path)) {
                        Storage::disk($media->storage_disk)->delete($path);
                    }
                }
            }

            $media->delete();

            return response()->json([
                'success' => true,
                'message' => 'Media file deleted successfully.',
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete media file: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Store a new folder.
     */
    public function storeFolder(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'parent_id' => 'nullable|exists:media_folders,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $folder = MediaFolder::create([
            'name' => $request->name,
            'description' => $request->description,
            'parent_id' => $request->parent_id,
            'sort_order' => MediaFolder::where('parent_id', $request->parent_id)->count(),
        ]);

        return response()->json([
            'success' => true,
            'folder' => $folder,
        ]);
    }

    /**
     * Update a folder.
     */
    public function updateFolder(Request $request, MediaFolder $mediaFolder): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $mediaFolder->update($request->only(['name', 'description']));

        return response()->json([
            'success' => true,
            'folder' => $mediaFolder,
        ]);
    }

    /**
     * Delete a folder.
     */
    public function deleteFolder(MediaFolder $mediaFolder): JsonResponse
    {
        try {
            // Check if folder has children or media
            if ($mediaFolder->children()->count() > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete folder that contains subfolders.',
                ], 422);
            }

            if ($mediaFolder->media()->count() > 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete folder that contains media files.',
                ], 422);
            }

            $mediaFolder->delete();

            return response()->json([
                'success' => true,
                'message' => 'Folder deleted successfully.',
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete folder: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate thumbnails for an image.
     */
    private function generateThumbnails(string $originalPath, $image, array $sizes): array
    {
        $thumbnails = [];
        $basePath = dirname($originalPath);
        $filename = pathinfo($originalPath, PATHINFO_FILENAME);
        $extension = pathinfo($originalPath, PATHINFO_EXTENSION);

        foreach ($sizes as $size => $dimensions) {
            $thumbnailName = "{$filename}_{$size}.{$extension}";
            $thumbnailPath = "{$basePath}/thumbnails/{$thumbnailName}";
            
            $thumbnail = clone $image;
            $thumbnail->resize($dimensions['width'], $dimensions['height'], function ($constraint) {
                $constraint->aspectRatio();
                $constraint->upsize();
            });
            
            // Ensure thumbnails directory exists
            Storage::disk('public')->makeDirectory(dirname($thumbnailPath));
            
            $thumbnail->save(storage_path('app/public/' . $thumbnailPath));
            $thumbnails[$size] = $thumbnailPath;
        }

        return $thumbnails;
    }
}

        // Add sorting, e.g., by creation date
        $query->orderBy('created_at', 'desc');

        $mediaPaginator = $query->paginate(15)->withQueryString();

        $mediaFolders = MediaFolder::orderBy('id', 'asc')->get();
        $defaultFolder = MediaFolder::where('name', 'Media Library')->whereNull('parent_id')->first();

        return Inertia::render('Admin/Media/Index', [
            'mediaItems' => $mediaPaginator,
            'mediaFolders' => $mediaFolders,
            'defaultFolderId' => $defaultFolder ? $defaultFolder->id : null,
            'filters' => $request->only(['search']),
            'can' => [
                // 'create_media' => $request->user()->can('create', Media::class), // Replaced by trait
                'create_media' => request()->user()?->hasPermission('create-media') ?? false,
            ]
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $this->checkPermission('upload-media');
        // This might not be needed if using a modal for uploads directly in Index
        // If a separate create page is desired, implement it here.
        // For now, let's assume uploads are handled via a modal on the index page.
        return redirect()->route('admin.media.index')->with('info', 'Uploads are handled via the modal on this page.');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $this->checkPermission('upload-media');
        $request->validate([
            'media[]' => 'sometimes|required|array',
            'media[].*' => 'file|mimes:jpg,jpeg,png,gif,svg,webp,mp4,mov,avi,pdf,doc,docx,xls,xlsx,ppt,pptx,txt,zip|max:20480', // Max 20MB per file
            'url' => 'sometimes|required|url',
            'collection' => 'nullable|string|max:255',
            'folder_id' => 'nullable|integer|exists:media_folders,id', // Validate folder_id
        ]);

        $collection = $request->input('collection', 'default');
        // Assuming GlobalSettingController has a static method getSetting
        // If not, it needs to be instantiated or the method made static.
        // For now, let's assume it's: app(GlobalSettingController::class)->getSetting(...)
        // Or, if it's a model with a helper: GlobalSetting::getValue('storage_disk', 'public');
        // For simplicity, let's hardcode for now and address GlobalSettingController later.
        // $currentDisk = GlobalSettingController::getSetting('storage_disk', 'public');
        $currentDisk = config('filesystems.default'); // Get default disk from config
        if ($currentDisk === 'local') { // As per original requirement, map 'local' to 'public'
             $currentDisk = 'public';
        }
        // Fallback if the above doesn't resolve to a valid disk from filesystems.php disks
        if (!array_key_exists($currentDisk, config('filesystems.disks'))) {
            $currentDisk = 'public'; // Default to 'public' if configured default is invalid
        }

        $folderId = $request->input('folder_id');
        if (!$folderId) {
            $defaultFolder = MediaFolder::where('name', 'Media Library')->whereNull('parent_id')->first();
            $folderId = $defaultFolder ? $defaultFolder->id : null;
        }

        $uploadedMediaModels = [];

        if ($request->hasFile('media')) {
            foreach ($request->file('media') as $file) {
                // Pass folderId to uploadFile method
                $mediaData = $this->uploadFile($file, $currentDisk, $collection, 'uploads', $folderId);
                if ($mediaData) {
                    $mediaData['user_id'] = Auth::id(); // Ensure user_id is set
                    $media = Media::create($mediaData);
                    $uploadedMediaModels[] = $media;
                } else {
                    logger()->error("MediaController: Failed to upload a file using FileUploadTrait.");
                }
            }
        } elseif ($request->filled('url')) {
            $url = $request->input('url');
            // Pass folderId to uploadFileFromUrl method
            $mediaData = $this->uploadFileFromUrl($url, $currentDisk, $collection, 'uploads', $folderId);
            if ($mediaData) {
                $mediaData['user_id'] = Auth::id(); // Ensure user_id is set
                $media = Media::create($mediaData);
                $uploadedMediaModels[] = $media;
            } else {
                return back()->with('error', 'Could not process file from URL.')->withInput();
            }
        }

        if (count($uploadedMediaModels) > 0) {
            return back()->with('success', count($uploadedMediaModels) . ' media file(s) uploaded successfully.');
        }

        return back()->with('error', 'No media files were uploaded or processed successfully.')->withInput();
    }

    /**
     * Display the specified resource.
     */
    public function show(Media $media) // Route model binding
    {
        $this->checkPermission('view-media'); // Added
        // Ensure the user has permission to view the medium if policies are in place
        // $this->authorize('view', $medium); // Old policy check
        return Inertia::render('Admin/Media/Show', [
            'medium' => $media->load([]) // ->load([]) can be used to load relationships if needed
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Media $media) // Route model binding
    {
        $this->checkPermission('edit-media'); // Added
        // $this->authorize('update', $medium); // Old policy check
        return Inertia::render('Admin/Media/Edit', [
            'medium' => $media
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Media $media) // Route model binding
    {
        $this->checkPermission('edit-media'); // Added
        // $this->authorize('update', $medium); // Old policy check
        $validatedData = $request->validate([
            'name' => 'required|string|max:255',
            'title' => 'nullable|string|max:255',
            'alt' => 'nullable|string|max:255',
            'caption' => 'nullable|string',
            // 'collection' => 'nullable|string|max:255', // Collection is not typically updated this way
        ]);

        $media->update($validatedData);

        return redirect()->route('admin.media.index')->with('success', 'Media updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Media $media) // Route model binding
    {
        $this->checkPermission('delete-media'); // Added
        // $this->authorize('delete', $medium); // Old policy check
        try {
            // Delete the physical file from storage
            if (Storage::disk($media->disk)->exists($media->path)) {
                Storage::disk($media->disk)->delete($media->path);
            }
            $media->delete();
            return redirect()->route('admin.media.index')->with('success', 'Media deleted successfully.');
        } catch (\Exception $e) {
            logger()->error("Error deleting media {$media->id}: " . $e->getMessage());
            return redirect()->route('admin.media.index')->with('error', 'Error deleting media. Please try again.');
        }
    }

    /**
     * Store a newly created folder in storage.
     */
    public function storeFolder(Request $request)
    {
        $this->authorizeAction('upload-media'); // Changed from setActionPermissions
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|integer|exists:media_folders,id',
        ]);

        try {
            DB::beginTransaction();

            $parentFolder = null;
            $calculatedSlug = Str::slug($validated['name']);

            if (!empty($validated['parent_id'])) {
                $parentFolder = MediaFolder::find($validated['parent_id']);
                if (!$parentFolder) {
                    DB::rollBack();
                    return back()->withErrors(['parent_id' => 'Parent folder not found.'])->withInput();
                }
                // Construct path: /parent/path/slug
                $path = '/' . trim(rtrim($parentFolder->path, '/') . '/' . $calculatedSlug, '/');
                $path = str_replace('//', '/', $path);
            } else {
                // Root folder, path is just /slug
                $path = '/' . $calculatedSlug;
            }

            // Check for duplicate folder name within the same parent folder
            $existingFolder = MediaFolder::where('name', $validated['name'])
                                        ->where('parent_id', $validated['parent_id'] ?? null)
                                        ->first();
            if ($existingFolder) {
                DB::rollBack();
                return back()->withErrors(['name' => 'A folder with this name already exists in this location.'])->withInput();
            }

            MediaFolder::create([
                'name' => $validated['name'],
                'parent_id' => $validated['parent_id'] ?? null,
                'user_id' => Auth::id(),
                'path' => $path,
            ]);

            DB::commit();

            return redirect()->route('admin.media.index')->with('success', 'Folder created successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error creating folder: ' . $e->getMessage());
            return back()->withErrors(['general' => 'Error creating folder: ' . $e->getMessage()])->withInput();
        }
    }

    public function updateFolder(Request $request, MediaFolder $media_folder)
    {
        $this->authorizeAction('edit-media'); // Changed from setActionPermissions
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('media_folders', 'id'), // Ensure parent_id exists in media_folders table
                Rule::notIn([$media_folder->id]), // Cannot be its own parent
                // A more complex rule would be needed to prevent setting parent to a descendant.
                // This is a known simplification for now.
            ],
        ]);

        $newName = $validated['name'];
        // Ensure $newParentId is null if 'parent_id' is not present or explicitly null in the request.
        // Forms might send empty string for null, so handle that.
        $newParentIdInput = $request->input('parent_id');
        $newParentId = ($newParentIdInput === '' || $newParentIdInput === null) ? null : (int)$newParentIdInput;


        // Check for duplicate folder name within the new parent folder (excluding itself)
        $existingFolderQuery = MediaFolder::where('name', $newName)
                                    ->where('id', '!=', $media_folder->id);
        if ($newParentId === null) {
            $existingFolderQuery->whereNull('parent_id');
        } else {
            $existingFolderQuery->where('parent_id', $newParentId);
        }
        $existingFolder = $existingFolderQuery->first();


        if ($existingFolder) {
            return back()->withErrors(['name' => 'A folder with this name already exists in this location.'])->withInput();
        }

        try {
            DB::beginTransaction();

            $updateData = ['name' => $newName];
            $pathChanged = false;

            // Check if name changed
            if ($media_folder->name !== $newName) {
                $pathChanged = true;
            }

            // Check if parent_id changed
            // Note: $media_folder->parent_id can be null, $newParentId can be null.
            if ($media_folder->parent_id !== $newParentId) {
                $updateData['parent_id'] = $newParentId;
                $pathChanged = true;
            }

            if ($pathChanged) {
                $newCalculatedSlug = Str::slug($newName);
                $finalNewPath = '';

                if ($newParentId) {
                    $newParent = MediaFolder::find($newParentId);
                    if ($newParent) {
                        $finalNewPath = '/' . trim(rtrim($newParent->path, '/') . '/' . $newCalculatedSlug, '/');
                        $finalNewPath = str_replace('//', '/', $finalNewPath);
                    } else {
                        // This should be caught by validation, but as a safeguard
                        DB::rollBack();
                        return back()->withErrors(['parent_id' => 'Selected parent folder not found during path construction.'])->withInput();
                    }
                } else {
                    // Root folder
                    $finalNewPath = '/' . $newCalculatedSlug;
                }
                $updateData['path'] = $finalNewPath;
            }

            $media_folder->update($updateData);

            // Note: Recursive update of child folder paths is not implemented here.
            // If $pathChanged was true and the path actually changed, child paths would need updating.

            DB::commit();
            return redirect()->route('admin.media.index')->with('success', 'Folder updated successfully.');

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Error updating folder {$media_folder->id}: " . $e->getMessage() . ' Stack: ' . $e->getTraceAsString());
            return back()->withErrors(['general' => 'Could not update folder. An unexpected error occurred.'])->withInput();
        }
    }

    /**
     * Remove the specified folder from storage.
     *
     * @param  \App\Models\MediaFolder  $media_folder
     * @return \Illuminate\Http\RedirectResponse
     */
    public function deleteFolder(MediaFolder $media_folder)
    {
        $this->authorizeAction('delete-media'); // Changed from setActionPermissions
        // Optional: Add authorization checks if needed
        // $this->authorize('delete', $media_folder); // Old policy check

        try {
            DB::beginTransaction();

            // Check if the folder contains any media items
            if ($media_folder->media()->exists()) {
                DB::rollBack();
                return back()->withErrors(['general' => 'Cannot delete folder. It contains media items. Please move or delete them first.'])->withInput();
            }

            // Check if the folder contains any child folders
            if ($media_folder->children()->exists()) {
                DB::rollBack();
                return back()->withErrors(['general' => 'Cannot delete folder. It contains sub-folders. Please delete them first.'])->withInput();
            }

            // If the folder is empty (no media, no children), proceed with deletion
            $media_folder->delete();

            DB::commit();
            return redirect()->route('admin.media.index')->with('success', 'Folder deleted successfully.');

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Error deleting folder {$media_folder->id}: " . $e->getMessage());
            // Return to a specific route or back with a general error
            // Using 'back()' might be problematic if the previous page was the modal itself.
            // Redirecting to index is safer.
            return redirect()->route('admin.media.index')->with('error', 'Could not delete folder. An unexpected error occurred.');
        }
    }
}
