<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class ProtectedStorageTest extends TestCase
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

    public function test_guest_cannot_access_protected_media_without_signature(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/2026/06/28/private.jpg', 'secret');

        $this->get('/media/2026/06/28/private.jpg')->assertForbidden();
    }

    public function test_authenticated_user_with_permission_can_access_media(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/2026/06/28/private.jpg', 'secret');

        $user = User::factory()->create();
        $user->givePermissionTo(Permission::where('slug', 'view-media')->first());

        $this->actingAs($user)
            ->get('/media/2026/06/28/private.jpg')
            ->assertOk();
    }

    public function test_signed_media_url_is_accessible_to_guests(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/2026/06/28/public.jpg', 'image-data');

        $signed = URL::temporarySignedRoute('media.public', now()->addHour(), [
            'path' => '2026/06/28/public.jpg',
        ]);

        $this->get($signed)->assertOk();
    }

    public function test_public_fonts_remain_accessible_without_auth(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('fonts/sample.woff2', 'font-data');

        $this->get('/storage/fonts/sample.woff2')->assertOk();
    }

    public function test_uploads_folder_requires_authentication(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('uploads/secret.pdf', 'pdf');

        $this->get('/storage/uploads/secret.pdf')->assertForbidden();
    }

    public function test_media_signed_public_url_helper_generates_valid_route(): void
    {
        $url = Media::signedPublicUrl('media/2026/06/28/sample.jpeg');

        $this->assertStringContainsString('signature=', $url);
        $this->assertStringContainsString('/media/2026/06/28/sample.jpeg', $url);
    }
}
