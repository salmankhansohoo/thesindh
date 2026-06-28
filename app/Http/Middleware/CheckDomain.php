<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckDomain
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $host = $request->getHost();
        $primaryDomain = 'thesindh.com';

        // Redirect from jeaysindh.com to thesindh.com
        if ($host === 'jeaysindh.com' || $host === 'www.jeaysindh.com') {
            return redirect()->to(
                ($request->isSecure() ? 'https://' : 'http://').$primaryDomain.$request->getRequestUri(),
                301
            );
        }

        return $next($request);
    }
}
