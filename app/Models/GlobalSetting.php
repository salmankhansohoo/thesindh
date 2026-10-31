<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Contracts\Auditable;

class GlobalSetting extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'group',
        'key',
        'value',
    ];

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
        $setting = self::where('key', $key)->first();
        return $setting ? $setting->value : $default;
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
