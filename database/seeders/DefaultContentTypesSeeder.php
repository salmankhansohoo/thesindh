<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Models\ContentType;

class DefaultContentTypesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Only create one content type: posts (collection)
        $fields = [
            [
                'name' => 'Title',
                    'api_id' => 'title',
                    'type' => 'text',
                'order' => 0,
                'is_required' => true,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['required', 'string', 'max:255'],
            ],
            [
                'name' => 'Description',
                    'api_id' => 'description',
                    'type' => 'textarea',
                'order' => 1,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['nullable', 'string', 'max:1000'],
            ],
            [
                'name' => 'Excerpt',
                'api_id' => 'excerpt',
                'type' => 'textarea',
                'order' => 2,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['nullable', 'string', 'max:1000'],
            ],
            [
                'name' => 'Content',
                    'api_id' => 'content',
                    'type' => 'richtext',
                'order' => 3,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['nullable', 'string'],
            ],
            [
                'name' => 'Featured Image',
                    'api_id' => 'featured_image',
                'type' => 'media',
                'order' => 4,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => ['multiple' => false],
                'validations' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:2048'],
            ],
            [
                'name' => 'Published At',
                'api_id' => 'published_at',
                'type' => 'datetime',
                'order' => 5,
                'is_required' => false,
                'is_unique' => false,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['nullable', 'date'],
            ],
            [
                'name' => 'Slug',
                'api_id' => 'slug',
                'type' => 'text',
                'order' => 6,
                'is_required' => true,
                'is_unique' => true,
                'is_translatable' => false,
                'options' => [],
                'validations' => ['required', 'string', 'max:255'],
            ],
        ];

        $contentTypeId = DB::table('content_types')->insertGetId([
            'name' => 'Posts',
            'singular_name' => 'Post',
            'plural_name' => 'Posts',
            'api_id' => 'posts',
            'kind' => 'collection',
            'table_name' => 'content_posts',
            'order' => 1,
            'supports_categories' => true,
            'supports_tags' => true,
            'fields' => json_encode($fields),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach ($fields as $index => $field) {
            DB::table('content_type_fields')->insert([
                'content_type_id' => $contentTypeId,
                'name' => $field['name'],
                'api_id' => $field['api_id'],
                'type' => $field['type'],
                'order' => $index,
                'is_required' => $field['is_required'],
                'is_unique' => $field['is_unique'],
                'is_translatable' => $field['is_translatable'],
                'options' => json_encode($field['options']),
                'validations' => json_encode($field['validations']),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Create sample categories and tags
        $this->createSampleCategories();
        $this->createSampleTags();

        $this->command->info('Default content types (Pages and Posts) created successfully!');
    }

    /**
     * Create sample categories
     */
    private function createSampleCategories(): void
    {
        $categories = [
            ['name' => 'Technology', 'slug' => 'technology', 'description' => 'Technology related posts'],
            ['name' => 'Design', 'slug' => 'design', 'description' => 'Design related posts'],
            ['name' => 'Business', 'slug' => 'business', 'description' => 'Business related posts'],
            ['name' => 'Lifestyle', 'slug' => 'lifestyle', 'description' => 'Lifestyle related posts'],
        ];

        foreach ($categories as $category) {
            DB::table('categories')->insert([
                'name' => $category['name'],
                'slug' => $category['slug'],
                'description' => $category['description'],
                'order' => 0,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /**
     * Create sample tags
     */
    private function createSampleTags(): void
    {
        $tags = [
            ['name' => 'Web Development', 'slug' => 'web-development'],
            ['name' => 'Mobile Apps', 'slug' => 'mobile-apps'],
            ['name' => 'UI/UX', 'slug' => 'ui-ux'],
            ['name' => 'JavaScript', 'slug' => 'javascript'],
            ['name' => 'PHP', 'slug' => 'php'],
            ['name' => 'Laravel', 'slug' => 'laravel'],
            ['name' => 'React', 'slug' => 'react'],
            ['name' => 'Vue.js', 'slug' => 'vue-js'],
        ];

        foreach ($tags as $tag) {
            DB::table('tags')->insert([
                'name' => $tag['name'],
                'slug' => $tag['slug'],
                'order' => 0,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
} 