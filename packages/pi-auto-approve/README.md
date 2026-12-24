# pi-auto-approve

[日本語](README.ja.md)

An opt-in startup preference for the native auto-approve mode in [`@gotgenes/pi-permission-system`](https://github.com/gotgenes/pi-packages/tree/main/packages/pi-permission-system). It is a companion, not a permission system or a sandbox.

## Prerequisites

- Pi CLI or an SDK host that loads global Pi packages (Pi 1.0.0+).
- The **original** `@gotgenes/pi-permission-system` package with the native `/permission-system:auto-approve on` command (45.x or later), installed globally through Pi's npm package manager.

After the companion is published:

```sh
pi install npm:@gotgenes/pi-permission-system
pi install npm:@j1nn0/pi-auto-approve
```

For a checkout of this repository, install the package directory instead:

```sh
pi install ./packages/pi-auto-approve
```

## Enable

Create `~/.pi/agent/extensions/pi-auto-approve/config.json` (relative to `PI_CODING_AGENT_DIR` when set):

```json
{
  "autoApproveOnStart": true
}
```

Restart Pi, or the SDK host process (e.g. pi-web). Missing, false, malformed, or unreadable configuration does not enable the mode. Only this global file is read. It is snapshotted on the first load in the process; edits, including enabling it, take effect only when that process restarts. New, resumed, forked and reloaded sessions apply the cached preference at their own startup.

The extension verifies the exact native command is available from the global npm package, then dispatches it via Pi's public command API. Pi does not send the command to the model when it resolves to the registered command. It does not use CLI flags, authorizer-chain links, or private APIs. Project/local installs, command conflicts, and alternative package sources are intentionally unsupported.

## Behavior and safety

- Own and forwarded asks: the upstream command enables both scopes.
- Explicit matching denies, earlier authorizer decisions, and self-protected requests remain governed by the upstream permission system. This does **not** enable unrestricted mode.
- The native status, command controls and audit attribution are unchanged: decisions report the native command setter, not a new configuration setter.
- `/permission-system:auto-approve off` turns it off for the current session; the companion does not turn it back on until another session starts from the cached preference.
- To disable persistently, set `autoApproveOnStart` to `false` or remove the config and restart the host process.
- Keep the companion config and installed extension protected from agent writes using the existing permission-system policy (e.g. explicit path denies covering the config file). A JSON setting is not an OS security boundary, and starting new processes can read changed files. The companion never modifies any policy automatically.
- Pi SDK hosts must provide the normal extension command dispatcher; a missing or ambiguous native command produces a warning without submitting a prompt. The companion does not grant approval itself. Actual forwarding eligibility and headless behavior are determined by the upstream package and host.

Motivation: [gotgenes/pi-packages#1157](https://github.com/gotgenes/pi-packages/issues/1157).

## License

MIT
