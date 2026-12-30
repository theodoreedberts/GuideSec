<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Assessment extends Model
{
    use HasUuids;

    protected $table = 'assessments';

    protected $primaryKey = 'assessment_id';

    public $incrementing = false;

    protected $keyType = 'string';

    public $timestamps = false;

    protected $fillable = [
        'module_id',
        'question_prompt',
        'assessment_type',
        'expected_criteria',
        'max_score',
    ];

    /**
     * Never expose grading rubric to serialized frontend or AI chat payloads by default.
     *
     * @var list<string>
     */
    protected $hidden = [
        'expected_criteria',
    ];

    protected function casts(): array
    {
        return [
            'max_score' => 'integer',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class, 'module_id', 'module_id');
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(UserAssessmentAttempt::class, 'assessment_id', 'assessment_id')->orderByDesc('attempted_at');
    }
}
