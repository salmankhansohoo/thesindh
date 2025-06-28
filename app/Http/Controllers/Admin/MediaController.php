<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\MediaFolder;
use App\Models\MediaSetting;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;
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
            'media' => $media ?? ['data' => [], 'current_page' => 1, 'last_page' => 1, 'per_page' => 20, 'total' => 0],
            'folders' => $folders ?? [],
            'currentFolder' => $currentFolder,
            'folderBreadcrumbs' => $breadcrumbs ?? [],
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
    public function store(Request $request): JsonResponse|RedirectResponse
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
        $settings = array_merge(
            MediaSetting::getUploadSettings(),
            MediaSetting::getOptimizationSettings()
        );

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
                $manager = new ImageManager(new Driver());
                $image = $manager->read($file->getRealPath());
                $width = $image->width();
                $height = $image->height();

                // Apply settings
                if ($settings['auto_orientation']) {
                    // Note: Auto-orientation requires EXIF data
                    // Intervention Image 3.x handles this automatically when reading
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

            // If this is an Inertia request, redirect instead of returning JSON
            if ($request->hasHeader('X-Inertia')) {
                return redirect()->route('admin.media.index')->with('success', 'File uploaded!');
            }

            // Otherwise, return JSON (for API, etc)
            return response()->json([
                'success' => true,
                'media' => $media->load('folder'),
            ]);

        } catch (\Exception $e) {
            if ($request->hasHeader('X-Inertia')) {
                return redirect()->route('admin.media.index')->with('error', 'Failed to upload file: ' . $e->getMessage());
            }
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
    public function update(Request $request, $media): JsonResponse
    {
        $media = Media::findOrFail($media);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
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

        $media->update($validator->validated());

        return response()->json([
            'success' => true,
            'media' => $media->load('folder'),
        ]);
    }

    /**
     * Remove the specified media file.
     */
    public function destroy($media): JsonResponse
    {
        // Ensure $media is a model instance
        if (!$media instanceof \App\Models\Media) {
            $media = \App\Models\Media::findOrFail($media);
        }
        try {
            // Delete physical file
            if ($media->path && \Storage::disk($media->storage_disk)->exists($media->path)) {
                \Storage::disk($media->storage_disk)->delete($media->path);
            }

            // Delete thumbnails
            if ($media->generated_conversions) {
                foreach ($media->generated_conversions as $conversion => $path) {
                    if (\Storage::disk($media->storage_disk)->exists($path)) {
                        \Storage::disk($media->storage_disk)->delete($path);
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
            'user_id' => auth()->id(),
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
        $manager = new ImageManager(new Driver());

        foreach ($sizes as $size => $dimensions) {
            $thumbnailName = "{$filename}_{$size}.{$extension}";
            $thumbnailPath = "{$basePath}/thumbnails/{$thumbnailName}";

            $thumbnail = clone $image;
            $thumbnail->resize($dimensions['width'], $dimensions['height']);

            // Ensure thumbnails directory exists
            Storage::disk('public')->makeDirectory(dirname($thumbnailPath));

            $thumbnail->save(storage_path('app/public/' . $thumbnailPath));
            $thumbnails[$size] = $thumbnailPath;
        }

        return $thumbnails;
    }

    /**
     * API: Get media files for picker components
     */
    public function apiIndex(Request $request): JsonResponse
    {
        $folderId = $request->get('folder');
        $search = $request->get('search');
        $type = $request->get('type');
        $perPage = min($request->get('per_page', 20), 100);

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

        $media = $query->orderBy('created_at', 'desc')->paginate($perPage);

        return response()->json([
            'data' => $media->map(function ($item) {
                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'original_name' => $item->original_name,
                    'url' => Storage::disk('public')->url($item->path),
                    'mime_type' => $item->mime_type,
                    'size' => $item->size,
                    'alt' => $item->alt,
                    'folder' => $item->folder ? [
                        'id' => $item->folder->id,
                        'name' => $item->folder->name,
                    ] : null,
                    'thumbnails' => $item->thumbnails,
                    'created_at' => $item->created_at,
                ];
            }),
            'meta' => [
                'current_page' => $media->currentPage(),
                'last_page' => $media->lastPage(),
                'per_page' => $media->perPage(),
                'total' => $media->total(),
            ]
        ]);
    }

    /**
     * API: Get media folders for picker components
     */
    public function apiFolders(): JsonResponse
    {
        $folders = MediaFolder::orderBy('name')->get();

        return response()->json([
            'data' => $folders->map(function ($folder) {
                return [
                    'id' => $folder->id,
                    'name' => $folder->name,
                    'slug' => $folder->slug,
                    'parent_id' => $folder->parent_id,
                    'media_count' => $folder->media()->count(),
                ];
            })
        ]);
    }

    /**
     * API: Upload media via API for picker components
     */
    public function apiUpload(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'file' => 'required|file|max:' . (MediaSetting::getValue('max_file_size') * 1024),
            'folder_id' => 'nullable|exists:media_folders,id',
            'alt' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $file = $request->file('file');
            $allowedMimes = explode(',', MediaSetting::getValue('allowed_file_types', ''));

            if (!empty($allowedMimes) && !in_array($file->getMimeType(), $allowedMimes)) {
                return response()->json([
                    'success' => false,
                    'message' => 'File type not allowed.'
                ], 422);
            }

            // Generate unique filename
            $originalName = $file->getClientOriginalName();
            $extension = $file->getClientOriginalExtension();
            $name = Str::slug(pathinfo($originalName, PATHINFO_FILENAME));
            $filename = $name . '_' . time() . '.' . $extension;

            // Determine folder path
            $folder = null;
            $folderPath = '';
            if ($request->folder_id) {
                $folder = MediaFolder::find($request->folder_id);
                $folderPath = 'media/' . $folder->slug . '/';
            } else {
                $folderPath = 'media/';
            }

            // Store file
            $path = $file->storeAs($folderPath, $filename, 'public');

            // Create media record
            $media = Media::create([
                'name' => $name,
                'original_name' => $originalName,
                'path' => $path,
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
                'folder_id' => $request->folder_id,
                'alt' => $request->alt,
                'thumbnails' => [], // Will be generated if needed
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'id' => $media->id,
                    'name' => $media->name,
                    'original_name' => $media->original_name,
                    'url' => Storage::disk('public')->url($media->path),
                    'mime_type' => $media->mime_type,
                    'size' => $media->size,
                    'alt' => $media->alt,
                    'folder' => $folder ? [
                        'id' => $folder->id,
                        'name' => $folder->name,
                    ] : null,
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Upload failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * API: Get single media item
     */
    public function apiShow(Media $media): JsonResponse
    {
        return response()->json([
            'data' => [
                'id' => $media->id,
                'name' => $media->name,
                'original_name' => $media->original_name,
                'url' => Storage::disk('public')->url($media->path),
                'mime_type' => $media->mime_type,
                'size' => $media->size,
                'alt' => $media->alt,
                'folder' => $media->folder ? [
                    'id' => $media->folder->id,
                    'name' => $media->folder->name,
                ] : null,
                'thumbnails' => $media->thumbnails,
                'created_at' => $media->created_at,
                'updated_at' => $media->updated_at,
            ]
        ]);
    }
}
