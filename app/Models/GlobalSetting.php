<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use OwenIt\Auditing\Contracts\Auditable;

class GlobalSetting extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'group',
        'key',
        'value',
    ];

    /** Cache key for the key => value map of every setting. */
    public const CACHE_KEY = 'global_settings.all';

    protected static function booted(): void
    {
        static::saved(fn () => static::flushCache());
        static::deleted(fn () => static::flushCache());
    }

    /**
     * Every setting as key => value. Read from the cache once per request (one query on a
     * cold cache instead of one per setting); saving a setting or running migrations clears it.
     *
     * @return array<string, mixed>
     */
    public static function allSettings(): array
    {
        if (app()->bound(self::CACHE_KEY)) {
            return app(self::CACHE_KEY);
        }

        try {
            $settings = Cache::rememberForever(self::CACHE_KEY, fn () => static::query()->pluck('value', 'key')->all());
        } catch (QueryException) {
            return []; // before the settings table exists (fresh install)
        }

        app()->instance(self::CACHE_KEY, $settings);

        return $settings;
    }

    public static function flushCache(): void
    {
        Cache::forget(self::CACHE_KEY);
        app()->forgetInstance(self::CACHE_KEY);
    }

    /**
     * Whether a setting holds a secret (password, token, API key), so its value is never audited.
     */
    public static function isSecretKey(?string $key): bool
    {
        return (bool) preg_match('/password|secret|token|api_?key/i', (string) $key);
    }

    /**
     * Redact secret values before the audit entry is stored.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function transformAudit(array $data): array
    {
        if (static::isSecretKey($this->key)) {
            foreach (['old_values', 'new_values'] as $side) {
                if (array_key_exists('value', $data[$side] ?? [])) {
                    $data[$side]['value'] = '[redacted]';
                }
            }
        }

        return $data;
    }

    /**
     * Get a setting value by key.
     *
     * @param string $key
     * @param mixed $default
     * @return mixed
     */
    public static function getSetting(string $key, $default = null)
    {
        $settings = static::allSettings();

        return array_key_exists($key, $settings) ? $settings[$key] : $default;
    }

    /**
     * Set a setting value by key.
     *
     * @param string $key
     * @param mixed $value
     * @return GlobalSetting
     */
    public static function setSetting(string $key, $value): GlobalSetting
    {
        return self::updateOrCreate(['key' => $key], ['value' => $value]);
    }
}
