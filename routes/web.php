<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AiMentorController;
use App\Http\Controllers\AssessmentController;
use App\Http\Controllers\BadgeController;
use App\Http\Controllers\DashboardAssistantController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InstructorController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\TrackController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Dashboard AI Assistant Workspace & Proxy (Rate-Limited, Role-Aware)
    Route::get('assistant/workspace', [DashboardAssistantController::class, 'workspace'])
        ->name('assistant.workspace');
    Route::post('assistant/chat', [DashboardAssistantController::class, 'send'])
        ->middleware('throttle:30,1')
        ->name('assistant.chat');
    Route::post('assistant/reset', [DashboardAssistantController::class, 'reset'])
        ->name('assistant.reset');

    Route::post('assistant/conversations', [DashboardAssistantController::class, 'createConversation'])
        ->name('assistant.conversations.store');
    Route::get('assistant/conversations/{conversation}', [DashboardAssistantController::class, 'showConversation'])
        ->name('assistant.conversations.show');
    Route::get('assistant/conversations/{conversation}/export-pdf', [DashboardAssistantController::class, 'exportPdf'])
        ->name('assistant.conversations.export-pdf');
    Route::patch('assistant/conversations/{conversation}/pin', [DashboardAssistantController::class, 'togglePin'])
        ->name('assistant.conversations.pin');
    Route::patch('assistant/conversations/{conversation}/move', [DashboardAssistantController::class, 'moveConversation'])
        ->name('assistant.conversations.move');
    Route::delete('assistant/conversations/{conversation}', [DashboardAssistantController::class, 'deleteConversation'])
        ->name('assistant.conversations.destroy');

    Route::post('assistant/projects', [DashboardAssistantController::class, 'storeProject'])
        ->name('assistant.projects.store');
    Route::patch('assistant/projects/{project}', [DashboardAssistantController::class, 'updateProject'])
        ->name('assistant.projects.update');
    Route::delete('assistant/projects/{project}', [DashboardAssistantController::class, 'deleteProject'])
        ->name('assistant.projects.destroy');

    // Tracks & Enrollments
    Route::get('tracks', [TrackController::class, 'index'])->name('tracks.index');
    Route::get('tracks/{track}', [TrackController::class, 'show'])->name('tracks.show');
    Route::post('tracks/{track}/enroll', [TrackController::class, 'enroll'])->name('tracks.enroll');

    // Lessons & Socratic AI Mentor Proxy (Rate-Limited)
    Route::get('lessons/{lesson}', [LessonController::class, 'show'])->name('lessons.show');
    Route::post('lessons/{lesson}/complete', [LessonController::class, 'complete'])->name('lessons.complete');
    Route::post('lessons/{lesson}/mentor/send', [AiMentorController::class, 'send'])
        ->middleware('throttle:30,1')
        ->name('lessons.mentor.send');
    Route::post('lessons/{lesson}/mentor/reset', [AiMentorController::class, 'resetSession'])
        ->name('lessons.mentor.reset');

    // Assessments
    Route::get('assessments/{assessment}', [AssessmentController::class, 'show'])->name('assessments.show');
    Route::post('assessments/{assessment}/submit', [AssessmentController::class, 'submit'])
        ->middleware('throttle:15,1')
        ->name('assessments.submit');

    // Badges
    Route::get('badges', [BadgeController::class, 'index'])->name('badges.index');

    // Instructor / Researcher Studio
    Route::middleware(['role:instructor,admin'])->prefix('instructor')->name('instructor.')->group(function () {
        Route::get('/', [InstructorController::class, 'index'])->name('index');
        Route::post('tracks', [InstructorController::class, 'storeTrack'])->name('tracks.store');
        Route::patch('tracks/{track}/publish', [InstructorController::class, 'togglePublish'])->name('tracks.publish');
        Route::post('tracks/{track}/modules', [InstructorController::class, 'storeModule'])->name('modules.store');
        Route::post('modules/{module}/lessons', [InstructorController::class, 'storeLesson'])->name('lessons.store');
        Route::post('modules/{module}/assessments', [InstructorController::class, 'storeAssessment'])->name('assessments.store');
    });

    // Administrator Console
    Route::middleware(['role:admin'])->prefix('admin')->name('admin.')->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('index');
        Route::patch('users/{user}', [AdminController::class, 'updateUser'])->name('users.update');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
