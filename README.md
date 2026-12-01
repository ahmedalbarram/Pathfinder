# Pathfinder

A bilingual (English / Arabic) multi-track tech learning platform covering **30 career tracks** (Cybersecurity, Web Development, Data & AI, Cloud & DevOps, UI/UX Design, Mobile Development, Generative AI Engineering, Game Development, Software QA & Test Automation, Data Engineering, IT Support & Systems Administration, Network Engineering, Embedded Systems & IoT, Technical Product Management, Business Analysis, Digital Marketing, Graphic Design, Video Editing, Human Resources, Project Management, IT GRC, Database Administration, Technical Writing, 3D Modeling & Animation, Blockchain & Web3, MLOps & AI Infrastructure, Workflow & AI Automation, Robotics & ROS 2, AR/VR & Spatial Computing, and Solutions Engineering & Pre-Sales).

Learners get a dependency-aware roadmap, an adaptive weekly schedule, interactive practice labs, workplace simulations, phase quizzes, AI coaching, peer-reviewed portfolio projects, and community study rooms.

## Stack

Next.js 14 (App Router) · TypeScript (strict) · Tailwind CSS 3 · Zustand · Prisma · Auth.js v5 · Vitest

## Getting started

```bash
npm install
cp .env.example .env.local
npx prisma db push
npm run dev        # http://localhost:3000
npm test           # unit tests (roadmap, catalog integrity, validation, security)
npm run typecheck  # TypeScript strict check
npm run build
```

Requires Node.js 18.18 or newer.

## Key Features

- **Adaptive Roadmap Engine** (`lib/roadmap.ts`): Topological prerequisite ordering (`orderSkills`), weekly hour budgeting (`schedule`), and automatic rescheduling when learners fall behind.
- **Interactive Assessments**: Practice labs (`components/PracticeLab.tsx`), workplace simulations (`components/WorkSimulation.tsx`), phase quizzes (`components/QuizRunner.tsx`) with AI essay grading (`/api/quiz/grade`), and server-verified submission (`/api/assessments/submit`).
- **AI Learning Coach** (`/api/assistant`): Context-aware chat, voice-chat, and project review powered by Cloudflare Workers AI or local Ollama (`lib/ai-provider.ts`).
- **Community & Collaboration**:
  - **Study Rooms** (`/study/[domain]`): Track-gated chat, file/voice attachments (S3/R2 or DB fallback), SSE real-time push (`/api/study/[domain]/stream`), presence, and 1-on-1 WebRTC audio/video calls.
  - **Study Circles** (`/circles`): Group goals, shared tasks, study logs, and pinned resources.
  - **Peer Review** (`/peer-review`): Credit-gated project feedback with rubrics and moderation flags.
  - **Weekly Challenges** (`/challenges`) and **Public Portfolios** (`/portfolio/share/[slug]`).
- **Accounts & Security**: Email + password (bcrypt cost 12), Google & GitHub OAuth, email verification (`/verify-email`), password reset, and self-service password change / account deletion on `/profile`.
- **Admin Console & Content Studio** (`/admin`): Learner management, human project reviews, resource health/reports, peer-review moderation, and live `SkillContentOverride` editing synced to clients via `/api/catalog`.

## Production Deployment

- **PostgreSQL**: Run `npm run db:postgres` to switch `prisma/schema.prisma` to `postgresql`, set `DATABASE_URL`, and run `npx prisma db push` (use `npm run db:sqlite` to switch back for local SQLite).
- **Distributed Rate Limiting**: Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in `.env` (`lib/rate-limit.ts` falls back to in-memory locally).
- **Object Storage for Study Attachments**: Set `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` for Cloudflare R2 or AWS S3 (`lib/object-storage.ts`).
- **Resource Link Audit**: Run `npm run resources:check` to scan all catalog HTTPS links for 404/5xx/unreachable URLs.
