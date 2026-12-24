import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { describe, expect, it, vi } from "vitest";
import { COMMAND, dispatchStartupAutoApprove } from "../src/dispatch.ts";
import { registerStartupAutoApprove } from "../src/index.ts";

type Command = ReturnType<ExtensionAPI["getCommands"]>[number];

function upstreamCommand(overrides: Partial<Command> = {}): Command {
  return {
    name: COMMAND,
    source: "extension",
    description: "Native auto-approve",
    sourceInfo: {
      path: "/agent/npm/node_modules/@gotgenes/pi-permission-system/src/index.ts",
      source: "npm:@gotgenes/pi-permission-system",
      scope: "user",
      origin: "package",
    },
    ...overrides,
  };
}

function host(commands: Command[]) {
  return { getCommands: vi.fn(() => commands), sendUserMessage: vi.fn() };
}

describe("native command dispatch", () => {
  it("dispatches the upstream command without an LLM or direct policy change", () => {
    const pi = host([upstreamCommand()]);
    const warn = vi.fn();
    dispatchStartupAutoApprove({ enabled: true }, pi, warn);
    expect(pi.sendUserMessage).toHaveBeenCalledExactlyOnceWith("/permission-system:auto-approve on", {
      expandPromptTemplates: true,
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("accepts the version-pinned upstream npm source", () => {
    const original = upstreamCommand();
    const pi = host([upstreamCommand({ sourceInfo: { ...original.sourceInfo, source: "npm:@gotgenes/pi-permission-system@58.0.0" } })]);
    dispatchStartupAutoApprove({ enabled: true }, pi, vi.fn());
    expect(pi.sendUserMessage).toHaveBeenCalledTimes(1);
  });

  it("does not inspect or dispatch commands while disabled", () => {
    const pi = host([upstreamCommand()]);
    const warn = vi.fn();
    dispatchStartupAutoApprove({ enabled: false, warning: "bad config" }, pi, warn);
    expect(pi.getCommands).not.toHaveBeenCalled();
    expect(pi.sendUserMessage).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith("bad config");
  });

  it.each([
    { commands: [] },
    { commands: [upstreamCommand(), upstreamCommand()] },
    { commands: [upstreamCommand({ name: COMMAND + ":1" })] },
    { commands: [upstreamCommand({ source: "prompt" })] },
    { commands: [upstreamCommand({ sourceInfo: { ...upstreamCommand().sourceInfo, scope: "project" } })] },
    { commands: [upstreamCommand({ sourceInfo: { ...upstreamCommand().sourceInfo, origin: "top-level" } })] },
    { commands: [upstreamCommand({ sourceInfo: { ...upstreamCommand().sourceInfo, source: "npm:@xzzpig/pi-permission-system" } })] },
    { commands: [upstreamCommand({ sourceInfo: { ...upstreamCommand().sourceInfo, source: "npm:@gotgenes/pi-permission-system-evil" } })] },
    { commands: [upstreamCommand({ sourceInfo: { ...upstreamCommand().sourceInfo, source: "/project/extension" } })] },
  ])("does not dispatch a missing, conflicting, or untrusted command: %j", ({ commands }) => {
    const pi = host(commands);
    const warn = vi.fn();
    dispatchStartupAutoApprove({ enabled: true }, pi, warn);
    expect(pi.sendUserMessage).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("does not fall back to another command when the host throws", () => {
    const pi = host([upstreamCommand()]);
    pi.sendUserMessage.mockImplementation(() => { throw new Error("dispatch failed"); });
    const warn = vi.fn();
    dispatchStartupAutoApprove({ enabled: true }, pi, warn);
    expect(pi.sendUserMessage).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("session lifecycle", () => {
  it("attempts once per generation and never re-enables in the middle of a session", () => {
    type Handler = (...args: unknown[]) => unknown;
    const handlers = new Map<string, Handler>();
    const pi = {
      ...host([upstreamCommand()]),
      on: vi.fn((event: string, handler: Handler) => { handlers.set(event, handler); }),
    };
    registerStartupAutoApprove(pi as unknown as ExtensionAPI, { enabled: true });
    const ctx = { hasUI: true, ui: { notify: vi.fn() } };
    handlers.get("session_start")?.({ reason: "startup" }, ctx);
    handlers.get("session_start")?.({ reason: "startup" }, ctx);
    expect(pi.sendUserMessage).toHaveBeenCalledTimes(1);
    handlers.get("session_shutdown")?.({ reason: "reload" }, ctx);
    handlers.get("session_start")?.({ reason: "reload" }, ctx);
    expect(pi.sendUserMessage).toHaveBeenCalledTimes(2);
  });

  it("leaves disabled sessions unchanged", () => {
    const handlers = new Map<string, (...args: unknown[]) => unknown>();
    const pi = {
      ...host([upstreamCommand()]),
      on: vi.fn((event: string, handler: (...args: unknown[]) => unknown) => { handlers.set(event, handler); }),
    };
    registerStartupAutoApprove(pi as unknown as ExtensionAPI, { enabled: false });
    handlers.get("session_start")?.({ reason: "startup" }, { hasUI: false });
    expect(pi.sendUserMessage).not.toHaveBeenCalled();
  });
});
