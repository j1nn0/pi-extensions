import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface StartupConfig {
  readonly enabled: boolean;
  readonly warning?: string;
}

export function getConfigPath(agentDir: string): string {
  return resolve(agentDir, "extensions", "pi-auto-approve", "config.json");
}

export function readStartupConfig(path: string, read = readFileSync): StartupConfig {
  try {
    const value: unknown = JSON.parse(read(path, "utf8"));
    if (
      typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.keys(value).some((key) => key !== "autoApproveOnStart" && key !== "$schema") ||
      !("autoApproveOnStart" in value) || typeof value.autoApproveOnStart !== "boolean" ||
      ("$schema" in value && typeof value.$schema !== "string")
    ) {
      return { enabled: false, warning: `Invalid startup configuration: ${path} (expected autoApproveOnStart: boolean)` };
    }
    return { enabled: value.autoApproveOnStart };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      return { enabled: false };
    }
    return { enabled: false, warning: `Could not read startup configuration: ${path}` };
  }
}

// The cache survives Pi's isolated extension reloads and in-process SDK sessions.
// No project path or session entry participates in the startup decision.
const CACHE_KEY = Symbol.for("@j1nn0/pi-auto-approve:startup-config:v1");

function processCache(): Map<string, StartupConfig> {
  const globals = globalThis as Record<symbol, unknown>;
  const existing = globals[CACHE_KEY];
  if (existing instanceof Map) return existing as Map<string, StartupConfig>;
  const cache = new Map<string, StartupConfig>();
  globals[CACHE_KEY] = cache;
  return cache;
}

export function getStartupConfig(
  agentDir: string,
  cache = processCache(),
  load = readStartupConfig,
): StartupConfig {
  const path = getConfigPath(agentDir);
  const cached = cache.get(path);
  if (cached) return cached;
  const result = Object.freeze(load(path));
  cache.set(path, result);
  return result;
}
