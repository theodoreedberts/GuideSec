# Changelog

All notable changes to **GuideSec** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Installed **Laravel React Starter Kit** (`laravel/react-starter-kit` v1.0.1) with Laravel Framework `12.78.0`, PHP `8.4`, Inertia.js, Vite `6.1.1`, React, TypeScript, and Tailwind CSS.
- Configured initial `.env` with generated `APP_KEY` and ran initial SQLite database migrations (`users`, `cache`, `jobs`).
- Added Node dependencies (`npm install`) and verified production asset compilation (`npm run build`) and test suite (`php artisan test` — 26 passed, 63 assertions).
- Created `CHANGELOG.md` to track all project changes.
- Configured and verified PostgreSQL `19.0` connection (`pgsql`) to database `GuideSec` (`127.0.0.1:5432`) with 13 existing schema tables.
- Implemented all 13 UUID-based Eloquent models matching the PostgreSQL 3NF schema in `README.md` (`User`, `Track`, `Module`, `Lesson`, `UserTrackEnrollment`, `UserLessonProgress`, `ChatSession`, `ChatMessage`, `GuardrailLog`, `Assessment`, `UserAssessmentAttempt`, `Badge`, `UserBadge`) and updated authentication/profile flows for `user_id`, `full_name`, `password_hash`, `role`, and `skill_level`.
- Built server-side Google Gemini API integration (`GeminiClient`, `AiMentorService`, `AssessmentEvaluatorService`) with `GEMINI_API_KEY` isolation, token usage tracking (`chat_messages.token_count`), tiered Level 1–3 Socratic hint guidelines, and graceful curated fallback when `GEMINI_API_KEY` is unset.
- Built `GuardrailEngine` with pre-LLM prompt inspection (`direct_answer_request`, `execution_request`, `malicious_payload`, `prompt_injection`), post-LLM output filtering, and automatic audit persistence into `guardrail_logs`.
- Built `BadgeService`, role-based access middleware (`EnsureUserHasRole`), and full Inertia + React + TypeScript pages (`welcome`, `dashboard`, `tracks/index`, `tracks/show`, `lessons/show`, `assessments/show`, `badges/index`, `instructor/index`, `admin/index`).
- Seeded PostgreSQL `GuideSec` via `GuideSecSeeder` with demo accounts (`learner`, `instructor`, `admin`), Red Team / Blue Team / Foundations tracks, modules, lessons with Level 1–3 hints, assessments, and badges.
- Verified production Vite build (`npm run build`) and guardrail/rubric-isolation test suite (`php artisan test tests/Feature/GuideSecGuardrailTest.php` — 7 passed, 13 assertions).

### Changed
- Switched `.env` `APP_NAME` to `GuideSec`, `SESSION_DRIVER`/`CACHE_STORE` to `file`, and `QUEUE_CONNECTION` to `sync` to align cleanly with the 13-table PostgreSQL schema without requiring extra Laravel system tables.

### Fixed
- Updated default Gemini model from `gemini-2.5-flash` (HTTP 404 for new users) to `gemini-3.5-flash-lite` in `.env`, `config/services.php`, and `GeminiClient.php`.
- Aligned `database/migrations/0001_01_01_000000_create_users_table.php`, `UserFactory.php`, `NewPasswordController.php`, and Feature tests (`RegistrationTest`, `ProfileUpdateTest`, `PasswordUpdateTest`) with GuideSec's 13-table UUID schema (`user_id`, `full_name`, `password_hash`, `role`, `skill_level`) so GitHub Actions CI (`./vendor/bin/phpunit`) passes 100% (29 tests, 66 assertions).
- Fixed HTTP 419 CSRF mismatch in `lessons/show.tsx` when sending AI Mentor requests after Inertia login by prioritizing Laravel's refreshed `XSRF-TOKEN` cookie via the `X-XSRF-TOKEN` header.
- Unified Learner (`/dashboard`), Instructor (`/instructor`), and Administrator (`/admin`) dashboards under a single GuideSec design system (`#EDEBDD`, `#F2F0E4`, `#1B1717`, `#810100`, `#B30604`, `#00008B`, Montserrat typography, sharp rectangular geometry) with reusable `DashboardShell`, `DashboardAiAssistant`, and `dashboard-primitives` components.
- Integrated real server-side Gemini API Dashboard AI Assistant (`DashboardAssistantService`, `DashboardAssistantController`, `POST /assistant/chat`, `POST /assistant/reset`) reusing `GeminiClient` and `GuardrailEngine` with role-based context authorization, persistent desktop right panel, responsive mobile/tablet drawer, and automated feature tests (`DashboardAssistantTest`).

## [0.1.0] - 2026-12-30

### Added
- Initialized repository with GuideSec project proposal and database documentation in `README.md` (`d4ea649`).
- Added **API Key Management & Security** section to `README.md` (`0bd56f3`).

### Changed
- Updated `README.md` documentation (`1b126e7`).
