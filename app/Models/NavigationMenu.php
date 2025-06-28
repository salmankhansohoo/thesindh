<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Contracts\Auditable;

class NavigationMenu extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable;

    protected $fillable = [
        'name',
        'slug',
        'type',
        'default', // use only this for default
        'description',
        'icon',
        'position',
        'is_active',
        'is_custom',
        'is_primary',
    ];

    public function items()
    {
        return $this->hasMany(NavigationItem::class)->orderBy('order');
    }
}
