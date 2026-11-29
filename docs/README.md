# Dacre docs

Dacre supports Windows, Linux and macOS through its desktop app, plus the web client in a browser.
There are no iOS or Android apps.

## Using Dacre

- [Install Dacre](./user/install.md)
- [Welcome page](./user/welcome-page.md)
- [FAQ](./user/faq.md)
- [Messages and context](./user/composer.md)
- [Working with threads](./user/thread-sidebar.md)
- [Permission modes](./user/permission-modes.md)
- [Subagents and delegation](./user/subagents.md)
- [Terminal history](./user/terminal.md)
- [Diffs and workspace files](./user/diffs.md)
- [Source control](./user/source-control.md)
- [Project settings](./user/project-settings.md)
- [Project config (`dacre.json`)](./user/dacre-json.md)
- [Projects with several repositories](./user/multi-repo-projects.md)
- [Appearance and themes](./user/appearance.md)
- [Keyboard shortcuts](./user/keybindings.md)
- [Keyboard focus](./user/keyboard-focus.md)
- [Go to symbol](./user/symbol-search.md)
- [Voice input](./user/voice-input.md)
- [Text generation models](./user/text-generation.md)
- [Workflows](./user/workflows.md)
- [Prompt links](./user/prompt-links.md)
- [Activity log](./user/activity-log.md)
- [SnapShots](./user/snap-shot.md)
- [Visual replies](./user/html-renders.md)
- [Built-in browser](./user/browser.md)
- [Import browser sessions](./user/browser-import.md)
- [Use Dacre as your default browser](./user/default-browser.md)
- [Devices](./user/devices.md)
- [Usage and limits](./user/usage.md)
- [Secrets](./user/secrets.md) ([1Password service account](./user/secrets-1password-service-account.md) · [1Password Connect](./user/secrets-1password-connect.md))
- [Product usage data](./user/telemetry.md)
- [Remote access](./user/remote-access.md)
- [Guest links](./user/guest-links.md)
- [Dacre Connect troubleshooting](./user/dacre-connect-troubleshooting.md)
- [MCP servers](./user/mcp-servers.md)
- [Outside agents (MCP)](./user/outside-agents.md)
- [Running in the background](./user/background-service.md)
- [Updating Dacre](./user/updating.md)
- [Maintenance and diagnostics](./user/diagnostics.md)
- [CLI reference (`dacre`)](./user/cli.md)
- [Managed policy](./user/managed-policy.md)
- [V1 thread migration](./user/thread-migration.md)
- [Portable handoffs](./user/portable-handoffs.md)
- [Question attachments](./user/question-attachments.md)
- [Open source licenses](./user/open-source-licenses.md)
- Provider guides: [Codex](./user/providers-codex.md) · [Claude](./user/providers-claude.md) · [Cursor](./user/cursor.md) · [Grok Build](./user/providers-grok.md) · [OpenCode](./user/providers-opencode.md) · [Antigravity](./user/providers-antigravity.md) · [Kiro](./user/providers-kiro.md) · [Pi](./user/providers-pi.md) · [Muse Code](./user/providers-muse.md) · [fx](./user/providers-fx.md) · [ACP providers](./user/providers-acp.md)

---

## Working on Dacre

Start with the [development runbook](./operations/00_development.md) and
[contribution policy](../CONTRIBUTING.md).

Internal docs preserve architectural decisions, trust boundaries, conventions, and cross-cutting
traps that the source alone does not explain. Most code changes do not need an internal
documentation update. Follow the [documentation rules](../AGENTS.md#documentation) before adding
anything.

### Internals (in reading order)

- [00 · Glossary](./internals/00_glossary.md)
- [01 · Architecture](./internals/01_architecture.md)
- [02 · Effect services](./internals/02_effect-services.md)
- [03 · Providers](./internals/03_providers.md)
- [04 · Environment auth](./internals/04_environment-auth.md)
- [05 · Remote environments](./internals/05_remote.md)
- [06 · Dacre Connect](./internals/06_dacre-connect.md)
- [07 · Server updates](./internals/07_server-updates.md)
- [09 · Connection runtime](./internals/09_connection-runtime.md)
- [10 · Web UI](./internals/10_web-ui.md)
- [14 · Translating the UI (i18n)](./internals/14_i18n.md)
- [15 · Testing](./internals/15_testing.md)
- [16 · Performance regression checks](./internals/16_performance-regressions.md)
- [17 · Scripts](./internals/17_scripts.md)

### Runbooks

- [00 · Development and local builds](./operations/00_development.md)
- [01 · Dev container](./operations/01_devcontainer.md)
- [02 · Dacre Connect setup](./operations/02_connect-setup.md)
- [04 · Observability](./operations/04_observability.md)
- [05 · Relay observability](./operations/05_relay-observability.md)
