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
        // Step 1: Migrate page_builder_pages data to page_builder_data
        if (Schema::hasTable('page_builder_pages')) {
            $pageBuilderPages = DB::table('page_builder_pages')->get();
            
            foreach ($pageBuilderPages as $page) {
                DB::table('page_builder_data')->insert([
                    'content_type' => $page->type ?? 'page',
                    'content_id' => $page->reference_id ?? $page->id,
                    'title' => $page->title,
                    'slug' => $page->slug,
                    'content' => $page->content,
                    'settings' => json_encode([
                        'original_id' => $page->id,
                        'migrated_from' => 'page_builder_pages'
                    ]),
                    'status' => 'draft',
                    'created_by' => null,
                    'updated_by' => null,
                    'created_at' => $page->created_at,
                    'updated_at' => $page->updated_at,
                ]);
            }
        }

        // Step 2: Migrate page_content_blocks data to page_builder_data
        if (Schema::hasTable('page_content_blocks')) {
            $pageContentBlocks = DB::table('page_content_blocks')
                ->select('id', 'page_id', 'type', 'content', 'order', 'created_at', 'updated_at')
                ->get()
                ->groupBy('page_id');

            foreach ($pageContentBlocks as $pageId => $blocks) {
                // Check if we already have builder data for this page
                $existingBuilder = DB::table('page_builder_data')
                    ->where('content_type', 'page')
                    ->where('content_id', $pageId)
                    ->first();

                if ($existingBuilder) {
                    // Update existing builder data with content blocks
                    $existingContent = json_decode($existingBuilder->content, true) ?? [];
                    $existingContent['blocks'] = $blocks->map(function ($block) {
                        return [
                            'id' => $block->id,
                            'type' => $block->type,
                            'content' => $block->content,
                            'order' => $block->order,
                        ];
                    })->toArray();

                    DB::table('page_builder_data')
                        ->where('id', $existingBuilder->id)
                        ->update([
                            'content' => json_encode($existingContent),
                            'settings' => json_encode([
                                'migrated_blocks' => true,
                                'original_blocks_count' => $blocks->count()
                            ])
                        ]);
                } else {
                    // Create new builder data for this page
                    $content = [
                        'blocks' => $blocks->map(function ($block) {
                            return [
                                'id' => $block->id,
                                'type' => $block->type,
                                'content' => $block->content,
                                'order' => $block->order,
                            ];
                        })->toArray()
                    ];

                    DB::table('page_builder_data')->insert([
                        'content_type' => 'page',
                        'content_id' => $pageId,
                        'title' => null,
                        'slug' => null,
                        'content' => json_encode($content),
                        'settings' => json_encode([
                            'migrated_from' => 'page_content_blocks',
                            'original_blocks_count' => $blocks->count()
                        ]),
                        'status' => 'draft',
                        'created_by' => null,
                        'updated_by' => null,
                        'created_at' => $blocks->first()->created_at,
                        'updated_at' => $blocks->last()->updated_at,
                    ]);
                }
            }
        }

        // Step 3: Migrate post_content_blocks data to page_builder_data
        if (Schema::hasTable('post_content_blocks')) {
            $postContentBlocks = DB::table('post_content_blocks')
                ->select('id', 'post_id', 'type', 'content', 'order', 'created_at', 'updated_at')
                ->get()
                ->groupBy('post_id');

            foreach ($postContentBlocks as $postId => $blocks) {
                // Check if we already have builder data for this post
                $existingBuilder = DB::table('page_builder_data')
                    ->where('content_type', 'post')
                    ->where('content_id', $postId)
                    ->first();

                if ($existingBuilder) {
                    // Update existing builder data with content blocks
                    $existingContent = json_decode($existingBuilder->content, true) ?? [];
                    $existingContent['blocks'] = $blocks->map(function ($block) {
                        return [
                            'id' => $block->id,
                            'type' => $block->type,
                            'content' => $block->content,
                            'order' => $block->order,
                        ];
                    })->toArray();

                    DB::table('page_builder_data')
                        ->where('id', $existingBuilder->id)
                        ->update([
                            'content' => json_encode($existingContent),
                            'settings' => json_encode([
                                'migrated_blocks' => true,
                                'original_blocks_count' => $blocks->count()
                            ])
                        ]);
                } else {
                    // Create new builder data for this post
                    $content = [
                        'blocks' => $blocks->map(function ($block) {
                            return [
                                'id' => $block->id,
                                'type' => $block->type,
                                'content' => $block->content,
                                'order' => $block->order,
                            ];
                        })->toArray()
                    ];

                    DB::table('page_builder_data')->insert([
                        'content_type' => 'post',
                        'content_id' => $postId,
                        'title' => null,
                        'slug' => null,
                        'content' => json_encode($content),
                        'settings' => json_encode([
                            'migrated_from' => 'post_content_blocks',
                            'original_blocks_count' => $blocks->count()
                        ]),
                        'status' => 'draft',
                        'created_by' => null,
                        'updated_by' => null,
                        'created_at' => $blocks->first()->created_at,
                        'updated_at' => $blocks->last()->updated_at,
                    ]);
                }
            }
        }

        // Step 4: Create initial builder data for dynamic content entries
        if (Schema::hasTable('dynamic_contents')) {
            $dynamicContents = DB::table('dynamic_contents')->get();
            
            foreach ($dynamicContents as $dynamicContent) {
                // Check if we already have builder data for this dynamic content
                $existingBuilder = DB::table('page_builder_data')
                    ->where('content_type', 'content-manager')
                    ->where('content_id', $dynamicContent->id)
                    ->first();

                if (!$existingBuilder) {
                    DB::table('page_builder_data')->insert([
                        'content_type' => 'content-manager',
                        'content_id' => $dynamicContent->id,
                        'title' => null,
                        'slug' => null,
                        'content' => json_encode([
                            'blocks' => [],
                            'data' => $dynamicContent->data
                        ]),
                        'settings' => json_encode([
                            'content_type_id' => $dynamicContent->content_type_id,
                            'entry_id' => $dynamicContent->entry_id,
                            'migrated_from' => 'dynamic_contents'
                        ]),
                        'status' => $dynamicContent->status,
                        'created_by' => $dynamicContent->created_by,
                        'updated_by' => $dynamicContent->updated_by,
                        'created_at' => $dynamicContent->created_at,
                        'updated_at' => $dynamicContent->updated_at,
                    ]);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // This migration consolidates data, so rollback would be complex
        // In a real scenario, you might want to backup the consolidated data first
        // For now, we'll just log that rollback is not supported
        DB::statement('SELECT "Rollback not supported for consolidation migration" as message');
    }
};
