<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ChatMessage extends Model
{
    use HasUuids;

    protected $table = 'chat_messages';

    protected $primaryKey = 'message_id';

    public $incrementing = false;

    protected $keyType = 'string';

    public const UPDATED_AT = null;

    protected $fillable = [
        'session_id',
        'sender_type',
        'message_text',
        'hint_level_used',
        'token_count',
    ];

    protected function casts(): array
    {
        return [
            'hint_level_used' => 'integer',
            'token_count' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ChatSession::class, 'session_id', 'session_id');
    }

    public function guardrailLogs(): HasMany
    {
        return $this->hasMany(GuardrailLog::class, 'message_id', 'message_id');
    }
}
