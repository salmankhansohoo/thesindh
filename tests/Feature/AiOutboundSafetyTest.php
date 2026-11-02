<?php

namespace Tests\Feature;

use App\Models\AIProviderConfig;
use App\Services\AI\GenericHttpProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

/**
 * Milestone 1.8 (M-05): AI provider calls are checked as they are sent, never follow redirects,
 * and never show the provider's error body.
 */
class AiOutboundSafetyTest extends TestCase
{
    use RefreshDatabase;

    private function provider(string $baseUrl): GenericHttpProvider
    {
        return new GenericHttpProvider(new AIProviderConfig([
            'key' => 'custom_test', 'name' => 'Test', 'base_url' => $baseUrl, 'model' => 'm',
        ]));
    }

    public function test_private_addresses_are_refused_when_the_request_is_sent(): void
    {
        Http::fake();

        foreach (['https://127.0.0.1', 'https://10.0.0.5', 'https://169.254.169.254', 'http://93.184.216.34'] as $url) {
            expect(fn () => $this->provider($url)->translate('Hello', 'sd'))->toThrow(RuntimeException::class, 'not allowed');
        }

        Http::assertNothingSent();
    }

    public function test_redirects_are_not_followed(): void
    {
        Http::fake(['93.184.216.34/*' => Http::response('', 302, ['Location' => 'https://169.254.169.254/latest/meta-data'])]);

        expect(fn () => $this->provider('https://93.184.216.34')->translate('Hello', 'sd'))->toThrow(RuntimeException::class, 'HTTP 302');
        Http::assertSentCount(1);
    }

    public function test_error_bodies_are_logged_not_shown(): void
    {
        Http::fake(['93.184.216.34/*' => Http::response('internal stack trace with secrets', 500)]);

        try {
            $this->provider('https://93.184.216.34')->translate('Hello', 'sd');
            $this->fail('Expected an exception');
        } catch (RuntimeException $e) {
            expect($e->getMessage())->toContain('HTTP 500')->and($e->getMessage())->not->toContain('secrets');
        }
    }
}
