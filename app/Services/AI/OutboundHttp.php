<?php

namespace App\Services\AI;

use App\Rules\PublicHttpsUrl;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Request;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * HTTP client for calls to AI providers, whose addresses admins can configure.
 *
 * Saving a provider already checks its URL (PublicHttpsUrl), but DNS can change afterwards and a
 * redirect could lead anywhere, so every request is checked again as it is sent and redirects are
 * never followed. Provider error bodies go to the log, not to the screen.
 */
class OutboundHttp
{
    public static function client(): PendingRequest
    {
        return Http::withoutRedirecting()->beforeSending(function (Request $request): void {
            static::assertPublic($request->url());
        });
    }

    public static function assertPublic(string $url): void
    {
        $validator = Validator::make(['url' => $url], ['url' => [new PublicHttpsUrl]]);

        if ($validator->fails()) {
            throw new RuntimeException('This provider address is not allowed: it must be a public https:// address.');
        }
    }

    /**
     * The error to raise for a failed provider response: status only, with the body logged.
     */
    public static function failure(string $provider, Response $response): RuntimeException
    {
        Log::warning("{$provider} request failed", [
            'status' => $response->status(),
            'body' => Str::limit($response->body(), 2000),
        ]);

        return new RuntimeException("{$provider} returned an error (HTTP {$response->status()}). Details are in the log.");
    }
}
