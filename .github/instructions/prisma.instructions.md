---
description: "Use when modifying the Prisma schema, adding models or fields, writing migrations, or querying the database. Covers UIGen-specific Prisma conventions."
applyTo: "prisma/**"
---

# Prisma Conventions

## After Schema Changes

Always run both commands in order:
```bash
npx prisma migrate dev   # creates migration + applies it
npx prisma generate      # regenerates client in src/generated/prisma
```

Never run `npx prisma db push` — use `migrate dev` to keep migration history.

## Import Path

Always import from the generated client, **not** `@prisma/client`:
```ts
import { prisma } from "@/lib/prisma";
import type { User, Project } from "@/generated/prisma";
```

## Singleton Pattern

The Prisma client is a singleton in `src/lib/prisma.ts` using `globalThis` to survive Next.js hot-reload. Do not create a new `PrismaClient()` instance anywhere else.

## Schema Notes

- `Project.userId` is **nullable** — anonymous (unauthenticated) projects are allowed.
- `Project.messages` and `Project.data` are JSON stored as `String` (SQLite has no native JSON type). Serialize with `JSON.stringify` / deserialize with `JSON.parse`.
- `Project.data` holds a serialized `VirtualFileSystem` — use `VirtualFileSystem.deserializeFromNodes()` to reconstruct it.
- `onDelete: Cascade` on `Project → User` means deleting a user removes all their projects.
