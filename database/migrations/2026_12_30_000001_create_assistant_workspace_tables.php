<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('assistant_projects')) {
            Schema::create('assistant_projects', function (Blueprint $table) {
                $table->uuid('project_id')->primary();
                $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
                $table->string('name', 120);
                $table->text('description')->nullable();
                $table->timestampTz('created_at')->useCurrent();
                $table->timestampTz('updated_at')->useCurrent();
                $table->index(['user_id', 'created_at']);
            });
        }

        if (! Schema::hasTable('assistant_conversations')) {
            Schema::create('assistant_conversations', function (Blueprint $table) {
                $table->uuid('conversation_id')->primary();
                $table->foreignUuid('user_id')->references('user_id')->on('users')->cascadeOnDelete();
                $table->foreignUuid('project_id')->nullable()->references('project_id')->on('assistant_projects')->nullOnDelete();
                $table->string('context', 20)->default('learner');
                $table->string('title', 160);
                $table->boolean('is_pinned')->default(false);
                $table->timestampTz('pinned_at')->nullable();
                $table->timestampTz('last_message_at')->useCurrent();
                $table->timestampTz('created_at')->useCurrent();
                $table->timestampTz('updated_at')->useCurrent();
                $table->index(['user_id', 'context', 'is_pinned', 'last_message_at']);
            });
        }

        if (! Schema::hasTable('assistant_messages')) {
            Schema::create('assistant_messages', function (Blueprint $table) {
                $table->uuid('message_id')->primary();
                $table->foreignUuid('conversation_id')->references('conversation_id')->on('assistant_conversations')->cascadeOnDelete();
                $table->string('role', 15);
                $table->text('content');
                $table->integer('token_count')->default(0);
                $table->boolean('guardrail_triggered')->default(false);
                $table->string('violation_type', 40)->nullable();
                $table->timestampTz('created_at')->useCurrent();
                $table->index(['conversation_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('assistant_messages');
        Schema::dropIfExists('assistant_conversations');
        Schema::dropIfExists('assistant_projects');
    }
};
