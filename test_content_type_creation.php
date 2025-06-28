<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Test data
$testData = [
    'name' => 'Test Content Type',
    'api_id' => 'test_content_type',
    'singular_name' => 'Test Content',
    'plural_name' => 'Test Contents',
    'kind' => 'collection',
    'description' => 'A test content type',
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
        ]
    ],
];

echo "Testing ContentType creation with fields...\n";

try {
    // Test 1: Direct model creation
    echo "\n1. Testing direct model creation:\n";
    $contentType = new \App\Models\ContentType();
    $contentType->fill($testData);
    $contentType->save();
    echo "✓ Success: ContentType created with ID {$contentType->id}\n";
    echo "✓ Fields: " . json_encode($contentType->fields) . "\n";

    // Clean up
    $contentType->delete();
    echo "✓ Cleaned up test data\n";

} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}

try {
    // Test 2: Using ContentTypeController logic
    echo "\n2. Testing ContentTypeController store logic simulation:\n";

    // Validate the data (similar to controller)
    $validator = \Illuminate\Support\Facades\Validator::make($testData, [
        'name' => 'required|string|max:255',
        'api_id' => 'required|string|max:255|unique:content_types,api_id',
        'singular_name' => 'required|string|max:255',
        'plural_name' => 'required|string|max:255',
        'kind' => 'required|string|in:collection,single',
        'description' => 'nullable|string',
        'is_translatable' => 'boolean',
        'fields' => 'required|array|min:1',
        'fields.*.name' => 'required|string|max:255',
        'fields.*.api_id' => 'required|string|max:255',
        'fields.*.type' => 'required|string|max:255',
        'fields.*.is_required' => 'boolean',
        'fields.*.is_unique' => 'boolean',
        'fields.*.is_translatable' => 'boolean',
        'fields.*.options' => 'array',
        'fields.*.validations' => 'array',
    ]);

    if ($validator->fails()) {
        echo "✗ Validation failed: " . json_encode($validator->errors()) . "\n";
        return;
    }

    $validatedData = $validator->validated();

    // Ensure fields is set (controller logic)
    $validatedData['fields'] = $validatedData['fields'] ?? [];

    echo "✓ Data validated successfully\n";
    echo "✓ Fields to be saved: " . json_encode($validatedData['fields']) . "\n";

    // Create the content type
    $contentType = \App\Models\ContentType::create($validatedData);
    echo "✓ Success: ContentType created with ID {$contentType->id}\n";
    echo "✓ Saved fields: " . json_encode($contentType->fields) . "\n";

    // Clean up
    $contentType->delete();
    echo "✓ Cleaned up test data\n";

} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}

echo "\nTesting complete!\n";
