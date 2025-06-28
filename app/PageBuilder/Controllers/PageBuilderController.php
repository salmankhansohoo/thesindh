<?php

namespace App\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\PageBuilder\Models\PageBuilderData;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PageBuilderController extends Controller
{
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

    // Customize methods for each type
    public function customizePage($id)
    {
        $page = \App\Models\Page::findOrFail($id);
        $builderData = PageBuilderData::forPage($id);
        
        if (!$builderData) {
            // Create a new page builder entry for this page
            $builderData = PageBuilderData::create([
                'model_type' => 'App\\Models\\Page',
                'model_id' => $id,
                'content_type' => 'page',
                'content_id' => $id,
                'title' => $page->title,
                'slug' => $page->slug,
                'content' => [
                    'title' => $page->title,
                    'content' => $page->content ?? '',
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => auth()->id(),
                'updated_by' => auth()->id(),
            ]);
        }
        
        return Inertia::render('Customize/Page', [
            'page' => $page,
            'builderData' => $builderData,
        ]);
    }

    public function customizePost($id)
    {
        $post = \App\Models\Post::findOrFail($id);
        $builderData = PageBuilderData::forPost($id);
        
        if (!$builderData) {
            // Create a new page builder entry for this post
            $builderData = PageBuilderData::create([
                'model_type' => 'App\\Models\\Post',
                'model_id' => $id,
                'content_type' => 'post',
                'content_id' => $id,
                'title' => $post->title,
                'slug' => $post->slug,
                'content' => [
                    'title' => $post->title,
                    'content' => $post->content ?? '',
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => auth()->id(),
                'updated_by' => auth()->id(),
            ]);
        }
        
        return Inertia::render('Customize/Post', [
            'post' => $post,
            'builderData' => $builderData,
        ]);
    }

    public function customizeDynamicContent($contentType, $id)
    {
        // Find the content type first
        $contentTypeModel = \App\Models\ContentType::where('api_id', $contentType)->firstOrFail();
        
        // Find the page builder entry or create a new one if it doesn't exist
        $pageBuilderData = PageBuilderData::where('content_type', $contentType)
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            // Create a new page builder entry for this content
            $pageBuilderData = PageBuilderData::create([
                'model_type' => 'App\\Models\\DynamicContent',
                'model_id' => $id,
                'content_type' => $contentType,
                'content_id' => $id,
                'title' => 'New ' . $contentTypeModel->singular_name,
                'slug' => 'new-' . $contentTypeModel->singular_name . '-' . $id,
                'content' => [
                    'title' => 'New ' . $contentTypeModel->singular_name,
                    'description' => 'This is a new entry'
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => auth()->id(),
                'updated_by' => auth()->id(),
            ]);
        }

        return Inertia::render('Customize/cms-content-pages', [
            'entry' => $pageBuilderData,
            'contentType' => $contentTypeModel,
            'builderData' => $pageBuilderData,
        ]);
    }

    public function createDynamicContent($contentType)
    {
        // Find the content type first
        $contentTypeModel = \App\Models\ContentType::where('api_id', $contentType)->firstOrFail();
        
        // Create a new page builder entry
        $pageBuilderData = PageBuilderData::create([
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
            'entry' => $pageBuilderData,
            'contentType' => $contentTypeModel,
            'builderData' => $pageBuilderData,
        ]);
    }
} 