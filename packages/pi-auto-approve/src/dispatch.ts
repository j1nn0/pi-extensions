import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { StartupConfig } from "./config.ts";

export const COMMAND = "permission-system:auto-approve";
const UPSTREAM_SOURCE = "npm:@gotgenes/pi-permission-system";

export type DispatchHost = Pick<ExtensionAPI, "getCommands" | "sendUserMessage">;

// Only the globally installed original npm package is trusted to receive this
// command. A prompt template, project/local package, or ambiguous command does
// not qualify; never send a missing slash command as an LLM prompt.
export function dispatchStartupAutoApprove(
  config: StartupConfig,
  host: DispatchHost,
  warn: (message: string) => void,
): void {
  if (config.warning) warn(config.warning);
  if (!config.enabled) return;

  try {
    const candidates = host.getCommands().filter((command) => command.name === COMMAND);
    const command = candidates.length === 1 ? candidates[0] : undefined;
    const source = command?.sourceInfo;
    if (
      command?.source !== "extension" ||
      source?.scope !== "user" ||
      source.origin !== "package" ||
      !(source.source === UPSTREAM_SOURCE || source.source.startsWith(`${UPSTREAM_SOURCE}@`))
    ) {
      warn("Startup auto-approve not applied: the global @gotgenes/pi-permission-system npm command is missing or ambiguous.");
      return;
    }

    // Dispatch the native command, not an authorizer link. Its terminal
    // preserves explicit denies, preceding authorizers and self-protection.
    host.sendUserMessage(`/${COMMAND} on`, { expandPromptTemplates: true });
  } catch {
    warn("Startup auto-approve command could not be dispatched; existing permission settings were left unchanged by the companion.");
  }
}
