<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PageContentBlock extends Model
{
    use HasFactory;

    protected $fillable = [
        'page_id',
        'type',
        'content',
        'order',
    ];

    /**
     * Get the page that owns the content block.
     */
    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }
}
