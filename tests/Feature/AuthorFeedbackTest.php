<?php

namespace Tests\Feature;

use App\Http\Controllers\Controller;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia;
use RuntimeException;
use Tests\Concerns\InteractsWithCms;
use Tests\TestCase;

/**
 * Milestone 1.7 (M-21): authors see plain messages, never exception text, and every flash
 * message type reaches the page.
 */
class AuthorFeedbackTest extends TestCase
{
    use InteractsWithCms;
    use RefreshDatabase;

    private function controller(): object
    {
        return new class extends Controller
        {
            public function message(string $text, \Throwable $e): string
            {
                return $this->failureMessage($text, $e);
            }
        };
    }

    public function test_unexpected_errors_are_logged_not_shown(): void
    {
        Log::spy();

        $message = $this->controller()->message('Failed to update entry.', new RuntimeException('SQLSTATE[42S22]: Column not found: secret_column'));

        expect($message)->toStartWith('Failed to update entry.')
            ->and($message)->not->toContain('SQLSTATE')
            ->and($message)->not->toContain('secret_column');
        Log::shouldHaveReceived('error')->once();
    }

    public function test_validation_errors_still_reach_the_user(): void
    {
        $validation = ValidationException::withMessages(['title' => 'The title field is required.']);

        expect(fn () => $this->controller()->message('Failed to create entry.', $validation))->toThrow(ValidationException::class);
    }

    public function test_info_flash_messages_are_shared_with_the_page(): void
    {
        $this->withoutVite();
        $this->seedCms();

        $this->actingAs($this->userWithRole('super-admin'))
            ->withSession(['info' => 'No new local fonts found.'])
            ->get('/admin/dashboard')
            ->assertInertia(fn (AssertableInertia $page) => $page->where('flash.info', 'No new local fonts found.'));
    }
}
