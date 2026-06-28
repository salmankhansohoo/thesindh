<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AITranslationActivity extends Model
{
    protected $table = 'ai_translation_activities';

    protected $fillable = [
        'provider',
        'ai_model',
        'source_language',
        'target_language',
        'model_type',
        'model_id',
        'field_name',
        'original_text',
        'translated_text',
        'status',          // pending | processing | completed | failed
        'error_message',
        'triggered_by',
    ];

    protected $casts = [
        'model_id'    => 'integer',
        'triggered_by'=> 'integer',
    ];

    // ── Relationships ──────────────────────────────────────────────

    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }

    // ── Scopes ─────────────────────────────────────────────────────

    public function scopeCompleted($q) { return $q->where('status', 'completed'); }
    public function scopeFailed($q)    { return $q->where('status', 'failed'); }
    public function scopePending($q)   { return $q->whereIn('status', ['pending', 'processing']); }

    public function scopeForProvider($q, string $provider)
    {
        return $q->where('provider', $provider);
    }

    public function scopeForLanguage($q, string $lang)
    {
        return $q->where('target_language', $lang);
    }

    // ── Helpers ────────────────────────────────────────────────────

    public function getModelNameAttribute(): string
    {
        return class_basename($this->model_type);
    }

    public function getStatusColorAttribute(): string
    {
        return match ($this->status) {
            'completed'  => 'green',
            'failed'     => 'red',
            'processing' => 'blue',
            default      => 'gray',
        };
    }

    public static function recentActivity(int $limit = 50): \Illuminate\Database\Eloquent\Collection
    {
        return static::with('triggeredBy')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();
    }

    public static function summaryStats(): array
    {
        return [
            'total'      => static::count(),
            'completed'  => static::completed()->count(),
            'failed'     => static::failed()->count(),
            'processing' => static::pending()->count(),
        ];
    }
}
