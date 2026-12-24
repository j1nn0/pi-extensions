# Contributor and agent guidance

- Never use `--unrestricted`, modify upstream permission rules, register an always-allow authorizer, or access private Pi internals.
- Keep startup disabled unless the global configuration is valid and explicitly true. Cache the startup decision per agent directory for the lifetime of the process, including reloads.
- Dispatch only the exact native command of the globally installed original npm package. Reject conflicts, project sources, and missing commands rather than sending text to the model.
- Do not re-enable during an active session after the operator switches auto-approval off.
- Run package checks, tests, and pack checks. Treat integration with a specific Pi and permission-system version as a separate verification from unit tests.
- Release through the matching CI workflow and npm Trusted Publishing only.
