import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getConfigPath, getStartupConfig, readStartupConfig, type StartupConfig } from "../src/config.ts";

const directories: string[] = [];

function temporaryAgentDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "pi-auto-approve-"));
  directories.push(dir);
  return dir;
}

function configFile(agentDir: string, contents: string): string {
  const path = getConfigPath(agentDir);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents, "utf8");
  return path;
}

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("global startup configuration", () => {
  it("is disabled when the file is missing", () => {
    expect(readStartupConfig(getConfigPath(temporaryAgentDir()))).toEqual({ enabled: false });
  });

  it.each([true, false])("accepts the explicit boolean %s", (enabled) => {
    const path = configFile(temporaryAgentDir(), JSON.stringify({ autoApproveOnStart: enabled, $schema: "schema.json" }));
    expect(readStartupConfig(path)).toEqual({ enabled });
  });

  it.each([
    "{", "null", "[]", "true", "{}", '{"autoApproveOnStart":"true"}',
    '{"autoApproveOnStart":1}', '{"autoApproveOnStart":true,"unknown":true}',
    '{"autoApproveOnStart":true,"$schema":1}',
  ])("fails closed on malformed or invalid content: %s", (value) => {
    const result = readStartupConfig(configFile(temporaryAgentDir(), value));
    expect(result.enabled).toBe(false);
    expect(result.warning).toBeTruthy();
  });

  it("fails closed on I/O errors without logging file contents", () => {
    const path = getConfigPath(temporaryAgentDir());
    const read = (() => { throw Object.assign(new Error("sensitive data"), { code: "EACCES" }); }) as typeof import("node:fs").readFileSync;
    const result = readStartupConfig(path, read);
    expect(result.enabled).toBe(false);
    expect(result.warning).not.toContain("sensitive data");
  });

  it("takes one immutable snapshot per process and agent directory", () => {
    const dir = temporaryAgentDir();
    const cache = new Map<string, StartupConfig>();
    const path = configFile(dir, '{"autoApproveOnStart":true}');
    const load = vi.fn(readStartupConfig);
    const first = getStartupConfig(dir, cache, load);
    writeFileSync(path, '{"autoApproveOnStart":false}');
    expect(getStartupConfig(dir, cache, load)).toBe(first);
    expect(first.enabled).toBe(true);
    expect(Object.isFrozen(first)).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
    expect(getStartupConfig(dir, new Map(), load).enabled).toBe(false);
    expect(getStartupConfig(temporaryAgentDir(), cache, load).enabled).toBe(false);
  });

  it("does not activate when a missing file is created later in the same process", () => {
    const dir = temporaryAgentDir();
    const cache = new Map<string, StartupConfig>();
    expect(getStartupConfig(dir, cache).enabled).toBe(false);
    configFile(dir, '{"autoApproveOnStart":true}');
    expect(getStartupConfig(dir, cache).enabled).toBe(false);
  });

  it("does not read project-local configuration", () => {
    const globalDir = temporaryAgentDir();
    const projectDir = temporaryAgentDir();
    configFile(join(projectDir, ".pi"), '{"autoApproveOnStart":true}');
    expect(getStartupConfig(globalDir, new Map()).enabled).toBe(false);
  });
});
