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

## [0.1.0] - 2026-12-30

### Added
- Initialized repository with GuideSec project proposal and database documentation in `README.md` (`d4ea649`).
- Added **API Key Management & Security** section to `README.md` (`0bd56f3`).

### Changed
- Updated `README.md` documentation (`1b126e7`).
