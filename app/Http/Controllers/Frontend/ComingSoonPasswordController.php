<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use App\Models\GlobalSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

class ComingSoonPasswordController extends Controller
{
    public function verify(Request $request)
    {
        $request->validate([
            'password' => 'required|string|max:255',
        ]);

        $passwordEnabled = filter_var(
            GlobalSetting::getSetting('coming_soon_password_enabled', false),
            FILTER_VALIDATE_BOOLEAN
        );

        // If password protection is not enabled, just allow access
        if (!$passwordEnabled) {
            return response()->json(['success' => true]);
        }

        $passwordEncrypted = GlobalSetting::getSetting('coming_soon_password_hash', null);

        if (!$passwordEncrypted) {
            return response()->json([
                'success' => false,
                'message' => 'Incorrect password. Please try again.',
            ], 422);
        }

        try {
            $storedPassword = Crypt::decryptString($passwordEncrypted);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Incorrect password. Please try again.',
            ], 422);
        }

        if (! hash_equals($storedPassword, (string) $request->input('password'))) {
            return response()->json([
                'success' => false,
                'message' => 'Incorrect password. Please try again.',
            ], 422);
        }

        // Determine expiry in minutes
        $expiryDuration = GlobalSetting::getSetting('coming_soon_password_expiry', '24h');
        $expiryMinutes = match ($expiryDuration) {
            '3d'    => 60 * 24 * 3,
            '1w'    => 60 * 24 * 7,
            '1m'    => 60 * 24 * 30,
            default => 60 * 24, // 24h
        };

        // Get or generate the access token (changes when admin sets a new password)
        $accessToken = GlobalSetting::getSetting('coming_soon_access_token', null);
        if (!$accessToken) {
            $accessToken = Str::random(40);
            GlobalSetting::setSetting('coming_soon_access_token', $accessToken);
        }

        $cookie = cookie(
            'coming_soon_access',
            $accessToken,
            $expiryMinutes,
            '/',
            null,
            $request->isSecure(), // secure-only whenever the site is served over https
            true,  // httpOnly
            false, // raw
            'lax'  // sameSite
        );

        return response()->json(['success' => true])->withCookie($cookie);
    }
}
