<?php

namespace App\Http\Concerns;

use App\Services\Validation\ValidationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait ValidatesApiRequests
{
    /**
     * @return array<string, mixed>|JsonResponse
     */
    protected function validateApiRequest(
        Request $request,
        array $rules,
        array $messages = [],
        array $attributes = [],
    ): array|JsonResponse {
        return app(ValidationService::class)->validateApi(
            $request->all(),
            $rules,
            $messages,
            $attributes,
        );
    }
}
