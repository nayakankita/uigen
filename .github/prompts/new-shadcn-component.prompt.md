---
description: "Scaffold a new shadcn/ui component following UIGen conventions. Use when adding a new primitive or composite component to src/components/ui/."
argument-hint: "component name and purpose"
agent: "agent"
---

Create a new shadcn/ui component for UIGen following the project's conventions.

**Component name / purpose**: $ARGUMENTS

## Requirements

1. **File location**: `src/components/ui/<component-name>.tsx`

2. **Pattern** — follow the existing style in [button.tsx](../../src/components/ui/button.tsx):
   - `"use client"` only if the component needs client-side interactivity
   - Import `cn` from `@/lib/utils` for className merging
   - Use `cva` + `VariantProps` from `class-variance-authority` when the component has style variants
   - Use `Slot` from `@radix-ui/react-slot` for polymorphic `asChild` support when appropriate
   - Use `React.ComponentProps<"element">` spread for native HTML prop forwarding
   - Export both the component function and any variant helper (e.g. `buttonVariants`)

3. **Naming**: Named export (not default), PascalCase component name.

4. **Tailwind**: Use Tailwind CSS v4 utility classes. Use CSS variables like `bg-primary`, `text-foreground`, `border-input` for theming — do not hardcode colors.

5. **Accessibility**: Include ARIA attributes where needed. Prefer Radix UI primitives from `@radix-ui/react-*` for interactive components (dialogs, popovers, tabs, etc.) — check existing usage in `src/components/ui/` first.

After creating the component, show an example of how to import and use it.
