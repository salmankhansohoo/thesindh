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
