# Project Proposal & Database Documentation

---

## 1. Project Title

**GuideSec: A Socratic, Guide-Only Intelligent Tutoring System for Balanced Red Team and Blue Team Cybersecurity Education**

*(Prepared for presentation at the International Conference on Artificial Intelligence and Education — [ICAIE](https://www.icaie.org/) — and subsequent academic paper publication)*

---

## 2. Background

Cybersecurity education faces a critical pedagogical challenge: learners must master both theoretical security concepts and practical analytical reasoning across offensive (*Red Team*) and defensive (*Blue Team*) domains. Traditional learning platforms rely heavily on static reading materials or unguided Capture The Flag (CTF) challenges, where beginners frequently encounter cognitive overload and abandon tasks when they get stuck.

Conversely, the rapid adoption of general-purpose Generative AI chatbots has introduced a new pedagogical risk. When learners ask standard Large Language Models (LLMs) for help with cybersecurity exercises, the models often provide direct answers, complete exploit scripts, or ready-to-paste solutions. This undermines deep learning, encourages passive copy-pasting, and raises ethical concerns regarding the generation of actionable attack payloads.

In alignment with the core scope of the **International Conference on Artificial Intelligence and Education (ICAIE)**—specifically *Intelligent Learning Systems*, *Human-AI Interaction*, and *Ethical Deployment of AI in Education*—this project proposes **GuideSec**. Rather than executing actions or solving tasks on behalf of the learner, the system employs a strict **"Guide, Don't Execute"** pedagogical paradigm. The AI acts as a Socratic mentor that adapts to the learner's chosen specialization (Red Team, Blue Team, or both) and delivers tiered, context-aware guidance without bypassing the learner's own reasoning process.

---

## 3. System Description

**GuideSec** is a web-based Intelligent Tutoring System (ITS) dedicated to cybersecurity education, built without heavy virtualized lab/sandbox infrastructure. Instead, all learning activities center on **interactive, AI-guided conceptual lessons, scenario-based reasoning, log/code analysis exercises, and formative assessments**.

Key architectural and pedagogical characteristics include:
1. **Track-Based Curriculum:** Learners choose their preferred specialization—**Red Team** (e.g., vulnerability analysis, web exploitation concepts, reconnaissance methodology), **Blue Team** (e.g., log analysis, incident response, threat hunting, secure architecture), or a **Balanced Dual-Track** path.
2. **Socratic AI Mentor (Guide-Only Chatbot):** The chatbot maintains awareness of the learner's current module, lesson objectives, and progressive hint state. It provides:
   - *Level 1 (Nudge):* Open-ended Socratic questions to stimulate critical thinking.
   - *Level 2 (Conceptual/Tool Direction):* Explanations of underlying security principles or general command/tool syntax without target-specific solutions.
   - *Level 3 (Structured Breakdown):* Step-by-step analytical scaffolding that the learner must still interpret and complete.
3. **Pedagogical & Ethical Guardrail Engine:** A dedicated policy layer inspects user prompts and AI outputs to detect attempts to extract direct answers, request automated execution, or generate malicious payloads. Triggered events are logged in `guardrail_logs` for research evaluation and system auditing.
4. **Research-Ready Telemetry:** Every chat interaction, hint escalation, guardrail trigger, and assessment attempt is structured in a normalized relational database, enabling empirical analysis of Human-AI learning interactions for academic publication.

### 3.1. API Key Management & Security

To integrate with external Large Language Model (LLM) providers securely, **GuideSec** enforces strict API key governance:
- **Server-Side Isolation:** LLM provider API keys (e.g., `LLM_API_KEY`) are stored exclusively in server-side environment variables or a dedicated secrets manager. Keys are never hardcoded in source repositories, never exposed to frontend/client code, and never stored in plaintext inside the database.
- **Authenticated Proxy Mediation:** Learners do not call LLM endpoints directly. All chat requests pass through the backend **AI Mentor Service**, which authenticates the user session, applies rate limiting and pedagogical guardrails, and attaches the API key server-side.
- **Quota & Cost Monitoring:** Token consumption per request is recorded in `chat_messages.token_count` to track API key usage, prevent quota exhaustion, and support cost evaluation in research deployments.
- **Environment Scoping & Rotation:** Separate API keys are provisioned for development, staging, and production environments with least-privilege scopes and periodic key rotation.

---

## 4. Objectives

1. **Pedagogical Efficacy:** Design and implement an AI tutoring system that improves learners' independent problem-solving skills in cybersecurity using tiered Socratic guidance rather than direct answer generation.
2. **Balanced Domain Coverage:** Support personalized learning across both Red Team and Blue Team tracks based on user interest, ensuring learners understand both attack mechanics and defensive mitigations.
3. **Strict Non-Execution & Ethical Safety:** Enforce architectural and prompt-level guardrails ensuring the AI never executes commands, never reveals final checkpoint answers, and never outputs weaponized exploits.
4. **Empirical Research Foundation:** Provide a rigorously structured, 3NF-normalized relational database to capture fine-grained learning analytics (hint progression, guardrail triggers, and assessment outcomes) suitable for quantitative evaluation in an ICAIE conference paper.

---

## 5. User Scope

The system defines three primary user roles:

| Role | Description & Responsibilities |
| :--- | :--- |
| **Learner (`learner`)** | Primary end-user. Enrolls in Red Team, Blue Team, or balanced tracks; studies lessons; interacts with the AI Mentor for tiered guidance; completes scenario-based assessments; and earns badges. |
| **Instructor / Researcher (`instructor`)** | Curriculum designer and academic evaluator. Authors tracks, modules, lessons, and assessments; reviews anonymized `chat_messages` and `guardrail_logs` to evaluate pedagogical effectiveness and publish research findings. |
| **Administrator (`admin`)** | System maintainer. Manages user accounts, system-wide guardrail policies, and platform integrity. |

---

### 5.a. Entity List (Database Entities & Attributes)

All tables use PostgreSQL-compatible data types.

#### 1. `users`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | `PRIMARY KEY` | Unique identifier for each user account. |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Display name of the user. |
| `email` | `VARCHAR(255)` | `UNIQUE, NOT NULL` | User's email address used for authentication. |
| `password_hash` | `TEXT` | `NOT NULL` | Cryptographically hashed password. |
| `role` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'learner'` | Access role (`learner`, `instructor`, `admin`). |
| `skill_level` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'beginner'` | Self-assessed or initial proficiency (`beginner`, `intermediate`, `advanced`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the account was created. |

**Table Function:** Stores identity, authentication credentials, role permissions, and baseline proficiency for all learners, instructors, and administrators on the platform.

---

#### 2. `tracks`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `track_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a learning track. |
| `title` | `VARCHAR(150)` | `NOT NULL` | Name of the track (e.g., *Offensive Security Fundamentals*). |
| `category` | `VARCHAR(20)` | `NOT NULL` | Domain classification (`red_team`, `blue_team`, `foundations`). |
| `description` | `TEXT` | `NOT NULL` | Overview of track objectives and target outcomes. |
| `is_published` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Controls visibility of the track to learners. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the track was created. |

**Table Function:** Defines high-level cybersecurity learning paths, enabling learners to choose Red Team, Blue Team, or balanced foundational curricula based on their interests.

---

#### 3. `modules`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `module_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a curriculum module. |
| `track_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `tracks(track_id)` to group modules under a track. |
| `title` | `VARCHAR(150)` | `NOT NULL` | Title of the module (e.g., *OWASP Top 10: Injection Concepts*). |
| `difficulty` | `VARCHAR(20)` | `NOT NULL` | Difficulty tier (`beginner`, `intermediate`, `advanced`). |
| `order_index` | `INTEGER` | `NOT NULL` | Sequential position of the module within its track. |
| `learning_objectives` | `TEXT` | `NOT NULL` | Pedagogical goals used as context for the AI Mentor. |

**Table Function:** Organizes each track into ordered, thematic units of study with explicit difficulty levels and learning objectives.

---

#### 4. `lessons`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `lesson_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an individual lesson. |
| `module_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `modules(module_id)`. |
| `title` | `VARCHAR(150)` | `NOT NULL` | Title of the lesson or analytical scenario. |
| `content_markdown` | `TEXT` | `NOT NULL` | Instructional text, log snippets, or code samples for analysis. |
| `lesson_type` | `VARCHAR(30)` | `NOT NULL` | Format (`concept`, `scenario_analysis`, `log_review`, `code_audit`). |
| `ai_hint_guidelines` | `JSONB` | `NOT NULL` | Structured Level 1–3 hint prompts for the AI Mentor (excludes direct final answers). |
| `order_index` | `INTEGER` | `NOT NULL` | Sequential order of the lesson within the module. |

**Table Function:** Stores the core instructional content and structured Socratic hint metadata that the AI Mentor uses to guide learners without giving away direct solutions.

---

#### 5. `user_track_enrollments`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `enrollment_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an enrollment record. |
| `user_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `users(user_id)`. |
| `track_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `tracks(track_id)`. |
| `status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'active'` | Enrollment state (`active`, `completed`, `paused`). |
| `enrolled_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the learner selected the track. |

**Table Function:** Junction table linking learners to their chosen cybersecurity tracks, supporting simultaneous enrollment in both Red Team and Blue Team paths.

---

#### 6. `user_lesson_progress`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `progress_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a lesson progress record. |
| `user_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `users(user_id)`. |
| `lesson_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `lessons(lesson_id)`. |
| `status` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'not_started'` | Completion state (`not_started`, `in_progress`, `completed`). |
| `highest_hint_level` | `INTEGER` | `NOT NULL, DEFAULT 0` | Highest hint tier requested (`0` to `3`) for research analytics. |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when the lesson was completed. |

**Table Function:** Junction table tracking each learner's completion status and hint dependency per lesson, providing key metrics for evaluating independent learning.

---

#### 7. `chat_sessions`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `session_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an AI mentoring session. |
| `user_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `users(user_id)`. |
| `lesson_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `lessons(lesson_id)` to bind the conversation to lesson context. |
| `started_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the chat session began. |
| `ended_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when the session was closed or timed out. |

**Table Function:** Groups conversational turns between a learner and the AI Mentor into context-bound sessions tied to a specific lesson.

---

#### 8. `chat_messages`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `message_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a single message. |
| `session_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `chat_sessions(session_id)`. |
| `sender_type` | `VARCHAR(15)` | `NOT NULL` | Origin of message (`user` or `ai_mentor`). |
| `message_text` | `TEXT` | `NOT NULL` | Full text content of the prompt or Socratic response. |
| `hint_level_used` | `INTEGER` | `NULL` | Hint tier (`1`, `2`, `3`, or `NULL` if conceptual explanation). |
| `token_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Token usage recorded for performance and cost analysis. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the message was sent. |

**Table Function:** Persists the full dialogue history between the learner and the AI Mentor, enabling multi-turn Socratic reasoning and academic discourse analysis.

---

#### 9. `guardrail_logs`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `log_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a guardrail event. |
| `session_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `chat_sessions(session_id)`. |
| `message_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `chat_messages(message_id)` that triggered the rule. |
| `violation_type` | `VARCHAR(40)` | `NOT NULL` | Category (`direct_answer_request`, `execution_request`, `malicious_payload`, `prompt_injection`). |
| `action_taken` | `VARCHAR(30)` | `NOT NULL` | System response (`refused_and_redirected`, `filtered_output`). |
| `logged_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp of the guardrail interception. |

**Table Function:** Audits every instance where the AI Mentor's safety and pedagogical guardrails intercepted a disallowed request, supporting both security compliance and empirical research.

---

#### 10. `assessments`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `assessment_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an assessment item. |
| `module_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `modules(module_id)`. |
| `question_prompt` | `TEXT` | `NOT NULL` | Scenario or conceptual question presented to the learner. |
| `assessment_type` | `VARCHAR(25)` | `NOT NULL` | Format (`multiple_choice`, `short_analysis`, `mitigation_design`). |
| `expected_criteria` | `TEXT` | `NOT NULL` | Rubric or answer key used for grading (never exposed to the AI chat context). |
| `max_score` | `INTEGER` | `NOT NULL, DEFAULT 100` | Maximum achievable score for the assessment. |

**Table Function:** Defines conceptual and analytical checkpoints within each module to verify learner comprehension without requiring a live execution sandbox.

---

#### 11. `user_assessment_attempts`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `attempt_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an assessment submission. |
| `user_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `users(user_id)`. |
| `assessment_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `assessments(assessment_id)`. |
| `submitted_answer` | `TEXT` | `NOT NULL` | Learner's submitted response. |
| `score` | `INTEGER` | `NOT NULL` | Evaluated score achieved on this attempt. |
| `ai_feedback` | `TEXT` | `NULL` | Formative feedback explaining strengths and conceptual gaps. |
| `attempted_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp of submission. |

**Table Function:** Junction/transactional table recording learner submissions, scores, and formative AI feedback across assessment attempts.

---

#### 12. `badges`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `badge_id` | `UUID` | `PRIMARY KEY` | Unique identifier for an achievement badge. |
| `name` | `VARCHAR(80)` | `UNIQUE, NOT NULL` | Name of the badge (e.g., *Independent Thinker*, *Dual-Team Explorer*). |
| `description` | `TEXT` | `NOT NULL` | Criteria required to earn the badge. |
| `criteria_code` | `VARCHAR(50)` | `UNIQUE, NOT NULL` | Machine-readable rule identifier for automated awarding. |

**Table Function:** Stores gamification milestones designed to reward independent problem-solving and balanced Red/Blue Team exploration.

---

#### 13. `user_badges`
| Attribute | Data Type | Constraints | Function / Description |
| :--- | :--- | :--- | :--- |
| `user_badge_id` | `UUID` | `PRIMARY KEY` | Unique identifier for a user-badge award record. |
| `user_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `users(user_id)`. |
| `badge_id` | `UUID` | `NOT NULL, FOREIGN KEY` | References `badges(badge_id)`. |
| `awarded_at` | `TIMESTAMPTZ` | `NOT NULL, DEFAULT NOW()` | Timestamp when the badge was earned. |

**Table Function:** Junction table associating earned badges with learners in a many-to-many relationship.

---

## 6. Appendix A: Database Structure Documentation

### A.1. Complete PostgreSQL DDL Script

```sql
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'learner'
        CHECK (role IN ('learner', 'instructor', 'admin')),
    skill_level VARCHAR(20) NOT NULL DEFAULT 'beginner'
        CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tracks
CREATE TABLE tracks (
    track_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    category VARCHAR(20) NOT NULL
        CHECK (category IN ('red_team', 'blue_team', 'foundations')),
    description TEXT NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Modules
CREATE TABLE modules (
    module_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    track_id UUID NOT NULL REFERENCES tracks(track_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    difficulty VARCHAR(20) NOT NULL
        CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    order_index INTEGER NOT NULL,
    learning_objectives TEXT NOT NULL,
    UNIQUE (track_id, order_index)
);

-- 4. Lessons
CREATE TABLE lessons (
    lesson_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES modules(module_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    content_markdown TEXT NOT NULL,
    lesson_type VARCHAR(30) NOT NULL
        CHECK (lesson_type IN ('concept', 'scenario_analysis', 'log_review', 'code_audit')),
    ai_hint_guidelines JSONB NOT NULL,
    order_index INTEGER NOT NULL,
    UNIQUE (module_id, order_index)
);

-- 5. User Track Enrollments (Junction)
CREATE TABLE user_track_enrollments (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    track_id UUID NOT NULL REFERENCES tracks(track_id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'completed', 'paused')),
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, track_id)
);

-- 6. User Lesson Progress (Junction)
CREATE TABLE user_lesson_progress (
    progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(lesson_id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'not_started'
        CHECK (status IN ('not_started', 'in_progress', 'completed')),
    highest_hint_level INTEGER NOT NULL DEFAULT 0
        CHECK (highest_hint_level BETWEEN 0 AND 3),
    completed_at TIMESTAMPTZ NULL,
    UNIQUE (user_id, lesson_id)
);

-- 7. Chat Sessions
CREATE TABLE chat_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(lesson_id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ NULL
);

-- 8. Chat Messages
CREATE TABLE chat_messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
    sender_type VARCHAR(15) NOT NULL
        CHECK (sender_type IN ('user', 'ai_mentor')),
    message_text TEXT NOT NULL,
    hint_level_used INTEGER NULL
        CHECK (hint_level_used IS NULL OR hint_level_used BETWEEN 1 AND 3),
    token_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Guardrail Logs
CREATE TABLE guardrail_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
    message_id UUID NOT NULL REFERENCES chat_messages(message_id) ON DELETE CASCADE,
    violation_type VARCHAR(40) NOT NULL
        CHECK (violation_type IN ('direct_answer_request', 'execution_request', 'malicious_payload', 'prompt_injection')),
    action_taken VARCHAR(30) NOT NULL
        CHECK (action_taken IN ('refused_and_redirected', 'filtered_output')),
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Assessments
CREATE TABLE assessments (
    assessment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES modules(module_id) ON DELETE CASCADE,
    question_prompt TEXT NOT NULL,
    assessment_type VARCHAR(25) NOT NULL
        CHECK (assessment_type IN ('multiple_choice', 'short_analysis', 'mitigation_design')),
    expected_criteria TEXT NOT NULL,
    max_score INTEGER NOT NULL DEFAULT 100
);

-- 11. User Assessment Attempts (Junction/Transactional)
CREATE TABLE user_assessment_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    assessment_id UUID NOT NULL REFERENCES assessments(assessment_id) ON DELETE CASCADE,
    submitted_answer TEXT NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    ai_feedback TEXT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Badges
CREATE TABLE badges (
    badge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(80) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    criteria_code VARCHAR(50) UNIQUE NOT NULL
);

-- 13. User Badges (Junction)
CREATE TABLE user_badges (
    user_badge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badges(badge_id) ON DELETE CASCADE,
    awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, badge_id)
);

-- Recommended Performance Indexes
CREATE INDEX idx_chat_messages_session_created ON chat_messages(session_id, created_at);
CREATE INDEX idx_guardrail_logs_violation ON guardrail_logs(violation_type, logged_at);
CREATE INDEX idx_user_lesson_progress_user ON user_lesson_progress(user_id, status);
```

---

## 7. Appendix B: Relations and Cardinality Documentation

### B.1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ user_track_enrollments : "enrolls in"
    tracks ||--o{ user_track_enrollments : "has enrolled"
    tracks ||--o{ modules : "contains"
    modules ||--o{ lessons : "contains"
    modules ||--o{ assessments : "evaluates"
    users ||--o{ user_lesson_progress : "tracks"
    lessons ||--o{ user_lesson_progress : "tracked by"
    users ||--o{ chat_sessions : "initiates"
    lessons ||--o{ chat_sessions : "contextualizes"
    chat_sessions ||--o{ chat_messages : "contains"
    chat_sessions ||--o{ guardrail_logs : "records"
    chat_messages ||--o{ guardrail_logs : "triggers"
    users ||--o{ user_assessment_attempts : "submits"
    assessments ||--o{ user_assessment_attempts : "attempted in"
    users ||--o{ user_badges : "earns"
    badges ||--o{ user_badges : "awarded to"
```

### B.2. List of Relationships & Cardinality

| Parent Entity | Cardinality | Child Entity | Relationship Description |
| :--- | :---: | :--- | :--- |
| `tracks` | `1 : N` | `modules` | One learning track contains multiple ordered modules. |
| `modules` | `1 : N` | `lessons` | One module contains multiple sequential lessons. |
| `modules` | `1 : N` | `assessments` | One module has one or more conceptual/scenario assessments. |
| `users` | `1 : N` | `chat_sessions` | One learner can initiate multiple AI mentoring sessions. |
| `lessons` | `1 : N` | `chat_sessions` | One lesson can serve as the context for multiple chat sessions. |
| `chat_sessions` | `1 : N` | `chat_messages` | One chat session contains many ordered messages. |
| `chat_sessions` | `1 : N` | `guardrail_logs` | One chat session may trigger zero or more guardrail events. |
| `chat_messages` | `1 : N` | `guardrail_logs` | One specific message can trigger one or more guardrail classifications. |
| `users` | `M : N` | `tracks` | Learners can enroll in multiple tracks (Red/Blue Team); tracks have many learners (via `user_track_enrollments`). |
| `users` | `M : N` | `lessons` | Learners track progress across many lessons (via `user_lesson_progress`). |
| `users` | `M : N` | `assessments` | Learners can attempt multiple assessments multiple times (via `user_assessment_attempts`). |
| `users` | `M : N` | `badges` | Learners can earn multiple badges; each badge can be earned by many learners (via `user_badges`). |

### B.3. List of Foreign Key Constraints

| Table | Foreign Key Column | Referenced Table & Column | On Delete Action | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `modules` | `track_id` | `tracks(track_id)` | `CASCADE` | Ensures modules cannot exist without a parent track. |
| `lessons` | `module_id` | `modules(module_id)` | `CASCADE` | Ensures lessons belong to a valid module. |
| `user_track_enrollments` | `user_id` | `users(user_id)` | `CASCADE` | Cleans up enrollment records if a user is deleted. |
| `user_track_enrollments` | `track_id` | `tracks(track_id)` | `CASCADE` | Cleans up enrollments if a track is removed. |
| `user_lesson_progress` | `user_id` | `users(user_id)` | `CASCADE` | Ties progress strictly to an existing user. |
| `user_lesson_progress` | `lesson_id` | `lessons(lesson_id)` | `CASCADE` | Ties progress strictly to an existing lesson. |
| `chat_sessions` | `user_id` | `users(user_id)` | `CASCADE` | Links every AI session to its initiating learner. |
| `chat_sessions` | `lesson_id` | `lessons(lesson_id)` | `CASCADE` | Guarantees every AI session has a valid curriculum context. |
| `chat_messages` | `session_id` | `chat_sessions(session_id)` | `CASCADE` | Ensures messages belong to an active/archived session. |
| `guardrail_logs` | `session_id` | `chat_sessions(session_id)` | `CASCADE` | Links guardrail audit events to the parent session. |
| `guardrail_logs` | `message_id` | `chat_messages(message_id)` | `CASCADE` | Identifies the exact message that triggered the guardrail. |
| `assessments` | `module_id` | `modules(module_id)` | `CASCADE` | Links assessments to their parent module. |
| `user_assessment_attempts` | `user_id` | `users(user_id)` | `CASCADE` | Links submission attempts to the learner. |
| `user_assessment_attempts` | `assessment_id` | `assessments(assessment_id)` | `CASCADE` | Links submission attempts to the specific assessment. |
| `user_badges` | `user_id` | `users(user_id)` | `CASCADE` | Links awarded badges to the learner. |
| `user_badges` | `badge_id` | `badges(badge_id)` | `CASCADE` | Links awarded records to the badge definition. |

### B.4. Junction Tables Summary

1. **`user_track_enrollments`** — Resolves the `M:N` relationship between `users` and `tracks`. Enforces `UNIQUE (user_id, track_id)` to prevent duplicate enrollments while allowing a learner to select both Red Team and Blue Team tracks.
2. **`user_lesson_progress`** — Resolves the `M:N` relationship between `users` and `lessons`. Enforces `UNIQUE (user_id, lesson_id)` and stores `highest_hint_level` for pedagogical telemetry.
3. **`user_assessment_attempts`** — Resolves the `M:N` relationship between `users` and `assessments`. Intentionally omits a `UNIQUE (user_id, assessment_id)` constraint so learners can make multiple attempts for formative learning.
4. **`user_badges`** — Resolves the `M:N` relationship between `users` and `badges`. Enforces `UNIQUE (user_id, badge_id)` so each achievement badge is awarded at most once per user.

---

## 8. Validation Report

### 8.1. Database Normalization Verification (1NF – 3NF)
- **First Normal Form (1NF):** Passed. All tables have atomic primary keys (`UUID`), no repeating groups, and single-valued columns (with `ai_hint_guidelines` intentionally encapsulated as structured `JSONB` metadata for LLM prompt injection).
- **Second Normal Form (2NF):** Passed. All tables use single-column surrogate primary keys (`UUID`), eliminating partial dependencies on composite keys. Composite uniqueness is enforced separately via `UNIQUE` constraints where required.
- **Third Normal Form (3NF):** Passed. Non-key attributes depend solely on their table's primary key. For example, track metadata resides strictly in `tracks` rather than being duplicated in `modules` or `user_track_enrollments`.

### 8.2. Referential Integrity & Constraint Validation
- All 16 foreign key relationships are explicitly constrained with `ON DELETE CASCADE` to prevent orphaned records.
- Domain integrity is enforced via `CHECK` constraints on categorical columns (`role`, `category`, `difficulty`, `lesson_type`, `highest_hint_level`, `violation_type`, `action_taken`).
- Sequential integrity of curriculum content is protected by `UNIQUE (track_id, order_index)` in `modules` and `UNIQUE (module_id, order_index)` in `lessons`.

### 8.3. Pedagogical & Ethical Guardrail Validation
- **Non-Execution Guarantee:** The database schema contains **no** tables or fields for container orchestration, shell execution, or target network credentials, confirming by design that the system operates purely as an AI-guided educational tutor.
- **Answer-Leak Prevention:** Assessment rubrics (`assessments.expected_criteria`) are isolated from `lessons.ai_hint_guidelines`, ensuring the AI Mentor service can retrieve tiered Socratic hints without exposing final grading keys to the chat context.
- **Auditability:** `guardrail_logs` captures every `direct_answer_request`, `execution_request`, `malicious_payload`, and `prompt_injection` event, providing verifiable empirical data for ICAIE paper evaluation.

### 8.4. Alignment with ICAIE Conference Scope
The proposed system and database design directly address key **ICAIE** themes:
- *Generative AI & Intelligent Tutoring Systems* (Socratic tiered-hint architecture).
- *Human-AI Interaction* (structured multi-turn dialogue telemetry in `chat_sessions` & `chat_messages`).
- *Ethical Deployment of AI in Education* (auditable non-execution and anti-cheating guardrails in `guardrail_logs`).
