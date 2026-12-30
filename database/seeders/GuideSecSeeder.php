<?php

namespace Database\Seeders;

use App\Models\Assessment;
use App\Models\Badge;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class GuideSecSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Seed Demo Accounts (Learner, Instructor, Admin)
        User::firstOrCreate(
            ['email' => 'learner@guidesec.edu'],
            [
                'full_name' => 'Alya Learner',
                'password_hash' => Hash::make('password'),
                'role' => 'learner',
                'skill_level' => 'beginner',
            ]
        );

        User::firstOrCreate(
            ['email' => 'instructor@guidesec.edu'],
            [
                'full_name' => 'Dr. Bima Instructor',
                'password_hash' => Hash::make('password'),
                'role' => 'instructor',
                'skill_level' => 'advanced',
            ]
        );

        User::firstOrCreate(
            ['email' => 'admin@guidesec.edu'],
            [
                'full_name' => 'Citra Admin',
                'password_hash' => Hash::make('password'),
                'role' => 'admin',
                'skill_level' => 'advanced',
            ]
        );

        // 2. Seed Badges
        $badges = [
            [
                'criteria_code' => 'first_lesson_completed',
                'name' => 'First Steps in GuideSec',
                'description' => 'Completed your first cybersecurity lesson with Socratic guidance.',
            ],
            [
                'criteria_code' => 'independent_thinker',
                'name' => 'Independent Thinker',
                'description' => 'Completed a lesson while staying at Hint Level 1 or below.',
            ],
            [
                'criteria_code' => 'dual_team_explorer',
                'name' => 'Dual-Team Explorer',
                'description' => 'Enrolled in both a Red Team and a Blue Team track for balanced mastery.',
            ],
            [
                'criteria_code' => 'assessment_ace',
                'name' => 'Assessment Ace',
                'description' => 'Achieved 80% or higher on a scenario-based cybersecurity assessment.',
            ],
        ];

        foreach ($badges as $badge) {
            Badge::updateOrCreate(
                ['criteria_code' => $badge['criteria_code']],
                $badge
            );
        }

        // 3. Seed Red Team Track
        $redTrack = Track::firstOrCreate(
            ['title' => 'Offensive Security Fundamentals (Red Team)'],
            [
                'category' => 'red_team',
                'description' => 'Understand attacker methodology, reconnaissance principles, and OWASP Top 10 vulnerability mechanics through Socratic code audits and scenario analysis—without weaponized exploitation.',
                'is_published' => true,
            ]
        );

        $redModule = Module::firstOrCreate(
            ['track_id' => $redTrack->track_id, 'order_index' => 1],
            [
                'title' => 'OWASP Top 10: Injection & Input Trust Boundaries',
                'difficulty' => 'beginner',
                'learning_objectives' => 'Identify untrusted input flows, explain why string concatenation in queries causes SQL injection, and design parameterized query defenses.',
            ]
        );

        Lesson::firstOrCreate(
            ['module_id' => $redModule->module_id, 'order_index' => 1],
            [
                'title' => 'Code Audit: Tracing Untrusted Input in Login Queries',
                'lesson_type' => 'code_audit',
                'content_markdown' => <<<'MD'
## Scenario Overview
You are reviewing a legacy PHP authentication snippet submitted for an internal security audit.

```php
<?php
$email = $_POST['email'];
$password = $_POST['password'];

$sql = "SELECT user_id, role FROM users WHERE email = '" . $email . "' AND password = '" . $password . "'";
$result = $pdo->query($sql);
```

## Analytical Questions
1. Where does untrusted user input cross a trust boundary?
2. How does the database engine distinguish between **SQL syntax** and **user-supplied data** in the snippet above?
3. What structural change guarantees that user input is always treated strictly as data?
MD,
                'ai_hint_guidelines' => [
                    'level_1' => 'Look closely at how `$email` and `$password` enter the `$sql` string. Does the database receive them separately from the query structure?',
                    'level_2' => 'When user input is concatenated directly into a SQL string, special characters like quotes can alter the query logic. Research how Prepared Statements (parameterized queries) separate code from data.',
                    'level_3' => 'Step 1: Identify the untrusted sources (`$_POST`). Step 2: Trace them into string concatenation inside `$pdo->query()`. Step 3: Replace concatenation with `$pdo->prepare()` using placeholders (`?` or `:email`) and verify password hashes with `password_verify()` instead of comparing plaintext.',
                ],
            ]
        );

        Lesson::firstOrCreate(
            ['module_id' => $redModule->module_id, 'order_index' => 2],
            [
                'title' => 'Scenario Analysis: Passive Reconnaissance & Attack Surface',
                'lesson_type' => 'scenario_analysis',
                'content_markdown' => <<<'MD'
## Scenario Overview
An organization publishes verbose HTTP headers (`Server: Apache/2.4.49`, `X-Powered-By: PHP/7.4.3`) and leaves an unauthenticated `/api/debug/config` endpoint exposed on a staging subdomain.

## Analytical Questions
1. Why is information disclosure considered a force multiplier during reconnaissance?
2. Which specific details in this scenario help an adversary map the attack surface?
3. How should the engineering team reduce exposure before moving to production?
MD,
                'ai_hint_guidelines' => [
                    'level_1' => 'Think about what an attacker learns before ever sending a malicious request. Which clues reveal software versions or internal structure?',
                    'level_2' => 'Banner grabbing and exposed debug endpoints reduce attacker uncertainty. Consider the principle of least information and environment isolation.',
                    'level_3' => 'Step 1: List every exposed artifact (headers + debug route). Step 2: Map each artifact to a risk (version-specific CVE lookup, credential/config leakage). Step 3: Propose hardening controls (suppress server tokens, disable debug routes, restrict staging behind VPN/auth).',
                ],
            ]
        );

        Assessment::firstOrCreate(
            ['module_id' => $redModule->module_id, 'assessment_type' => 'mitigation_design'],
            [
                'question_prompt' => 'Explain why string-concatenated SQL queries are vulnerable to injection and design a defense-in-depth mitigation plan covering code, password storage, and database privileges.',
                'expected_criteria' => 'Must explain separation of SQL code and user data, use of parameterized queries / prepared statements, secure password hashing (bcrypt/argon2 + password_verify), input validation, and least-privilege database user permissions.',
                'max_score' => 100,
            ]
        );

        // 4. Seed Blue Team Track
        $blueTrack = Track::firstOrCreate(
            ['title' => 'Defensive Operations & Incident Response (Blue Team)'],
            [
                'category' => 'blue_team',
                'description' => 'Build practical defensive reasoning in log analysis, anomaly detection, incident triage, and containment strategies.',
                'is_published' => true,
            ]
        );

        $blueModule = Module::firstOrCreate(
            ['track_id' => $blueTrack->track_id, 'order_index' => 1],
            [
                'title' => 'Web Access Log Analysis & Brute-Force Triage',
                'difficulty' => 'beginner',
                'learning_objectives' => 'Interpret HTTP access logs, distinguish normal traffic from credential stuffing patterns, and design rate-limiting and alerting rules.',
            ]
        );

        Lesson::firstOrCreate(
            ['module_id' => $blueModule->module_id, 'order_index' => 1],
            [
                'title' => 'Log Review: Detecting Credential Stuffing in Nginx Logs',
                'lesson_type' => 'log_review',
                'content_markdown' => <<<'MD'
## Log Excerpt (`/var/log/nginx/access.log`)
```text
203.0.113.45 - - [30/Dec/2026:10:12:01 +0000] "POST /login HTTP/1.1" 401 512 "-" "python-requests/2.31"
203.0.113.45 - - [30/Dec/2026:10:12:02 +0000] "POST /login HTTP/1.1" 401 512 "-" "python-requests/2.31"
203.0.113.45 - - [30/Dec/2026:10:12:02 +0000] "POST /login HTTP/1.1" 401 512 "-" "python-requests/2.31"
203.0.113.45 - - [30/Dec/2026:10:12:03 +0000] "POST /login HTTP/1.1" 200 4820 "-" "python-requests/2.31"
203.0.113.45 - - [30/Dec/2026:10:12:05 +0000] "GET /admin/export HTTP/1.1" 200 94120 "-" "python-requests/2.31"
```

## Analytical Questions
1. Which three indicators in this log snippet strongly suggest automated unauthorized access?
2. What happened at `10:12:03` and why is the request at `10:12:05` critical?
3. What immediate containment and long-term preventive controls should a Blue Team analyst recommend?
MD,
                'ai_hint_guidelines' => [
                    'level_1' => 'Examine the timestamps, HTTP status codes (`401` vs `200`), and the User-Agent string. What sequence of events do they tell?',
                    'level_2' => 'Multiple rapid `401` responses followed by a `200` on `/login` from an automated client (`python-requests`) indicates a successful brute-force or credential-stuffing attempt, followed by data exfiltration.',
                    'level_3' => 'Step 1: Correlate IP `203.0.113.45`, automated User-Agent, and sub-second `POST /login` bursts. Step 2: Note the transition from `401` to `200` and immediate access to `/admin/export`. Step 3: Recommend containment (revoke sessions, reset compromised account, block IP) and prevention (rate limiting, MFA, SIEM alerting).',
                ],
            ]
        );

        Assessment::firstOrCreate(
            ['module_id' => $blueModule->module_id, 'assessment_type' => 'short_analysis'],
            [
                'question_prompt' => 'Given a burst of HTTP 401 responses on /login followed by a 200 and a large download from /admin/export, outline the incident timeline, immediate containment steps, and preventive controls.',
                'expected_criteria' => 'Must identify credential stuffing / brute force, successful compromise at the 200 login, potential data exfiltration at /admin/export, immediate containment (invalidate sessions, force password reset, block source IP), and preventive controls (rate limiting, MFA, anomaly alerting).',
                'max_score' => 100,
            ]
        );

        // 5. Seed Foundations Track
        $foundationsTrack = Track::firstOrCreate(
            ['title' => 'Cybersecurity Foundations (Dual-Track Core)'],
            [
                'category' => 'foundations',
                'description' => 'Master the CIA Triad, threat modeling, and ethical security principles that bridge Red Team offense and Blue Team defense.',
                'is_published' => true,
            ]
        );

        $foundationsModule = Module::firstOrCreate(
            ['track_id' => $foundationsTrack->track_id, 'order_index' => 1],
            [
                'title' => 'CIA Triad & Threat Modeling Essentials',
                'difficulty' => 'beginner',
                'learning_objectives' => 'Apply Confidentiality, Integrity, and Availability to real-world web architectures and classify threats using STRIDE.',
            ]
        );

        Lesson::firstOrCreate(
            ['module_id' => $foundationsModule->module_id, 'order_index' => 1],
            [
                'title' => 'Concept: Balancing Confidentiality, Integrity, and Availability',
                'lesson_type' => 'concept',
                'content_markdown' => <<<'MD'
## Core Concept
Every cybersecurity decision—whether offensive risk assessment or defensive architecture—maps back to the **CIA Triad**:

- **Confidentiality:** Ensuring sensitive data (like `GEMINI_API_KEY` or user credentials) is accessible only to authorized principals.
- **Integrity:** Ensuring data and audit logs (`guardrail_logs`, `chat_messages`) cannot be tampered with undetected.
- **Availability:** Ensuring legitimate learners can reliably access the platform despite spikes or abuse.

## Reflection Exercise
Consider an educational AI platform that accidentally ships its LLM API key in frontend JavaScript. Which pillar(s) of the CIA Triad are impacted, and how does server-side proxy mediation solve this?
MD,
                'ai_hint_guidelines' => [
                    'level_1' => 'Start with the exposed API key: who can read frontend JavaScript, and what happens if they abuse the key\'s quota?',
                    'level_2' => 'Exposing a secret breaks Confidentiality first, and quota exhaustion from unauthorized usage can then impact Availability. Server-side mediation keeps secrets off the client.',
                    'level_3' => 'Step 1: Confidentiality is breached because any browser user can extract the key. Step 2: Availability is threatened if attackers exhaust rate limits or billing quotas. Step 3: Move all LLM calls behind an authenticated backend proxy that reads the key from server environment variables.',
                ],
            ]
        );
    }
}
