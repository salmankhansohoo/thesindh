<?php

namespace App\Http\Controllers;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Routing\Controller as BaseController;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

abstract class Controller extends BaseController
{
    use AuthorizesRequests;

    /**
     * The message to show a user when an action fails unexpectedly. The exception itself goes to
     * the log, never to the screen (it can expose SQL, paths or internals). Validation,
     * authorization and HTTP errors are re-thrown so the user still sees their own messages.
     *
     * @throws Throwable
     */
    protected function failureMessage(string $message, Throwable $e): string
    {
        if ($e instanceof ValidationException || $e instanceof AuthorizationException || $e instanceof HttpExceptionInterface) {
            throw $e;
        }

        report($e);

        return trim($message).' '.__('Please try again. If it keeps happening, the details are in the error log.');
    }
}
