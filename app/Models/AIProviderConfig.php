<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;

class AIProviderConfig extends Model
{
    protected $table = 'ai_provider_configs';

    public static function tableAvailable(): bool
    {
        return Schema::hasTable((new static)->getTable());
    }

    protected $fillable = [
        'key', 'name', 'api_key', 'model', 'base_url',
        'is_enabled', 'is_custom', 'extra',
    ];

    protected $casts = [
        'is_enabled' => 'boolean',
        'is_custom'  => 'boolean',
        'extra'      => 'array',
    ];

    protected $hidden = ['api_key'];

    // ── Accessors ──────────────────────────────────────────────────

    public function getDecryptedApiKey(): ?string
    {
        if (empty($this->api_key)) return null;
        try {
            return Crypt::decryptString($this->api_key);
        } catch (\Exception $e) {
            // Not encrypted (legacy plain text)
            return $this->api_key;
        }
    }

    public function hasApiKey(): bool
    {
        return !empty($this->api_key);
    }

    // ── Static helpers ─────────────────────────────────────────────

    public static function getEnabled(): \Illuminate\Database\Eloquent\Collection
    {
        if (! static::tableAvailable()) {
            return new \Illuminate\Database\Eloquent\Collection();
        }

        return static::where('is_enabled', true)->get();
    }

    public static function forKey(string $key): ?self
    {
        if (! static::tableAvailable()) {
            return null;
        }

        return static::where('key', $key)->first();
    }

    public static function getDefaultProvider(): string
    {
        if (! static::tableAvailable()) {
            return config('ai.default_provider', 'gemini');
        }

        $enabled = static::where('is_enabled', true)->orderBy('id')->first();

        return $enabled?->key ?? config('ai.default_provider', 'gemini');
    }
}
