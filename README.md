# ABC Fitness India Intern Hiring 2026

A production-ready MVP for software developer intern hiring: candidate intake, Round 1 MCQ screening, Round 2 panel evaluation, final panel discussion, ranking, shortlisting, and hiring-status tracking.

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, and **SQLite** for local development.

---

## Quickstart

```bash
# 1. Install dependencies (this also generates the Prisma client)
npm install

# 2. Push the schema and seed sample data (admin, evaluators, candidates, 4 question sets)
npm run db:reset

# 3. Run the dev server
npm run dev
```

The app boots at <http://localhost:3000>.

### Seeded login credentials

| Role        | Email                  | Password         |
| ----------- | ---------------------- | ---------------- |
| Admin       | `admin@example.com`    | `Password123!`   |
| Tech IC     | `tech@example.com`     | `Password123!`   |
| Manager     | `manager@example.com`  | `Password123!`   |
| Final Panel | `panel@example.com`    | `Password123!`   |
| Candidate   | `aarav@example.com`    | `Password123!`   |

A handful of additional candidates are seeded across every workflow stage so the dashboards have real data to show.

---

## Environment

`.env` is already populated for local development:

```bash
DATABASE_URL="file:./dev.db"
SESSION_SECRET="..."  # at least 32 chars; required by iron-session
```

For production, swap to PostgreSQL by editing `prisma/schema.prisma`’s `datasource` and providing `DATABASE_URL`.

---

## What was built

### 1. Authentication & roles
- `iron-session` cookie-based sessions, `bcryptjs`-hashed passwords.
- Three roles: **Admin**, **Evaluator**, **Candidate**.
- `requireAdmin` / `requireEvaluator` / `requireCandidate` server helpers gate every route.
- Sign-in (`/login`), self-service candidate registration (`/apply`), `/forbidden` for denied access.

### 2. Candidate application & dashboard
- Multi-section application form with resume upload (PDF/DOC, 5 MB cap) saved under `public/uploads/`.
- Profile editor and a status timeline (`/candidate`).
- Test runner page (`/candidate/test`) with timer, auto-submit, server-side score validation, and one-shot submission guard.

### 3. Round 1 — MCQ screening
- Question sets (4 seeded), each with categorised questions (CSE Fundamentals, AI/ML, DSA, Bar Raiser), difficulty, marks, options, correct answer, optional explanation.
- Admin CRUD at `/admin/question-sets`.
- Authoritative server-side scoring in `lib/scoring.ts` writes per-answer correctness, percentage, and category breakdown.
- Configurable cutoff (`round1CutoffPct`) and Top-N shortlist size (`shortlistTopN`) — both editable from the rankings page.

### 4. Rankings & shortlisting
- `/admin/rankings` shows a sortable, color-coded leaderboard.
- One-click action to shortlist Top-N (with optional auto-reject below cutoff).
- CSV exports for candidates, rankings, and final results under `/api/admin/export/*`.

### 5. Round 2 panel evaluation
- Rubric: DSA, Design Thinking, Resume/Project, Communication, Ownership, Collaboration, Learning Mindset, Team Fit (all 1–5 with comments).
- Recommendation: Strong Hire / Hire / Hold / No Hire + free-form notes.
- Evaluator role tag (Technical IC / Manager) stored per submission.

### 6. Final panel discussion
- Rubric: Company Awareness, Motivation, Brand Alignment, Professionalism, Communication Confidence, Final Suitability.
- Final decision: Hire / Hold / Reject + notes.

### 7. Status workflow
- Strict transitions enforced in `lib/workflow.ts` via `canTransition`. Both API and admin UI use `nextAllowed()` so the UI only ever offers valid moves.
- Every change writes to `CandidateStatusHistory` with actor, timestamp, and optional note.

### 8. Dashboards
- **Admin**: applicant total, per-stage counts, hiring funnel, leaderboard, and per-status breakdown (`/admin`).
- **Evaluator**: assigned candidates, pending vs completed evaluations, quick-jump to evaluation form (`/evaluator`).
- **Candidate**: status badge, Round 1 access, score reveal, status history (`/candidate`).

