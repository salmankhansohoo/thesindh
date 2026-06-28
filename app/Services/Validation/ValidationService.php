<?php

namespace App\Services\Validation;

use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\MessageBag;

class ValidationService
{
    public function make(
        array $data,
        array $rules,
        array $messages = [],
        array $attributes = [],
    ): ValidatorContract {
        return Validator::make($data, $rules, $messages, $attributes);
    }

    public function validate(
        array $data,
        array $rules,
        array $messages = [],
        array $attributes = [],
    ): array {
        $validator = $this->make($data, $rules, $messages, $attributes);
        $validator->validate();

        return $validator->validated();
    }

    public function jsonErrorResponse(
        ValidatorContract|MessageBag $errors,
        int $status = 422,
        ?string $message = null,
    ): JsonResponse {
        $bag = $errors instanceof ValidatorContract ? $errors->errors() : $errors;

        return response()->json([
            'success' => false,
            'message' => $message ?? __('validation.failed'),
            'errors' => $bag->toArray(),
        ], $status);
    }

    /**
     * @return array<string, mixed>|JsonResponse validated data, or JSON error response
     */
    public function validateApi(
        array $data,
        array $rules,
        array $messages = [],
        array $attributes = [],
    ): array|JsonResponse {
        $validator = $this->make($data, $rules, $messages, $attributes);

        if ($validator->fails()) {
            return $this->jsonErrorResponse($validator);
        }

        return $validator->validated();
    }
}
