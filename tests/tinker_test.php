use App\Models\User;
use App\Models\Post;
use App\Models\Page;
use App\Models\Category;
use App\Models\Tag;

$user = User::first();
if (!$user) {
    echo "No users found. Please create a user first.\n";
    exit;
}

echo "Testing with user: {$user->name} (ID: {$user->id})\n";

// Test Category creation and tracking
$category = Category::create([
    'name' => 'Test Category ' . time(),
    'slug' => 'test-category-' . time(),
    'created_by' => $user->id,
]);

echo "Category created with ID: {$category->id}, Created by: {$category->created_by}\n";
echo "CreatedBy relationship: " . ($category->createdBy ? $category->createdBy->name : 'null') . "\n";

// Test Post creation with publishing
$post = Post::create([
    'title' => 'Test Post ' . time(),
    'slug' => 'test-post-' . time(),
    'user_id' => $user->id,
    'status' => 'published',
    'created_by' => $user->id,
    'published_at' => now(),
    'published_by' => $user->id,
]);

echo "Post created with ID: {$post->id}\n";
echo "Created by: {$post->created_by}\n";
echo "Published by: {$post->published_by}\n";
echo "Status: {$post->status}\n";

// Test soft delete
$post->delete();
echo "Post soft deleted. Deleted at: {$post->deleted_at}\n";

// Test restore
$post->restore();
$post->refresh();
echo "Post restored. Deleted at: " . ($post->deleted_at ?? 'null') . "\n";

echo "All tests completed successfully!\n";
