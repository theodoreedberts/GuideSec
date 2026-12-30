<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Track extends Model
{
    use HasUuids;

    protected $table = 'tracks';

    protected $primaryKey = 'track_id';

    public $incrementing = false;

    protected $keyType = 'string';

    public const UPDATED_AT = null;

    protected $fillable = [
        'title',
        'category',
        'description',
        'is_published',
    ];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function modules(): HasMany
    {
        return $this->hasMany(Module::class, 'track_id', 'track_id')->orderBy('order_index');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(UserTrackEnrollment::class, 'track_id', 'track_id');
    }
}
