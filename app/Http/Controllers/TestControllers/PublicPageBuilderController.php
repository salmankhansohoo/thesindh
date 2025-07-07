<?php

namespace App\Http\Controllers\TestControllers;

use App\Http\Controllers\Controller;
use App\Models\PageBuilderData;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicPageBuilderController extends Controller
{
    /**
     * Display the public page builder test interface.
     * No authentication required.
     */
    public function test($id)
    {
        // Try to find existing page builder data or create a default structure
        $pageBuilderData = PageBuilderData::where('content_id', $id)
            ->where('content_type', 'test-page')
            ->first();

        if (!$pageBuilderData) {
            // Create a default page builder entry for testing
            $pageBuilderData = [
                'id' => $id,
                'model_type' => 'Test\\Page',
                'model_id' => $id,
                'content_type' => 'test-page',
                'content_id' => $id,
                'title' => 'Test Page ' . $id,
                'slug' => 'test-page-' . $id,
                'content' => [
                    'title' => 'Test Page ' . $id,
                    'description' => 'This is a test page for the page builder',
                    'elements' => '[]' // Empty elements array as JSON string
                ],
                'settings' => [],
                'status' => 'draft',
                'created_by' => null,
                'updated_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        // Create a mock content type for testing
        $contentType = [
            'id' => 'test',
            'name' => 'Test Pages',
            'singular_name' => 'Test Page',
            'plural_name' => 'Test Pages',
            'api_id' => 'test-page',
            'slug' => 'test-page',
        ];

        // Create mock content data
        $content = [
            'id' => $id,
            'title' => 'Test Page ' . $id,
            'name' => 'Test Page ' . $id,
            'slug' => 'test-page-' . $id,
            'data' => [
                'title' => 'Test Page ' . $id,
                'description' => 'This is a test page for the page builder'
            ],
            'status' => 'draft',
            'page_builder_data' => $pageBuilderData,
        ];

        return Inertia::render('Customize/DynamicContent', [
            'contentType' => $contentType,
            'content' => $content,
            'isPublicTest' => true, // Flag to indicate this is a public test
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
