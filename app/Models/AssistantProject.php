<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AssistantProject extends Model
{
    use HasUuids;

    protected $table = 'assistant_projects';

    protected $primaryKey = 'project_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'user_id',
        'name',
        'description',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(AssistantConversation::class, 'project_id', 'project_id')
            ->orderByDesc('is_pinned')
            ->orderByDesc('last_message_at');
    }
}
