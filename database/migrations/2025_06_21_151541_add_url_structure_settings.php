<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Insert default URL structure settings
        DB::table('global_settings')->insert([
            [
                'key' => 'url_structure_type',
                'value' => 'slug',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'url_structure_pattern',
                'value' => '/{slug}',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'post_url_structure',
                'value' => '/blog/{slug}',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'page_url_structure',
                'value' => '/{slug}',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'date_format_for_urls',
                'value' => 'Y/m/d',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'custom_url_patterns',
                'value' => json_encode([
                    'posts' => [
                        'slug' => '/blog/{slug}',
                        'id' => '/blog/post/{id}',
                        'date_slug' => '/blog/{year}/{month}/{day}/{slug}',
                        'date_id' => '/blog/{year}/{month}/{day}/{id}',
                        'category_slug' => '/blog/{category}/{slug}',
                        'custom' => '/articles/{slug}'
                    ],
                    'pages' => [
                        'slug' => '/{slug}',
                        'id' => '/page/{id}',
                        'hierarchical' => '/{parent}/{slug}',
                        'custom' => '/{slug}'
                    ]
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('global_settings')->whereIn('key', [
            'url_structure_type',
            'url_structure_pattern',
            'post_url_structure',
            'page_url_structure',
            'date_format_for_urls',
            'custom_url_patterns'
        ])->delete();
    }
};
