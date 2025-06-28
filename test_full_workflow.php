<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\ContentType;
use App\Models\ContentTypeField;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

// Test data exactly like what the form would send
$testData = [
    'name' => 'Test Blog Posts Full',
    'api_id' => 'test_blog_posts_full',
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

echo "Testing FULL ContentType creation workflow (simulating controller)...\n";

try {
    // Clean up any existing data
    $existing = ContentType::where('api_id', $testData['api_id'])->first();
    if ($existing) {
        $existing->delete();
    }

    // Simulate the exact controller workflow
    DB::beginTransaction();

    // Prepare fields data for JSON column (exactly like controller)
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

    echo "✓ Fields data prepared for JSON column\n";

    // Create the content type (exactly like controller)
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

    echo "✓ ContentType created with ID {$contentType->id}\n";

    // Create the fields in separate table for relationships (exactly like controller)
    if (isset($testData['fields']) && is_array($testData['fields'])) {
        foreach ($testData['fields'] as $index => $fieldData) {
            ContentTypeField::create([
                'content_type_id' => $contentType->id,
                'name' => $fieldData['name'],
                'api_id' => $fieldData['api_id'],
                'type' => $fieldData['type'],
                'options' => $fieldData['options'] ?? [],
                'validations' => $fieldData['validations'] ?? [],
                'order' => $index,
                'is_required' => $fieldData['is_required'] ?? false,
                'is_unique' => $fieldData['is_unique'] ?? false,
                'is_translatable' => $fieldData['is_translatable'] ?? false,
            ]);
        }
    }

    echo "✓ ContentTypeField records created\n";

    // Create the dynamic table (exactly like controller)
    $contentType->createDynamicTable();
    echo "✓ Dynamic table created\n";

    DB::commit();
    echo "✓ Transaction committed successfully\n";

    // Verify everything worked
    if (Schema::hasTable($contentType->table_name)) {
        echo "✓ Dynamic table '{$contentType->table_name}' exists\n";

        $columns = Schema::getColumnListing($contentType->table_name);
        echo "✓ Table columns: " . implode(', ', $columns) . "\n";
    }

    // Verify fields in JSON column
    $contentType->refresh();
    echo "✓ JSON fields: " . json_encode($contentType->fields) . "\n";

    // Verify relationship fields
    $relationshipFields = $contentType->contentTypeFields()->get();
    echo "✓ Relationship fields count: " . $relationshipFields->count() . "\n";

    // Clean up
    $contentType->delete();
    echo "✓ Cleaned up test data\n";

    echo "\n🎉 FULL WORKFLOW TEST PASSED!\n";

} catch (Exception $e) {
    DB::rollBack();
    echo "✗ Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}

echo "\nTesting complete!\n";
