<?php

namespace App\Http\Controllers\TestControllers;

use App\Http\Controllers\Controller;
use App\Models\PageBuilderData;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PublicPageBuilderController extends Controller
{
    /**
     * Display the public page builder test interface with real data.
     * No authentication required.
     */
    public function test($contentTypeApiId, $id)
    {
        // Fetch the content type by API ID
        $contentType = \App\Models\ContentType::where('api_id', $contentTypeApiId)->firstOrFail();

        // Dynamically fetch the content row from the correct table
        $content = \DB::table($contentType->table_name)
            ->where('id', $id)
            ->first();

        if (!$content) {
            abort(404, 'Content not found');
        }

        $contentArr = (array) $content;

        // Fetch or create the page builder data
        $pageBuilderData = \App\Models\PageBuilderData::where('content_type', $contentType->api_id)
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            $pageBuilderData = \App\Models\PageBuilderData::create([
                'model_type' => 'App\\Models\\ContentManager',
                'model_id' => $id,
                'content_type' => $contentType->api_id,
                'content_id' => $id,
                'title' => $contentArr['title'] ?? 'Untitled',
                'slug' => $contentArr['slug'] ?? 'untitled',
                'content' => [
                    'title' => $contentArr['title'] ?? 'Untitled',
                    'description' => $contentArr['description'] ?? '',
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => null,
                'updated_by' => null,
            ]);
        }

        // Prepare the content array for Inertia
        $contentForInertia = [
            'id' => $contentArr['id'],
            'title' => $contentArr['title'] ?? 'Untitled',
            'name' => $contentArr['title'] ?? 'Untitled',
            'slug' => $contentArr['slug'] ?? 'untitled',
            'data' => $contentArr,
            'status' => $contentArr['status'] ?? null,
            'page_builder_data' => $pageBuilderData,
        ];

        return Inertia::render('Customize/DynamicContent', [
            'contentType' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'singular_name' => $contentType->singular_name,
                'plural_name' => $contentType->plural_name,
                'api_id' => $contentType->api_id,
                'slug' => $contentType->api_id,
                'kind' => $contentType->kind,
            ],
            'content' => $contentForInertia,
            'isPublicTest' => true,
        ]);
    }

    /**
     * Save page builder data for public test.
     * No authentication required.
     */
    public function save(Request $request, $id)
    {
        $request->validate([
            'elements' => 'required|string',
        ]);

        // Find or create page builder data for test
        $pageBuilderData = PageBuilderData::where('content_type', 'test-page')
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            $pageBuilderData = PageBuilderData::create([
                'model_type' => 'Test\\Page',
                'model_id' => $id,
                'content_type' => 'test-page',
                'content_id' => $id,
                'title' => 'Test Page ' . $id,
                'slug' => 'test-page-' . $id,
                'content' => [
                    'title' => 'Test Page ' . $id,
                    'description' => 'This is a test page for the page builder',
                    'elements' => $request->elements,
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => null,
                'updated_by' => null,
            ]);
        } else {
            // Update existing page builder data
            $content = $pageBuilderData->content ?? [];
            $content['elements'] = $request->elements;

            $pageBuilderData->update([
                'content' => $content,
                'updated_by' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Test page builder data saved successfully',
            'data' => $pageBuilderData
        ]);
    }

    /**
     * Preview the public test page.
     * No authentication required.
     */
    public function preview($id)
    {
        // Find the page builder data
        $pageBuilderData = PageBuilderData::where('content_type', 'test-page')
            ->where('content_id', $id)
            ->first();

        if (!$pageBuilderData) {
            // Return a default empty page
            $pageBuilderData = [
                'id' => $id,
                'title' => 'Test Page ' . $id,
                'content' => [
                    'title' => 'Test Page ' . $id,
                    'description' => 'This test page has no content yet.',
                    'elements' => '[]'
                ],
            ];
        }

        return Inertia::render('TestPreview/PageBuilder', [
            'page' => $pageBuilderData,
            'isPublicTest' => true,
        ]);
    }
}
