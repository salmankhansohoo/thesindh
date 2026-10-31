<?php

namespace App\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\PageBuilder\Models\PageBuilderData;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PageBuilderController extends Controller
{
    /**
     * Page-builder layouts are edited by people who can publish (editors and above).
     */
    public function __construct()
    {
        $this->middleware('permission:publish-posts')->except(['index', 'show']);
    }

    public function index()
    {
        return PageBuilderData::all();
    }

    public function show($id)
    {
        return PageBuilderData::findOrFail($id);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'content_type' => 'required|string',
            'content_id' => 'required|integer',
            'title' => 'nullable|string',
            'slug' => 'nullable|string',
            'content' => 'nullable|array',
            'settings' => 'nullable|array',
            'status' => 'nullable|string|in:draft,published',
        ]);

        $data['created_by'] = auth()->id();
        return PageBuilderData::create($data);
    }

    public function update(Request $request, $id)
    {
        $builderData = PageBuilderData::findOrFail($id);
        $data = $request->validate([
            'title' => 'nullable|string',
            'slug' => 'nullable|string',
            'content' => 'nullable|array',
            'settings' => 'nullable|array',
            'status' => 'nullable|string|in:draft,published',
        ]);

        $data['updated_by'] = auth()->id();
        $builderData->update($data);
        return $builderData;
    }

    public function destroy($id)
    {
        $builderData = PageBuilderData::findOrFail($id);
        $builderData->delete();
        return response()->json(['success' => true]);
    }

    // Customize methods for dynamic content only
    public function customizeContentManager($contentType, $id)
    {
        // Try to find the actual dynamic content entry, but don't fail if it doesn't exist
        $dynamicContent = \App\Models\ContentManager::where('content_type_id', $contentType->id)
            ->where('id', $id)
            ->first();

        // Find the page builder entry or create a new one if it doesn't exist
        $pageBuilderData = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            // Create a new page builder entry for this content
            $pageBuilderData = PageBuilderData::create([
                'model_type' => 'App\\Models\\ContentManager',
                'model_id' => $id,
                'content_type' => $contentType->api_id,
                'content_id' => $id,
                'title' => $dynamicContent ? ($dynamicContent->data['title'] ?? 'New ' . $contentType->singular_name) : 'New ' . $contentType->singular_name,
                'slug' => $dynamicContent ? ($dynamicContent->data['slug'] ?? 'new-' . $contentType->singular_name . '-' . $id) : 'new-' . $contentType->singular_name . '-' . $id,
                'content' => [
                    'title' => $dynamicContent ? ($dynamicContent->data['title'] ?? 'New ' . $contentType->singular_name) : 'New ' . $contentType->singular_name,
                    'description' => $dynamicContent ? ($dynamicContent->data['description'] ?? 'This is a new entry') : 'This is a new entry'
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => auth()->id(),
                'updated_by' => auth()->id(),
            ]);
        }

        return Inertia::render('Customize/DynamicContent', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'api_id' => $contentType->api_id,
                'slug' => $contentType->api_id, // Use api_id as slug
                'kind' => $contentType->kind, // Add the kind field for routing
            ],
            'content' => $dynamicContent ? [
                'id' => $dynamicContent->id,
                'title' => $dynamicContent->data['title'] ?? 'Untitled',
                'name' => $dynamicContent->data['title'] ?? 'Untitled',
                'slug' => $dynamicContent->data['slug'] ?? 'untitled',
                'data' => $dynamicContent->data,
                'status' => $dynamicContent->status,
                'page_builder_data' => $pageBuilderData,
            ] : [
                'id' => $id,
                'title' => 'New ' . $contentType->singular_name,
                'name' => 'New ' . $contentType->singular_name,
                'slug' => 'new-' . $contentType->singular_name . '-' . $id,
                'data' => [],
                'status' => 'draft',
                'page_builder_data' => $pageBuilderData,
            ],
        ]);
    }

    public function createContentManager($contentType)
    {
        // Find the content type first
        $contentTypeModel = \App\Models\ContentType::where('api_id', $contentType)->firstOrFail();

        // Create a new page builder entry
        $pageBuilderData = PageBuilderData::create([
            'model_type' => 'App\\Models\\ContentManager',
            'model_id' => time() + rand(1000, 9999),
            'content_type' => $contentType,
            'content_id' => time() + rand(1000, 9999),
            'title' => 'New ' . $contentTypeModel->singular_name,
            'slug' => 'new-' . $contentTypeModel->singular_name . '-' . time(),
            'content' => [
                'title' => 'New ' . $contentTypeModel->singular_name,
                'description' => 'This is a new entry'
            ],
            'settings' => [],
            'status' => 'draft',
            'created_by' => auth()->id(),
            'updated_by' => auth()->id(),
        ]);

        return Inertia::render('Customize/DynamicContent', [
            'contentType' => [
                'id' => $contentTypeModel->id,
                'name' => $contentTypeModel->name,
                'singular_name' => $contentTypeModel->singular_name,
                'plural_name' => $contentTypeModel->plural_name,
                'api_id' => $contentTypeModel->api_id,
                'slug' => $contentTypeModel->api_id, // Use api_id as slug
                'kind' => $contentTypeModel->kind, // Add the kind field for routing
            ],
            'content' => [
                'id' => $pageBuilderData->content_id,
                'title' => $pageBuilderData->title,
                'name' => $pageBuilderData->title,
                'slug' => $pageBuilderData->slug,
                'data' => [],
                'status' => $pageBuilderData->status,
                'page_builder_data' => $pageBuilderData,
            ],
        ]);
    }

    public function saveContentManager(Request $request, $contentType, $id)
    {
        $request->validate([
            'elements' => 'required|string',
            'content_type' => 'required|string',
            'content_id' => 'required|integer',
        ]);

        // Find or create page builder data
        $pageBuilderData = PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            // Try to find dynamic content, but don't fail if it doesn't exist
            $dynamicContent = \App\Models\ContentManager::where('content_type_id', $contentType->id)
                ->where('id', $id)
                ->first();

            $pageBuilderData = PageBuilderData::create([
                'model_type' => 'App\\Models\\ContentManager',
                'model_id' => $id,
                'content_type' => $contentType->api_id,
                'content_id' => $id,
                'title' => $dynamicContent ? ($dynamicContent->data['title'] ?? 'New ' . $contentType->singular_name) : 'New ' . $contentType->singular_name,
                'slug' => $dynamicContent ? ($dynamicContent->data['slug'] ?? 'new-' . $contentType->singular_name . '-' . $id) : 'new-' . $contentType->singular_name . '-' . $id,
                'content' => [
                    'title' => $dynamicContent ? ($dynamicContent->data['title'] ?? 'New ' . $contentType->singular_name) : 'New ' . $contentType->singular_name,
                    'description' => $dynamicContent ? ($dynamicContent->data['description'] ?? 'This is a new entry') : 'This is a new entry'
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => auth()->id(),
                'updated_by' => auth()->id(),
            ]);
        }

        // Update the page builder data
        $pageBuilderData->update([
            'content' => [
                'elements' => $request->elements,
                'content_type' => $request->content_type,
                'content_id' => $request->content_id,
            ],
            'updated_by' => auth()->id(),
        ]);

        return response()->json(['success' => true, 'message' => 'Page builder data saved successfully']);
    }
}
