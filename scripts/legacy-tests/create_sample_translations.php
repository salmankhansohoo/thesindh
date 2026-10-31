<?php

require_once __DIR__ . '/vendor/autoload.php';

// Load Laravel application
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Language;
use App\Models\Post;
use App\Models\Page;
use App\Models\Category;

echo "=== CREATING SAMPLE TRANSLATIONS ===\n\n";

// Get languages
$english = Language::where('code', 'en')->first();
$sindhi = Language::where('code', 'sd')->first();
$urdu = Language::where('code', 'ur')->first();
$arabic = Language::where('code', 'ar')->first();

// Test 1: Create a sample post with translations (or use existing)
echo "1. Creating Sample Post with Translations:\n";
$post = Post::where('slug', 'welcome-to-jeay-sindh')->first();

if (!$post) {
    $post = Post::create([
        'title' => 'Welcome to Next Gen CMS',
        'content' => 'This is a sample post about the beautiful culture and heritage of Sindh.',
        'slug' => 'welcome-to-jeay-sindh-' . time(),
        'excerpt' => 'Learn about Sindhi culture and heritage',
        'status' => 'published',
        'published_at' => now(),
        'user_id' => 1,
    ]);
    echo "   - Created new post: {$post->title}\n";
} else {
    echo "   - Using existing post: {$post->title}\n";
}

// Add Sindhi translation
$post->setTranslations([
    'title' => ['sd' => 'جيئي سنڌ ۾ ڀليڪار'],
    'content' => ['sd' => 'هي سنڌ جي خوبصورت ثقافت ۽ ورثي بابت هڪ نمونو پوسٽ آهي.'],
    'excerpt' => ['sd' => 'سنڌي ثقافت ۽ ورثي بابت ڄاڻو']
]);

echo "   - Added Sindhi translation\n";

// Add Urdu translation
$post->setTranslations([
    'title' => ['ur' => 'جیے سندھ میں خوش آمدید'],
    'content' => ['ur' => 'یہ سندھ کی خوبصورت ثقافت اور ورثے کے بارے میں ایک نمونہ پوسٹ ہے۔'],
    'excerpt' => ['ur' => 'سندھی ثقافت اور ورثے کے بارے میں جانیں']
]);

echo "   - Added Urdu translation\n";

// Add Arabic translation
$post->setTranslations([
    'title' => ['ar' => 'مرحباً بكم في جي سندھ'],
    'content' => ['ar' => 'هذه مشاركة نموذجية حول الثقافة والتراث الجميل لسندھ.'],
    'excerpt' => ['ar' => 'تعرف على الثقافة والتراث السندھي']
]);

echo "   - Added Arabic translation\n\n";

// Test 2: Create a sample page with translations
echo "2. Creating Sample Page with Translations:\n";
$page = Page::create([
    'title' => 'About Sindhi Language',
    'content' => 'Sindhi is an Indo-Aryan language spoken by the Sindhi people.',
    'slug' => 'about-sindhi-language',
    'status' => 'published',
    'user_id' => 1,
]);

echo "   - Created page: {$page->title}\n";

$page->setTranslations([
    'title' => ['sd' => 'سنڌي ٻولي بابت'],
    'content' => ['sd' => 'سنڌي هڪ هند-آريائي ٻولي آهي جيڪا سنڌي ماڻهن پاران ڳالهائي ويندي آهي.']
]);

$page->setTranslations([
    'title' => ['ur' => 'سندھی زبان کے بارے میں'],
    'content' => ['ur' => 'سندھی ایک ہند-آریائی زبان ہے جو سندھی لوگوں کے ذریعے بولی جاتی ہے۔']
]);

echo "   - Added translations for page\n\n";

// Test 3: Create categories with translations
echo "3. Creating Sample Categories with Translations:\n";
$categories = [
    [
        'name' => 'Culture',
        'description' => 'Posts about Sindhi culture and traditions',
        'sindhi' => ['name' => 'ثقافت', 'description' => 'سنڌي ثقافت ۽ روايتن بابت پوسٽون'],
        'urdu' => ['name' => 'ثقافت', 'description' => 'سندھی ثقافت اور روایات کے بارے میں پوسٹس']
    ],
    [
        'name' => 'History',
        'description' => 'Historical content about Sindh',
        'sindhi' => ['name' => 'تاريخ', 'description' => 'سنڌ جي تاريخي مواد'],
        'urdu' => ['name' => 'تاریخ', 'description' => 'سندھ کی تاریخی مواد']
    ],
    [
        'name' => 'Literature',
        'description' => 'Sindhi literature and poetry',
        'sindhi' => ['name' => 'ادب', 'description' => 'سنڌي ادب ۽ شاعري'],
        'urdu' => ['name' => 'ادب', 'description' => 'سندھی ادب اور شاعری']
    ]
];

foreach ($categories as $categoryData) {
    $category = Category::create([
        'name' => $categoryData['name'],
        'description' => $categoryData['description'],
        'slug' => str_replace(' ', '-', strtolower($categoryData['name'])),
        'user_id' => 1,
    ]);

    echo "   - Created category: {$category->name}\n";

    $category->setTranslations([
        'name' => ['sd' => $categoryData['sindhi']['name']],
        'description' => ['sd' => $categoryData['sindhi']['description']]
    ]);

    $category->setTranslations([
        'name' => ['ur' => $categoryData['urdu']['name']],
        'description' => ['ur' => $categoryData['urdu']['description']]
    ]);

    echo "     * Added Sindhi and Urdu translations\n";
}

echo "\n";

// Test 4: Check translation completion
echo "4. Translation Completion Status:\n";
$postCompletion = $post->getTranslationCompletion($post->getTranslatableFields());
echo "   - Post completion for each language:\n";
foreach ($postCompletion as $languageCode => $completion) {
    echo "     * {$languageCode}: " . round($completion['percentage'], 1) . "%\n";
}

$pageCompletion = $page->getTranslationCompletion($page->getTranslatableFields());
echo "   - Page completion for each language:\n";
foreach ($pageCompletion as $languageCode => $completion) {
    echo "     * {$languageCode}: " . round($completion['percentage'], 1) . "%\n";
}

$category = Category::first();
$categoryCompletion = $category->getTranslationCompletion($category->getTranslatableFields());
echo "   - Category completion for each language:\n";
foreach ($categoryCompletion as $languageCode => $completion) {
    echo "     * {$languageCode}: " . round($completion['percentage'], 1) . "%\n";
}

// Test 5: Test getting translations
echo "\n5. Testing Translation Retrieval:\n";
echo "   - Post in Sindhi: " . $post->getTranslation('title', $sindhi->id) . "\n";
echo "   - Post in Urdu: " . $post->getTranslation('title', $urdu->id) . "\n";
echo "   - Post in Arabic: " . $post->getTranslation('title', $arabic->id) . "\n\n";

echo "=== SAMPLE TRANSLATIONS CREATED SUCCESSFULLY ===\n";
