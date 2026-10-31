<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\MediaSetting;
use App\Services\ProtectedStorageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 0.4: article bodies keep their text, and uploads can't smuggle pages or scripts.
 */
class MediaSafetyTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->seedCms();
    }

    public function test_media_urls_inside_an_article_body_are_signed_in_place(): void
    {
        $image = url('/media/uploads/ruins.jpg');
        $body = "Intro.\n\n![Ruins]({$image})\n\n[Elsewhere](https://example.org/media/other.jpg) Outro.";
        $this->createEntry('history', ['slug' => 'with-image', 'description' => $body]);

        $this->get('/history/with-image')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('entry.data.description', function (string $description) use ($image) {
                return str_starts_with($description, "Intro.\n\n![Ruins]({$image}?")
                    && str_contains($description, 'signature=')
                    && str_contains($description, '(https://example.org/media/other.jpg)')
                    && str_ends_with($description, 'Outro.');
            }));
    }

    public function test_a_field_holding_one_media_url_is_signed(): void
    {
        expect(Media::ensureSignedMediaUrl(url('/media/uploads/a.jpg')))->toContain('signature=')
            ->and(Media::ensureSignedMediaUrl('/media/uploads/a.jpg'))->toContain('signature=')
            ->and(Media::ensureSignedMediaUrl('https://example.org/media/a.jpg'))->toBe('https://example.org/media/a.jpg')
            ->and(Media::ensureSignedMediaUrl('Some words about /media/ files'))->toBe('Some words about /media/ files');
    }

    public function test_real_images_can_be_uploaded(): void
    {
        Storage::fake('public');

        $this->actingAs($this->userWithRole('author'))
            ->post('/admin/media', ['media' => [UploadedFile::fake()->image('fort.png', 40, 30)]], ['Accept' => 'application/json'])
            ->assertSuccessful();

        expect(DB::table('media')->count())->toBe(1);
    }

    public function test_a_script_named_like_an_image_is_rejected_by_the_api_upload(): void
    {
        Storage::fake('public');
        $file = UploadedFile::fake()->createWithContent('photo.png', '<?php echo "hi";');

        $this->actingAs($this->userWithRole('author'))
            ->postJson('/api/media/upload', ['file' => $file])
            ->assertStatus(422);

        expect(DB::table('media')->count())->toBe(0);
    }

    public function test_nothing_can_be_uploaded_when_no_types_are_allowed(): void
    {
        MediaSetting::set('allowed_file_types', []);

        expect(MediaSetting::uploadRejectionReason(UploadedFile::fake()->image('fort.png')))
            ->toContain('No file types are allowed');
    }

    public function test_stored_files_are_served_with_the_type_of_their_extension(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('media/uploads/trap.jpg', '<html><script>alert(1)</script></html>');
        Storage::disk('public')->put('media/uploads/odd.qqq', 'unknown');

        $image = app(ProtectedStorageService::class)->servePublicFile('media/uploads/trap.jpg');
        $unknown = app(ProtectedStorageService::class)->servePublicFile('media/uploads/odd.qqq');

        expect($image->headers->get('Content-Type'))->toBe('image/jpeg')
            ->and($image->headers->get('X-Content-Type-Options'))->toBe('nosniff')
            ->and($unknown->headers->get('Content-Type'))->toBe('application/octet-stream')
            ->and($unknown->headers->get('Content-Disposition'))->toStartWith('attachment');
    }
}
