<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\ContentType;
use Illuminate\Support\Facades\Schema;

// Test data
$testData = [
    'name' => 'Test Dynamic Table',
    'api_id' => 'test_dynamic_table',
    'singular_name' => 'Test Item',
    'plural_name' => 'Test Items',
    'kind' => 'collection',
    'description' => 'Test dynamic table creation',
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
            'is_required' => false,
            'is_unique' => false,
            'is_translatable' => false,
            'options' => [],
            'validations' => [],
        ]
    ],
];

echo "Testing ContentType creation with dynamic table...\n";

try {
    // Clean up any existing table/content type
    $existing = ContentType::where('api_id', $testData['api_id'])->first();
    if ($existing) {
        $existing->delete();
    }

    // Drop table if exists
    if (Schema::hasTable('content_' . $testData['api_id'])) {
        Schema::drop('content_' . $testData['api_id']);
        echo "✓ Cleaned up existing table\n";
    }

    // Create content type
    $contentType = ContentType::create($testData);
    echo "✓ ContentType created with ID {$contentType->id}\n";

    // Test dynamic table creation
    echo "\nTesting dynamic table creation...\n";
    $contentType->createDynamicTable();

    if (Schema::hasTable($contentType->table_name)) {
        echo "✓ Dynamic table '{$contentType->table_name}' created successfully\n";

        // Check if columns exist
        $columns = Schema::getColumnListing($contentType->table_name);
        echo "✓ Table columns: " . implode(', ', $columns) . "\n";

        // Check specific field columns
        foreach ($testData['fields'] as $field) {
            if (in_array($field['api_id'], $columns)) {
                echo "✓ Field column '{$field['api_id']}' exists\n";
            } else {
                echo "✗ Field column '{$field['api_id']}' missing\n";
            }
        }
    } else {
        echo "✗ Dynamic table creation failed\n";
    }

    // Clean up
    $contentType->delete(); // This should also drop the table
    echo "✓ Cleaned up test data\n";

} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}

echo "\nTesting complete!\n";
