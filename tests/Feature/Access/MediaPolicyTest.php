<?php

namespace Tests\Feature\Access;

use App\Models\Media;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 2.2 (roles plan §6): "own" media rights cover only files you uploaded.
 */
class MediaPolicyTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    public function test_own_media_rights_stop_at_other_peoples_files(): void
    {
        $this->seedCms();
        $researcher = $this->userWithRole('researcher');
        $author = $this->userWithRole('author');
        $mine = Media::factory()->create(['created_by' => $researcher->id]);
        $theirs = Media::factory()->create(['created_by' => $author->id]);
        $unowned = Media::factory()->create(['created_by' => null]);

        $this->actingAs($researcher)->putJson("/admin/media/{$mine->id}", ['name' => 'Renamed'])->assertOk();
        $this->actingAs($researcher)->putJson("/admin/media/{$theirs->id}", ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($researcher)->putJson("/admin/media/{$unowned->id}", ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($researcher)->deleteJson("/admin/media/{$theirs->id}")->assertForbidden();

        // Authors edit their own files only (roles plan §6); Managing Editors any file.
        $this->actingAs($author)->putJson("/admin/media/{$unowned->id}", ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($author)->putJson("/admin/media/{$theirs->id}", ['name' => 'Author renamed'])->assertOk();
        $this->actingAs($this->userWithRole('editor'))->putJson("/admin/media/{$unowned->id}", ['name' => 'Allowed'])->assertOk();

        expect($mine->fresh()->name)->toBe('Renamed')->and($theirs->fresh()->name)->not->toBe('Nope');
    }
}
