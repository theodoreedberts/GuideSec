<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->uuid('user_id')->primary();
            $table->string('full_name', 120);
            $table->string('email', 255)->unique();
            $table->text('password_hash');
            $table->string('role', 20)->default('learner');
            $table->string('skill_level', 20)->default('beginner');
            $table->timestampTz('created_at')->useCurrent();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('tracks', function (Blueprint $table) {
            $table->uuid('track_id')->primary();
            $table->string('title', 150);
            $table->string('category', 20);
            $table->text('description');
            $table->boolean('is_published')->default(false);
            $table->timestampTz('created_at')->useCurrent();
        });

        Schema::create('modules', function (Blueprint $table) {
            $table->uuid('module_id')->primary();
            $table->foreignUuid('track_id')->references('track_id')->on('tracks')->cascadeOnDelete();
            $table->string('title', 150);
            $table->string('difficulty', 20);
            $table->integer('order_index');
            $table->text('learning_objectives');
            $table->unique(['track_id', 'order_index']);
        });

        Schema::create('lessons', function (Blueprint $table) {
            $table->uuid('lesson_id')->primary();
            $table->foreignUuid('module_id')->references('module_id')->on('modules')->cascadeOnDelete();
            $table->string('title', 150);
            $table->text('content_markdown');
            $table->string('lesson_type', 30);
            $table->json('ai_hint_guidelines');
            $table->integer('order_index');
            $table->unique(['module_id', 'order_index']);
        });

        Schema::create('user_track_enrollments', function (Blueprint $table) {
            $table->uuid('enrollment_id')->primary();
            $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreignUuid('track_id')->references('track_id')->on('tracks')->cascadeOnDelete();
            $table->string('status', 20)->default('active');
            $table->timestampTz('enrolled_at')->useCurrent();
            $table->unique(['user_id', 'track_id']);
        });

        Schema::create('user_lesson_progress', function (Blueprint $table) {
            $table->uuid('progress_id')->primary();
            $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreignUuid('lesson_id')->references('lesson_id')->on('lessons')->cascadeOnDelete();
            $table->string('status', 20)->default('not_started');
            $table->integer('highest_hint_level')->default(0);
            $table->timestampTz('completed_at')->nullable();
            $table->unique(['user_id', 'lesson_id']);
        });

        Schema::create('chat_sessions', function (Blueprint $table) {
            $table->uuid('session_id')->primary();
            $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreignUuid('lesson_id')->references('lesson_id')->on('lessons')->cascadeOnDelete();
            $table->timestampTz('started_at')->useCurrent();
            $table->timestampTz('ended_at')->nullable();
        });

        Schema::create('chat_messages', function (Blueprint $table) {
            $table->uuid('message_id')->primary();
            $table->foreignUuid('session_id')->references('session_id')->on('chat_sessions')->cascadeOnDelete();
            $table->string('sender_type', 15);
            $table->text('message_text');
            $table->integer('hint_level_used')->nullable();
            $table->integer('token_count')->default(0);
            $table->timestampTz('created_at')->useCurrent();
        });

        Schema::create('guardrail_logs', function (Blueprint $table) {
            $table->uuid('log_id')->primary();
            $table->foreignUuid('session_id')->references('session_id')->on('chat_sessions')->cascadeOnDelete();
            $table->foreignUuid('message_id')->references('message_id')->on('chat_messages')->cascadeOnDelete();
            $table->string('violation_type', 40);
            $table->string('action_taken', 30);
            $table->timestampTz('logged_at')->useCurrent();
        });

        Schema::create('assessments', function (Blueprint $table) {
            $table->uuid('assessment_id')->primary();
            $table->foreignUuid('module_id')->references('module_id')->on('modules')->cascadeOnDelete();
            $table->text('question_prompt');
            $table->string('assessment_type', 25);
            $table->text('expected_criteria');
            $table->integer('max_score')->default(100);
        });

        Schema::create('user_assessment_attempts', function (Blueprint $table) {
            $table->uuid('attempt_id')->primary();
            $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreignUuid('assessment_id')->references('assessment_id')->on('assessments')->cascadeOnDelete();
            $table->text('submitted_answer');
            $table->integer('score');
            $table->text('ai_feedback')->nullable();
            $table->timestampTz('attempted_at')->useCurrent();
        });

        Schema::create('badges', function (Blueprint $table) {
            $table->uuid('badge_id')->primary();
            $table->string('name', 80)->unique();
            $table->text('description');
            $table->string('criteria_code', 50)->unique();
        });

        Schema::create('user_badges', function (Blueprint $table) {
            $table->uuid('user_badge_id')->primary();
            $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreignUuid('badge_id')->references('badge_id')->on('badges')->cascadeOnDelete();
            $table->timestampTz('awarded_at')->useCurrent();
            $table->unique(['user_id', 'badge_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_badges');
        Schema::dropIfExists('badges');
        Schema::dropIfExists('user_assessment_attempts');
        Schema::dropIfExists('assessments');
        Schema::dropIfExists('guardrail_logs');
        Schema::dropIfExists('chat_messages');
        Schema::dropIfExists('chat_sessions');
        Schema::dropIfExists('user_lesson_progress');
        Schema::dropIfExists('user_track_enrollments');
        Schema::dropIfExists('lessons');
        Schema::dropIfExists('modules');
        Schema::dropIfExists('tracks');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
