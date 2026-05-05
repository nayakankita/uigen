---
name: add-ai-tool
description: 'Add a new AI tool to the UIGen chat endpoint. Use when adding, modifying, or debugging tools available to the Claude AI in the streaming chat. Covers the VirtualFileSystem contract, tool registration in the route, and Zod schema patterns.'
argument-hint: 'tool name and description'
---

# Add AI Tool to UIGen Chat

## When to Use
- Adding a new capability the AI can invoke during component generation
- Modifying an existing `str_replace_editor` or `file_manager` tool
- Debugging why a tool is not being called or returning unexpected results

## Architecture

All tools operate on a `VirtualFileSystem` instance deserialized from the request payload in `src/app/api/chat/route.ts`. The VFS is **not** persisted until `onFinish` — tools mutate it in-memory during the stream.

| File | Purpose |
|------|---------|
| `src/lib/tools/str-replace.ts` | `str_replace_editor` — view/create/edit files in the VFS |
| `src/lib/tools/file-manager.ts` | `file_manager` — rename/delete files in the VFS |
| `src/lib/file-system.ts` | `VirtualFileSystem` class — all VFS methods |
| `src/app/api/chat/route.ts` | Registers tools in `streamText({ tools: { … } })` |

## Two Tool Patterns

**Pattern A — raw object** (used by `str_replace_editor`):
```ts
export const buildMyTool = (fileSystem: VirtualFileSystem) => ({
  id: "my_tool" as const,
  args: {},
  parameters: z.object({ /* Zod schema */ }),
  execute: async (args) => { /* return string or object */ },
});
```

**Pattern B — `tool()` helper** (used by `file_manager`):
```ts
import { tool } from "ai";
export function buildMyTool(fileSystem: VirtualFileSystem) {
  return tool({
    description: "…",
    parameters: z.object({ /* Zod schema */ }),
    execute: async (args) => { /* return string or object */ },
  });
}
```

Both patterns are equivalent. Prefer Pattern B for new tools — the `tool()` helper gives better TypeScript inference.

## Procedure

1. **Create** `src/lib/tools/<tool-name>.ts` following Pattern B above.
2. **Import and register** in `src/app/api/chat/route.ts`:
   ```ts
   import { buildMyTool } from "@/lib/tools/my-tool";
   // inside POST handler, add to streamText tools:
   tools: {
     str_replace_editor: buildStrReplaceTool(fileSystem),
     file_manager: buildFileManagerTool(fileSystem),
     my_tool: buildMyTool(fileSystem),   // ← add here
   }
   ```
3. **Test**: run `npm test` and add a test in `src/lib/tools/__tests__/` if the tool has non-trivial logic.

## Pitfalls

- Tools receive the VFS by closure — do **not** import or instantiate `VirtualFileSystem` inside the tool file.
- `execute` must be `async` even if synchronous; the AI SDK requires it.
- Tool names in the `tools` object key must match what the system prompt instructs Claude to call. Update `src/lib/prompts/generation.tsx` if adding a new tool.
- Mock provider (`MockLanguageModel`) ignores tools entirely — test with a real `ANTHROPIC_API_KEY`.
