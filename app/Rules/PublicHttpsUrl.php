<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * An https:// URL whose host resolves only to public IP addresses.
 *
 * Used for admin-configurable outbound endpoints (AI providers) so the server
 * cannot be pointed at localhost, the private network or cloud metadata IPs.
 */
class PublicHttpsUrl implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $parts = is_string($value) ? parse_url($value) : false;

        if (! $parts || ($parts['scheme'] ?? null) !== 'https' || empty($parts['host'])) {
            $fail('The :attribute must be an https:// URL.');

            return;
        }

        $host = trim($parts['host'], '[]');
        $addresses = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (gethostbynamel($host) ?: []);

        if ($addresses === []) {
            $fail('The :attribute host could not be resolved.');

            return;
        }

        foreach ($addresses as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                $fail('The :attribute must point to a public internet host.');

                return;
            }
        }
    }
}
