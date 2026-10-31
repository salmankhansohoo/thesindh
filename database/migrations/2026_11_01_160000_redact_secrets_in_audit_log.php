<?php

use App\Models\GlobalSetting;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Older audit entries recorded password hashes, remember tokens, 2FA secrets and secret settings
 * (such as the coming-soon password). This keeps every entry but replaces those values with
 * "[redacted]". New entries no longer record them at all.
 */
return new class extends Migration
{
    private const USER_SECRETS = ['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'];

    public function up(): void
    {
        $table = config('audit.drivers.database.table', 'audits');

        if (! Schema::hasTable($table)) {
            return;
        }

        $secretSettingIds = Schema::hasTable('global_settings')
            ? DB::table('global_settings')->get(['id', 'key'])
                ->filter(fn ($setting) => GlobalSetting::isSecretKey($setting->key))
                ->pluck('id')->all()
            : [];

        DB::table($table)
            ->where(function ($query) use ($secretSettingIds) {
                $query->where('auditable_type', User::class)
                    ->orWhere(fn ($settings) => $settings->where('auditable_type', GlobalSetting::class)->whereIn('auditable_id', $secretSettingIds));
            })
            ->orderBy('id')
            ->chunkById(200, function ($audits) use ($table) {
                foreach ($audits as $audit) {
                    $secrets = $audit->auditable_type === User::class ? self::USER_SECRETS : ['value'];
                    $changes = [];

                    foreach (['old_values', 'new_values'] as $column) {
                        $values = json_decode((string) $audit->{$column}, true);

                        if (! is_array($values)) {
                            continue;
                        }

                        $redacted = $values;
                        foreach ($secrets as $secret) {
                            if (array_key_exists($secret, $redacted)) {
                                $redacted[$secret] = '[redacted]';
                            }
                        }

                        if ($redacted !== $values) {
                            $changes[$column] = json_encode($redacted);
                        }
                    }

                    if ($changes !== []) {
                        DB::table($table)->where('id', $audit->id)->update($changes);
                    }
                }
            });
    }

    public function down(): void
    {
        // The redacted secrets can't (and shouldn't) be restored.
    }
};
