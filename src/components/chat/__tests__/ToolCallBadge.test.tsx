import { test, expect, afterEach, describe } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge, getToolDisplay, getBasename } from "../ToolCallBadge";
import type { ToolInvocation } from "ai";

afterEach(() => {
  cleanup();
});

// ─── getBasename ────────────────────────────────────────────────────────────

describe("getBasename", () => {
  test("extracts filename from nested path", () => {
    expect(getBasename("/src/components/Card.jsx")).toBe("Card.jsx");
  });

  test("extracts filename from windows path", () => {
    expect(getBasename("src\\components\\Card.jsx")).toBe("Card.jsx");
  });

  test("returns single segment unchanged", () => {
    expect(getBasename("App.tsx")).toBe("App.tsx");
  });

  test("handles trailing slash", () => {
    expect(getBasename("/src/components/")).toBe("components");
  });
});

// ─── getToolDisplay ─────────────────────────────────────────────────────────

describe("getToolDisplay — str_replace_editor", () => {
  test("create command", () => {
    const { label } = getToolDisplay("str_replace_editor", {
      command: "create",
      path: "/src/Card.jsx",
    });
    expect(label).toBe("Creating Card.jsx");
  });

  test("str_replace command", () => {
    const { label } = getToolDisplay("str_replace_editor", {
      command: "str_replace",
      path: "/src/App.tsx",
    });
    expect(label).toBe("Editing App.tsx");
  });

  test("insert command", () => {
    const { label } = getToolDisplay("str_replace_editor", {
      command: "insert",
      path: "/src/utils.ts",
    });
    expect(label).toBe("Editing utils.ts");
  });

  test("view command", () => {
    const { label } = getToolDisplay("str_replace_editor", {
      command: "view",
      path: "/src/index.ts",
    });
    expect(label).toBe("Reading index.ts");
  });

  test("unknown command falls back to working on", () => {
    const { label } = getToolDisplay("str_replace_editor", {
      command: "undo_edit",
      path: "/src/foo.ts",
    });
    expect(label).toBe("Updating foo.ts");
  });

  test("missing path uses project files fallback", () => {
    const { label } = getToolDisplay("str_replace_editor", { command: "create" });
    expect(label).toBe("Creating file");
  });

  test("unknown str_replace command without path uses project files fallback", () => {
    const { label } = getToolDisplay("str_replace_editor", { command: "undo_edit" });
    expect(label).toBe("Updating project files");
  });
});

describe("getToolDisplay — file_manager", () => {
  test("rename command shows old and new name", () => {
    const { label } = getToolDisplay("file_manager", {
      command: "rename",
      path: "/src/Old.jsx",
      new_path: "/src/New.jsx",
    });
    expect(label).toBe("Renaming Old.jsx → New.jsx");
  });

  test("rename with same basename omits arrow", () => {
    const { label } = getToolDisplay("file_manager", {
      command: "rename",
      path: "/src/components/Card.jsx",
      new_path: "/src/ui/Card.jsx",
    });
    // same basename — no arrow suffix
    expect(label).toBe("Renaming Card.jsx");
  });

  test("delete command", () => {
    const { label } = getToolDisplay("file_manager", {
      command: "delete",
      path: "/src/Temp.jsx",
    });
    expect(label).toBe("Deleting Temp.jsx");
  });
});

describe("getToolDisplay — unknown tool", () => {
  test("falls back to generic user-friendly label", () => {
    const { label } = getToolDisplay("some_custom_tool", {});
    expect(label).toBe("Running tool action");
  });
});

// ─── ToolCallBadge rendering ─────────────────────────────────────────────────

describe("ToolCallBadge", () => {
  function makeInvocation(
    overrides: Partial<ToolInvocation> & { toolName: string }
  ): ToolInvocation {
    return {
      toolCallId: "test-id",
      state: "call",
      args: {},
      ...overrides,
    } as ToolInvocation;
  }

  test("shows spinner while pending", () => {
    const invocation = makeInvocation({
      toolName: "str_replace_editor",
      state: "call",
      args: { command: "create", path: "/src/Card.jsx" },
    });
    render(<ToolCallBadge toolInvocation={invocation} />);
    expect(screen.getByText("Creating Card.jsx")).toBeDefined();
    // spinner is present (animate-spin class on the svg)
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).not.toBeNull();
  });

  test("shows file icon when done", () => {
    const invocation = makeInvocation({
      toolName: "str_replace_editor",
      state: "result",
      args: { command: "create", path: "/src/Card.jsx" },
    });
    render(<ToolCallBadge toolInvocation={invocation} />);
    expect(screen.getByText("Creating Card.jsx")).toBeDefined();
    // no spinner when done
    const spinner = document.querySelector("svg.animate-spin");
    expect(spinner).toBeNull();
  });

  test("renders edit label for str_replace command", () => {
    const invocation = makeInvocation({
      toolName: "str_replace_editor",
      state: "result",
      args: { command: "str_replace", path: "/src/App.tsx" },
    });
    render(<ToolCallBadge toolInvocation={invocation} />);
    expect(screen.getByText("Editing App.tsx")).toBeDefined();
  });

  test("renders delete label for file_manager delete", () => {
    const invocation = makeInvocation({
      toolName: "file_manager",
      state: "call",
      args: { command: "delete", path: "/src/Old.jsx" },
    });
    render(<ToolCallBadge toolInvocation={invocation} />);
    expect(screen.getByText("Deleting Old.jsx")).toBeDefined();
  });

  test("renders rename label for file_manager rename", () => {
    const invocation = makeInvocation({
      toolName: "file_manager",
      state: "result",
      args: { command: "rename", path: "/src/A.jsx", new_path: "/src/B.jsx" },
    });
    render(<ToolCallBadge toolInvocation={invocation} />);
    expect(screen.getByText("Renaming A.jsx → B.jsx")).toBeDefined();
  });
});
