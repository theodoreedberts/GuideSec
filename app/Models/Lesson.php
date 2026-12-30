<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lesson extends Model
{
    use HasUuids;

    protected $table = 'lessons';

    protected $primaryKey = 'lesson_id';

    public $incrementing = false;

    protected $keyType = 'string';

    public $timestamps = false;

    protected $fillable = [
        'module_id',
        'title',
        'content_markdown',
        'lesson_type',
        'ai_hint_guidelines',
        'order_index',
    ];

    protected function casts(): array
    {
        return [
            'ai_hint_guidelines' => 'array',
            'order_index' => 'integer',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class, 'module_id', 'module_id');
    }

    public function progress(): HasMany
    {
        return $this->hasMany(UserLessonProgress::class, 'lesson_id', 'lesson_id');
    }

    public function chatSessions(): HasMany
    {
        return $this->hasMany(ChatSession::class, 'lesson_id', 'lesson_id');
    }
}
