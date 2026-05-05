"use client";

import { Loader2, FilePlus, FilePen, FileSearch, Trash2, ArrowRightLeft, Wrench } from "lucide-react";
import type { ToolInvocation } from "ai";

function getBasename(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

function getToolDisplay(
  toolName: string,
  args: Record<string, unknown>
): { label: string; Icon: React.ElementType } {
  const path = typeof args?.path === "string" ? args.path : null;
  const filename = path ? getBasename(path) : null;

  if (toolName === "str_replace_editor") {
    const command = args?.command as string | undefined;
    switch (command) {
      case "create":
        return {
          label: `Creating ${filename ?? "file"}`,
          Icon: FilePlus,
        };
      case "str_replace":
      case "insert":
        return {
          label: `Editing ${filename ?? "file"}`,
          Icon: FilePen,
        };
      case "view":
        return {
          label: `Reading ${filename ?? "file"}`,
          Icon: FileSearch,
        };
      default:
        return {
          label: filename ? `Updating ${filename}` : "Updating project files",
          Icon: FilePen,
        };
    }
  }

  if (toolName === "file_manager") {
    const command = args?.command as string | undefined;
    switch (command) {
      case "rename": {
        const newPath = typeof args?.new_path === "string" ? args.new_path : null;
        const newName = newPath ? getBasename(newPath) : filename;
        return {
          label: `Renaming ${filename ?? "file"}${newName && newName !== filename ? ` → ${newName}` : ""}`,
          Icon: ArrowRightLeft,
        };
      }
      case "delete":
        return {
          label: `Deleting ${filename ?? "file"}`,
          Icon: Trash2,
        };
      default:
        return {
          label: filename ? `Managing ${filename}` : "Managing project files",
          Icon: Wrench,
        };
    }
  }

  return { label: "Running tool action", Icon: Wrench };
}

interface ToolCallBadgeProps {
  toolInvocation: ToolInvocation;
}

export function ToolCallBadge({ toolInvocation }: ToolCallBadgeProps) {
  const done = toolInvocation.state === "result";
  const { label, Icon } = getToolDisplay(
    toolInvocation.toolName,
    (toolInvocation.args ?? {}) as Record<string, unknown>
  );

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs border border-neutral-200">
      {done ? (
        <Icon className="w-3 h-3 text-emerald-500 flex-shrink-0" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600 flex-shrink-0" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}

export { getToolDisplay, getBasename };