### 9. Guardrails
- Candidates never see correct-answer flags (server strips them in `/candidate/test`).
- Round 1 submission is single-shot: a `submittedAt` timestamp + the assigned-status check prevent re-submission.
- Evaluators are restricted to candidates they’re explicitly assigned to (Admin can override).
- All scoring and rank calculations happen server-side.
- Status changes go through `changeCandidateStatus`, which validates against `TRANSITIONS`.

---

## Database schema overview

| Model                        | Purpose                                                   |
| ---------------------------- | --------------------------------------------------------- |
| `User`                       | Admins, evaluators, candidates (RBAC by `role`)            |
| `CandidateProfile`           | Candidate intake fields, status, resume URL                |
| `QuestionSet`                | A Round 1 set (4 seeded), with name + duration             |
| `Question`                   | Categorised question with marks + difficulty               |
| `AnswerOption`               | MCQ options with `isCorrect` flag (admin-only)             |
| `CandidateTestAssignment`    | Maps a candidate to a question set, with started/submitted |
| `CandidateAnswer`            | Per-question selection, correctness, marks awarded         |
| `Round1Result`               | Final score, percentage, rank, pass/shortlist flags        |
| `EvaluationRound2`           | Round 2 rubric with 8 dimensions + recommendation          |
| `FinalPanelEvaluation`       | Final panel rubric with 6 dimensions + decision            |
| `EvaluatorAssignment`        | Which evaluator covers which candidate per round           |
| `CandidateStatusHistory`     | Audit log of status changes                                |
| `AppConfig`                  | Single-row settings (cutoff %, shortlist top-N)            |

See `prisma/schema.prisma` for the full schema.

---

## Main routes

### Public
- `/` — landing
- `/apply` — candidate application form
- `/login` — sign-in for all roles
- `/forbidden` — RBAC denial

### Admin (`/admin/*`)
- `/admin` — KPIs, funnel, leaderboard
- `/admin/candidates` — list + search/filter, links to detail view
- `/admin/candidates/[id]` — full candidate profile, status changer, test assignment, evaluator assignment, answer review
- `/admin/rankings` — sortable rankings, cutoff/Top-N controls, bulk shortlist
- `/admin/question-sets` — list + create
- `/admin/question-sets/[id]` — questions + options editor
- `/admin/users` — admins & evaluators with invite form
- `/admin/settings` — config + CSV exports

### Evaluator (`/evaluator/*`)
- `/evaluator` — pending vs completed
- `/evaluator/round-2` and `/evaluator/round-2/[candidateId]`
- `/evaluator/final-panel` and `/evaluator/final-panel/[candidateId]`

### Candidate (`/candidate/*`)
- `/candidate` — status, Round 1 access
- `/candidate/profile` — edit profile
- `/candidate/test` — Round 1 runner

### API (selected)
- `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/candidates/apply`, `PATCH /api/candidates/me`
- `POST /api/candidates/test/[id]/start`, `POST /api/candidates/test/[id]/submit`
- `POST /api/admin/candidates/[id]/status`
- `POST /api/admin/candidates/[id]/assign-test`
- `POST | DELETE /api/admin/candidates/[id]/evaluators`
- `POST /api/admin/question-sets`
- `POST /api/admin/questions`
- `POST /api/admin/questions/[id]/delete`
- `POST /api/admin/users`
- `PATCH /api/admin/config`
- `POST /api/admin/shortlist`
- `POST /api/evaluator/round-2`
- `POST /api/evaluator/final-panel`
- `GET /api/admin/export/{candidates,rankings,final-results}`

---

## Assumptions and TODOs

- **Auth**: passwords are bcrypt-hashed and sessions are encrypted via `iron-session`. Email verification, password reset, and OAuth are out of scope for the MVP.
- **Resume storage**: files are written to `public/uploads/` for local dev. In production this should be S3 or similar with signed URLs.
- **DB**: SQLite is used for local development; for production, switch the `datasource` provider to `postgresql`.
- **Per-question randomisation/order shuffling** in the test runner is currently deterministic (set order). Worth adding for anti-cheating in production.
- **Timer enforcement** is on the client. The server marks `startedAt` and `submittedAt`, but does not yet reject late submissions; that’s a quick follow-up.
- **Email notifications** (e.g. when status changes) are not wired up — TODO if SMTP credentials are available.
- **Concurrency on bulk shortlist**: runs sequentially through transactions; for large cohorts a single SQL pass can be added.
