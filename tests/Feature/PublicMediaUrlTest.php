<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PublicMediaUrlTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('db:seed', ['--class' => 'RolePermissionSeeder']);

        foreach (Permission::active()->get() as $permission) {
            Gate::define($permission->slug, function (User $user) use ($permission) {
                return $user->hasPermission($permission->slug);
            });
        }
    }

    public function test_media_url_uses_masked_public_path(): void
    {
        $media = Media::factory()->create([
            'path' => 'media/2026/06/28/sample.jpeg',
            'storage_disk' => 'public',
        ]);

        $this->assertStringEndsWith('/media/2026/06/28/sample.jpeg', $media->url);
        $this->assertStringNotContainsString('/storage/', $media->url);
    }

    public function test_preview_url_uses_masked_public_path(): void
    {
        $media = Media::factory()->create([
            'path' => 'media/2026/06/28/sample.mp4',
            'preview_path' => 'media/previews/preview.jpg',
            'storage_disk' => 'public',
            'mime_type' => 'video/mp4',
        ]);

        $this->assertStringEndsWith('/media/previews/preview.jpg', $media->preview_url);
        $this->assertStringNotContainsString('/storage/', $media->preview_url);
    }

    public function test_public_media_route_serves_existing_file_for_authenticated_user(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/2026/06/28/test.jpg', 'image-data');

        $user = User::factory()->create();
        $user->givePermissionTo(Permission::where('slug', 'view-media')->first());

        $response = $this->actingAs($user)->get('/media/2026/06/28/test.jpg');

        $response->assertOk();
    }

    public function test_guest_media_request_is_forbidden_when_protected(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/2026/06/28/test.jpg', 'image-data');

        $this->get('/media/2026/06/28/test.jpg')->assertForbidden();
    }

    public function test_storage_media_url_redirects_to_masked_url(): void
    {
        $response = $this->get('/storage/media/2026/06/28/test.jpg');

        $response->assertRedirect('/media/2026/06/28/test.jpg');
    }
}
