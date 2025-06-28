<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PostContentBlock extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'post_id',
        'type', // e.g., 'text', 'image', 'video_embed', 'code'
        'content', // JSON or text content depending on the type
        'order',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'content' => 'array', // Cast content to array if it's often JSON
    ];

    /**
     * Get the post that owns the content block.
     */
    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }
}
