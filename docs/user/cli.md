# CLI reference (`dacre`)

The `dacre` command runs and manages Dacre servers, background services, remote access, threads, workflows, and diagnostics. Run `dacre --help` or `dacre <command> --help` for full flags.

See [Install Dacre](./install.md#command-line) for installation (`curl -fsSL https://dacre.invalid/install.sh | sh`, `irm https://dacre.invalid/install.ps1 | iex`, or `npx dacre@latest`).

## Running and connecting

| Command                        | Description                                                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `dacre [path]` / `dacre start` | Start a foreground server and open the web app (optionally in a project directory).                                                 |
| `dacre serve`                  | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                        |
| `dacre app [path]`             | Open a directory as a project/thread in the running desktop app.                                                                    |
| `dacre up`                     | Interactive setup for remote access (Dacre Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `dacre connect`                | Manage Dacre Connect (`dacre connect`, `status`, `login`, `logout`, `link`, `unlink`).                                              |
| `dacre status`                 | Show how other devices can reach this host (`--json`).                                                                              |
| `dacre pair`                   | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                       |

## Background service and updates

| Command                             | Description                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dacre service`                     | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `dacre update [version]`            | Update `dacre` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                 |
| `dacre install` / `dacre uninstall` | Install or remove the `dacre` launcher and background service (keeps `~/.dacre/userdata`).                                                          |

## Threads, projects, and workflows

| Command          | Description                                                                                                                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dacre thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-dacre-thread). |
| `dacre project`  | Manage projects on the host (e.g. `dacre project add <path> --track <folder>`).                                                                                                                                  |
| `dacre workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                           |

## Environments, auth, themes, and policy

| Command             | Description                                                                                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dacre environment` | Link or manage peer environments (`dacre environment link <addr> --pairing-code <code> --access <mode>`, `--from <file>`).                                |
| `dacre auth`        | Manage pairing codes, sessions, and Dacre Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`). |
| `dacre theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                       |
| `dacre policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`).                 |

## Diagnostics and maintenance

| Command               | Description                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `dacre doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                       |
| `dacre browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `dacre trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `dacre triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Dacre triage playbook.                 |
| `dacre feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
