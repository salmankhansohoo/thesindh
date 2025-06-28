<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class PostTag extends Pivot
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'post_tags';

    public function post()
    {
        return $this->belongsTo(Post::class);
    }
    public function tag()
    {
        return $this->belongsTo(Tag::class);
    }
}
