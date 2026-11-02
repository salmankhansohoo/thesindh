<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * The coming-soon password was stored encrypted (reversible). Replace it with a one-way hash;
 * visitors keep using the same password. A value that can't be decrypted (for example after an
 * APP_KEY change) is removed, so the owner sets a new password.
 */
return new class extends Migration
{
    public function up(): void
    {
        $row = DB::table('global_settings')->where('key', 'coming_soon_password_hash')->first();

        if (! $row || ! filled($row->value) || str_starts_with((string) $row->value, '$2y$') || str_starts_with((string) $row->value, '$argon')) {
            return;
        }

        try {
            $hash = Hash::make(Crypt::decryptString((string) $row->value));
        } catch (\Throwable) {
            $hash = null;
        }

        DB::table('global_settings')->where('id', $row->id)->update(['value' => $hash, 'updated_at' => now()]);
    }

    public function down(): void
    {
        // A hash can't be turned back into the password.
    }
};
