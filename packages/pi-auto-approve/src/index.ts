import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { getStartupConfig, type StartupConfig } from "./config.ts";
import { dispatchStartupAutoApprove } from "./dispatch.ts";

const PREFIX = "[pi-auto-approve] ";

// Each extension runtime applies the cached process preference once per
// session generation. Do not re-enable after a human turns the mode off.
export function registerStartupAutoApprove(pi: ExtensionAPI, config: StartupConfig): void {
  let attempted = false;

  pi.on("session_start", (_event, ctx) => {
    if (attempted) return;
    attempted = true;
    dispatchStartupAutoApprove(config, pi, (message) => {
      if (ctx.hasUI) ctx.ui.notify(PREFIX + message, "warning");
      else console.warn(PREFIX + message);
    });
  });

  pi.on("session_shutdown", () => {
    attempted = false;
  });
}

export default function autoApproveExtension(pi: ExtensionAPI): void {
  registerStartupAutoApprove(pi, getStartupConfig(getAgentDir()));
}
