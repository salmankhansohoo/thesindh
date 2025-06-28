<?php

use Illuminate\Support\Facades\Route;
use App\Models\ContentType;
use App\Models\ContentTypeField;

// Temporary test route for content type creation
Route::get('/test-content-type-creation', function () {
    try {
        // Test data matching what the form would send
        $testData = [
            'name' => 'Test Blog Posts',
            'api_id' => 'test_blog_posts',
            'singular_name' => 'Test Blog Post',
            'plural_name' => 'Test Blog Posts',
            'kind' => 'collection',
            'description' => 'Test blog posts content type',
            'is_translatable' => false,
            'fields' => [
                [
                    'name' => 'Title',
                    'api_id' => 'title',
                    'type' => 'text',
                    'is_required' => true,
                    'is_unique' => false,
                    'is_translatable' => false,
                    'options' => [],
                    'validations' => [],
                ],
                [
                    'name' => 'Content',
                    'api_id' => 'content',
                    'type' => 'textarea',
                    'is_required' => true,
                    'is_unique' => false,
                    'is_translatable' => false,
                    'options' => [],
                    'validations' => [],
                ]
            ],
        ];

        // Prepare fields data for JSON column (same as controller logic)
        $fieldsData = [];
        if (isset($testData['fields']) && is_array($testData['fields'])) {
            foreach ($testData['fields'] as $index => $fieldData) {
                $fieldsData[] = [
                    'name' => $fieldData['name'],
                    'api_id' => $fieldData['api_id'],
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? [],
                    'validations' => $fieldData['validations'] ?? [],
                    'order' => $index,
                    'is_required' => $fieldData['is_required'] ?? false,
                    'is_unique' => $fieldData['is_unique'] ?? false,
                    'is_translatable' => $fieldData['is_translatable'] ?? false,
                ];
            }
        }

        // Create the content type (same as controller logic)
        $contentType = ContentType::create([
            'name' => $testData['name'],
            'api_id' => $testData['api_id'],
            'singular_name' => $testData['singular_name'],
            'plural_name' => $testData['plural_name'],
            'kind' => $testData['kind'],
            'description' => $testData['description'] ?? '',
            'fields' => $fieldsData, // Set the fields JSON column
            'table_name' => 'content_' . $testData['api_id'],
            'is_translatable' => $testData['is_translatable'] ?? false,
            'is_published' => true,
            'created_by' => 1, // Fake user ID
            'updated_by' => 1,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Content type created successfully!',
            'content_type' => [
                'id' => $contentType->id,
                'name' => $contentType->name,
                'api_id' => $contentType->api_id,
                'fields' => $contentType->fields,
                'created_at' => $contentType->created_at,
            ]
        ]);

    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ], 500);
    }
});
