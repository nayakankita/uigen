# UIGen — Agent Instructions

AI-powered React component generator: users describe UI in chat → Claude writes files into a **virtual filesystem** → live preview renders via Babel standalone.

## Commands

```bash
npm run dev        # Next.js dev server (Turbopack) — http://localhost:3000
npm run build      # Production build
npm test           # Vitest (watch mode)
npm run lint       # ESLint via Next.js
npm run setup      # First-time: install + prisma generate + migrate
npm run db:reset   # Reset SQLite DB (destructive)
```

> **Never run `npm audit fix`** — dependencies are version-pinned. Bumping them breaks the app.

## Architecture

| Layer | Details |
|-------|---------|
| Framework | Next.js 15 App Router, React 19, TypeScript strict |
| AI | Vercel AI SDK + `@ai-sdk/anthropic` (`claude-haiku-4-5`); falls back to `MockLanguageModel` when `ANTHROPIC_API_KEY` is absent/placeholder |
| Auth | Custom JWT (HS256 via `jose`), `bcrypt` passwords, httpOnly `auth-token` cookie (7-day) — **no NextAuth/Clerk** |
| DB | Prisma 6 + SQLite (`prisma/dev.db`); client generated to `src/generated/prisma` |
| Preview | Babel Standalone transforms JSX client-side; Monaco Editor for in-app editing |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix UI primitives in `src/components/ui/`) |

## Key Files

- `src/app/api/chat/route.ts` — streaming AI endpoint; tools: `str_replace_editor`, `file_manager`
- `src/lib/auth.ts` — JWT helpers: `createSession`, `getSession`, `deleteSession`, `verifySession`
- `src/lib/file-system.ts` — `VirtualFileSystem` class (serialized as JSON in `Project.data`)
- `src/lib/tools/` — AI tool implementations operating on `VirtualFileSystem`
- `src/actions/index.ts` — Server Actions for `signUp`, `signIn`, `signOut`
- `src/lib/prisma.ts` — Prisma singleton (uses `globalThis` to survive hot-reload)
- `prisma/schema.prisma` — `User` + `Project` models; `Project.userId` is nullable (anonymous projects)

## Conventions

**File structure**: Domain-grouped under `src/components/` (auth, chat, editor, preview, ui). Tests co-located in `__tests__/` subdirectories as `ComponentName.test.tsx`.

**Path alias**: `@/` → `src/` everywhere (tsconfig bundler resolution).

**Server Actions**: All in `src/actions/`, marked `"use server"`, return typed result objects.

**Prisma**: After schema changes run `npx prisma migrate dev` then `npx prisma generate`. Import from `src/generated/prisma`, not `@prisma/client`.

**Tests**: Vitest + `@testing-library/react` + jsdom. Run a single file: `npx vitest run src/path/to/file.test.tsx`.

## Environment

Required env var: `ANTHROPIC_API_KEY` — if missing or set to the placeholder `your-api-key-here`, the app uses the mock provider (returns canned components).

`node-compat.cjs` is auto-loaded in `next.config.ts` as a Node 25+ Web Storage shim — do not remove it.
