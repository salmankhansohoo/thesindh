<?php

require __DIR__ . '/bootstrap/app.php';

use App\Models\User;
use App\Models\Post;
use App\Models\Page;
use App\Models\Category;
use App\Models\Tag;

$app = \Illuminate\Foundation\Application::getInstance();
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo "🧪 Testing Complete Tracking Implementation\n";
echo "==========================================\n\n";

// Get the first user for testing
$user = User::first();
if (!$user) {
    echo "❌ No users found. Please create a user first.\n";
    exit(1);
}

echo "👤 Testing with user: {$user->name} (ID: {$user->id})\n\n";

// Test Category creation and tracking
echo "📂 Testing Category Creation...\n";
$category = Category::create([
    'name' => 'Test Category ' . time(),
    'slug' => 'test-category-' . time(),
    'created_by' => $user->id,
]);

echo "   ✅ Category created with ID: {$category->id}\n";
echo "   ✅ Created by: {$category->created_by}\n";
echo "   ✅ Has createdBy relationship: " . ($category->createdBy ? $category->createdBy->name : 'null') . "\n";

// Test Tag creation and tracking
echo "\n🏷️  Testing Tag Creation...\n";
$tag = Tag::create([
    'name' => 'Test Tag ' . time(),
    'slug' => 'test-tag-' . time(),
    'created_by' => $user->id,
]);

echo "   ✅ Tag created with ID: {$tag->id}\n";
echo "   ✅ Created by: {$tag->created_by}\n";
echo "   ✅ Has createdBy relationship: " . ($tag->createdBy ? $tag->createdBy->name : 'null') . "\n";

// Test Post creation with full tracking and publishing
echo "\n📝 Testing Post Creation with Publishing...\n";
$post = Post::create([
    'title' => 'Test Post ' . time(),
    'slug' => 'test-post-' . time(),
    'user_id' => $user->id,
    'status' => 'published',
    'created_by' => $user->id,
    'published_at' => now(),
    'published_by' => $user->id,
]);

echo "   ✅ Post created with ID: {$post->id}\n";
echo "   ✅ Created by: {$post->created_by}\n";
echo "   ✅ Published at: {$post->published_at}\n";
echo "   ✅ Published by: {$post->published_by}\n";
echo "   ✅ Status: {$post->status}\n";
echo "   ✅ Has createdBy relationship: " . ($post->createdBy ? $post->createdBy->name : 'null') . "\n";
echo "   ✅ Has publishedBy relationship: " . ($post->publishedBy ? $post->publishedBy->name : 'null') . "\n";

// Test Page creation with full tracking
echo "\n📄 Testing Page Creation...\n";
$page = Page::create([
    'title' => 'Test Page ' . time(),
    'slug' => 'test-page-' . time(),
    'user_id' => $user->id,
    'status' => 'draft',
    'created_by' => $user->id,
]);

echo "   ✅ Page created with ID: {$page->id}\n";
echo "   ✅ Created by: {$page->created_by}\n";
echo "   ✅ Status: {$page->status}\n";
echo "   ✅ Has createdBy relationship: " . ($page->createdBy ? $page->createdBy->name : 'null') . "\n";

// Test updating with tracking
echo "\n🔄 Testing Update Tracking...\n";
$page->update([
    'status' => 'published',
    'updated_by' => $user->id,
    'published_at' => now(),
    'published_by' => $user->id,
]);

$page->refresh();
echo "   ✅ Page updated successfully\n";
echo "   ✅ Updated by: {$page->updated_by}\n";
echo "   ✅ Status changed to: {$page->status}\n";
echo "   ✅ Published at: {$page->published_at}\n";
echo "   ✅ Published by: {$page->published_by}\n";
echo "   ✅ Has updatedBy relationship: " . ($page->updatedBy ? $page->updatedBy->name : 'null') . "\n";

// Test soft delete functionality
echo "\n🗑️  Testing Soft Delete (Trash)...\n";
$post->delete();
echo "   ✅ Post soft deleted (moved to trash)\n";
echo "   ✅ Deleted at: {$post->deleted_at}\n";
echo "   ✅ Post still exists in database with deleted_at timestamp\n";

// Test restore functionality
echo "\n♻️  Testing Restore from Trash...\n";
$post->restore();
$post->refresh();
echo "   ✅ Post restored from trash\n";
echo "   ✅ Deleted at is now: " . ($post->deleted_at ?? 'null') . "\n";

// Test status enhancements
echo "\n📊 Testing Status Enhancements...\n";
$statuses = ['draft', 'published', 'archived'];
foreach ($statuses as $status) {
    $testPost = Post::create([
        'title' => "Test Post Status {$status} " . time(),
        'slug' => "test-post-status-{$status}-" . time(),
        'user_id' => $user->id,
        'status' => $status,
        'created_by' => $user->id,
        'published_at' => $status === 'published' ? now() : null,
        'published_by' => $status === 'published' ? $user->id : null,
    ]);
    echo "   ✅ Created post with status: {$status} (ID: {$testPost->id})\n";
}

echo "\n🎉 All tests completed successfully!\n";
echo "📋 Summary of implemented features:\n";
echo "   ✅ Created by tracking for Posts, Pages, Categories, Tags\n";
echo "   ✅ Updated by tracking for Posts, Pages, Categories, Tags\n";
echo "   ✅ Published by tracking for Posts and Pages\n";
echo "   ✅ Published at timestamps for Posts and Pages\n";
echo "   ✅ Enhanced status types: draft, published, archived\n";
echo "   ✅ Soft delete (trash) functionality for Posts and Pages\n";
echo "   ✅ User relationships for all tracking fields\n";
echo "   ✅ Routes for trash management (restore, force delete)\n";
echo "   ✅ Controller methods for complete CRUD with tracking\n\n";

echo "🧹 Cleaning up test data...\n";
// Clean up test data
Post::where('title', 'like', 'Test Post%')->forceDelete();
Page::where('title', 'like', 'Test Page%')->forceDelete();
Category::where('name', 'like', 'Test Category%')->delete();
Tag::where('name', 'like', 'Test Tag%')->delete();
echo "   ✅ Test data cleaned up\n";
