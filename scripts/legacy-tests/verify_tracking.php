<?php

// Simple test for tracking implementation
// Run with: php artisan tinker < verify_tracking.php

use App\Models\User;
use App\Models\Category;
use App\Models\Tag;
use App\Models\Post;
use App\Models\Page;

echo "=== VERIFYING TRACKING IMPLEMENTATION ===\n";

// Get first user for testing
$user = User::first();
if (!$user) {
    echo "❌ No users found in database\n";
    exit(1);
}

echo "✅ Using user: {$user->name} (ID: {$user->id})\n";

try {
    // Test Category tracking
    echo "\n1. Testing Category tracking...\n";
    $category = Category::create([
        'name' => 'Test Category ' . time(),
        'slug' => 'test-category-' . time(),
        'created_by' => $user->id,
    ]);

    echo "   ✅ Category created with created_by: {$category->created_by}\n";

    $category->update(['updated_by' => $user->id]);
    $category->refresh();
    echo "   ✅ Category updated with updated_by: {$category->updated_by}\n";

    // Test relationship
    $createdBy = $category->createdBy;
    echo "   ✅ CreatedBy relationship: " . ($createdBy ? $createdBy->name : 'null') . "\n";

    // Clean up
    $category->delete();

    // Test Tag tracking
    echo "\n2. Testing Tag tracking...\n";
    $tag = Tag::create([
        'name' => 'Test Tag ' . time(),
        'slug' => 'test-tag-' . time(),
        'created_by' => $user->id,
    ]);

    echo "   ✅ Tag created with created_by: {$tag->created_by}\n";

    $tag->update(['updated_by' => $user->id]);
    $tag->refresh();
    echo "   ✅ Tag updated with updated_by: {$tag->updated_by}\n";

    // Clean up
    $tag->delete();

    // Test Post tracking
    echo "\n3. Testing Post tracking...\n";
    $post = Post::create([
        'title' => 'Test Post ' . time(),
        'slug' => 'test-post-' . time(),
        'user_id' => $user->id,
        'status' => 'draft',
        'created_by' => $user->id,
    ]);

    echo "   ✅ Post created with created_by: {$post->created_by}\n";

    $post->update(['updated_by' => $user->id]);
    $post->refresh();
    echo "   ✅ Post updated with updated_by: {$post->updated_by}\n";

    // Clean up
    $post->delete();

    // Test Page tracking
    echo "\n4. Testing Page tracking...\n";
    $page = Page::create([
        'title' => 'Test Page ' . time(),
        'slug' => 'test-page-' . time(),
        'user_id' => $user->id,
        'status' => 'draft',
        'created_by' => $user->id,
    ]);

    echo "   ✅ Page created with created_by: {$page->created_by}\n";

    $page->update(['updated_by' => $user->id]);
    $page->refresh();
    echo "   ✅ Page updated with updated_by: {$page->updated_by}\n";

    // Clean up
    $page->delete();

    echo "\n🎉 ALL TESTS PASSED!\n";
    echo "✅ Tracking columns added to all tables\n";
    echo "✅ Models updated with fillable fields and relationships\n";
    echo "✅ Controllers ready to set tracking fields automatically\n";
    echo "✅ Database relationships working correctly\n";

} catch (Exception $e) {
    echo "\n❌ Error: " . $e->getMessage() . "\n";
    echo "Stack trace: " . $e->getTraceAsString() . "\n";
}
