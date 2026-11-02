<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-06): comments are only accepted, and only listed, for entries visitors can see,
 * and only where comments are switched on.
 */
class CommentTargetTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCms();
    }

    private function comment(int $entryId, array $extra = []): \Illuminate\Testing\TestResponse
    {
        return $this->postJson('/api/comments', array_merge([
            'content_type_id' => $this->contentType('history')->id,
            'entry_id' => $entryId,
            'author_name' => 'Visitor',
            'author_email' => 'visitor@example.test',
            'body' => 'A thoughtful comment '.uniqid(),
        ], $extra));
    }

    public function test_comments_on_a_public_entry_are_accepted(): void
    {
        $id = $this->createEntry('history');

        $this->comment($id)->assertCreated();
        expect(DB::table('comments')->where('entry_id', $id)->count())->toBe(1);
    }

    public function test_drafts_scheduled_trashed_and_missing_entries_take_no_comments(): void
    {
        $targets = [
            $this->createEntry('history', ['status' => 'draft', 'published_at' => null]),
            $this->createEntry('history', ['published_at' => now()->addDay()]),
            $this->createEntry('history', ['deleted_at' => now()]),
            999999,
        ];

        foreach ($targets as $id) {
            $this->comment($id)->assertNotFound()->assertJsonPath('errors.entry_id.0', __('validation.custom.comment.unavailable'));
        }

        expect(DB::table('comments')->count())->toBe(0);
    }

    public function test_entries_with_comments_switched_off_take_no_comments(): void
    {
        $id = $this->createEntry('history', ['comments_override' => 'hide']);

        $this->comment($id)->assertForbidden();
        expect(DB::table('comments')->count())->toBe(0);
    }

    public function test_comments_of_hidden_entries_are_not_listed(): void
    {
        $draft = $this->createEntry('history', ['status' => 'draft', 'published_at' => null]);
        $public = $this->createEntry('history');
        $typeId = $this->contentType('history')->id;

        $this->getJson("/api/comments?content_type_id={$typeId}&entry_id={$draft}")->assertNotFound();
        $this->getJson("/api/comments?content_type_id={$typeId}&entry_id={$public}")->assertOk();
    }
}
