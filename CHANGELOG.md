# Changelog

Notable changes to Dacre. Versions follow [Semantic Versioning](https://semver.org/) once releases start.

## 0.0.5

### Added

- Agents can restyle more of Dacre when you ask: the accent color, density, button style and chat width, as well as themes and light or dark mode. A notice names what changed, with **Undo**. **Customize** in the sidebar starts a thread for it.
- A new thread greets you with three starter prompts above the composer; picking one fills the composer.

### Changed

- A quieter layout. The app rail is gone: **New thread**, **Home** and **Customize** sit at the top of the sidebar, and **Settings**, pull requests, issues and Usage at the bottom.
- Threads are grouped under their projects by default. Turn it off in **Settings → General → Group threads by project**.
- A new thread shows a greeting with a compact project picker in place of the project list.

### Removed

- Brain and Mission Control. Existing Brain notes stay in the database but are no longer shown or given to agents.

### Fixed

- A project whose folder OpenCode can no longer open no longer fails every provider refresh; it gets no OpenCode commands or skills until the folder is back.

## 0.0.3

### Added

- Comment on a proposed plan before approving it: select part of the plan, choose **Cite in composer**, and add a comment. Each quote and comment reaches the agent, and selecting a quote returns to it in the plan.
- A `Proposed plan` scenario for the free `Replay (dev)` provider.

### Changed

- Includes T3 Code changes up to upstream commit `57b5c6d4db`, 1,288 commits, under Dacre's names and design. Among them: <!-- rename-scan: T3 input on purpose -->
  - Worktree layout commands run only after you approve them, and agents below Full access ask before a push runs repository hooks.
  - Warnings when the host is short on memory or disk or overloaded, and a machine load row in thread details.
  - Draw on an image before sending it, attach a folder on the desktop app, unlock password-protected previews, and preview Markdown files and Markdown code blocks in replies.
  - Select several side-panel tabs to close or move them together, and cycle terminals with a shortcut.
  - Jira Cloud and Jira Service Management issues, Gitea through `gt`, and HTTP quota sources for usage limits.
  - Deleting a thread removes its history, and database upgrades show their progress at startup.
  - A Polish translation (Dacre's own screens are still in English there).
  - Fixes across providers, orchestration, recovery, pull request review, file previews and the composer.
- Dacre no longer reads Antigravity usage limits from Google's internal APIs.

### Fixed

- A disabled item that explains why it is unavailable, such as a model or a filter, shows its tooltip again.
- Comment timestamps in pull requests and issues open where "Open links in" says.
- A long pull request or workflow search no longer ends in a broken emoji.

## 0.0.1 (unreleased)

The first version of Dacre, a fork of [T3 Code](https://github.com/pingdotgg/t3code). <!-- rename-scan: T3 input on purpose -->

### Added

- Agent modes: Ask, Plan, Agent, Architect, Debug, Review, Parallel, Performance, UI/UX, Research and 3D, from a picker in the composer. `mod+.` cycles them.
- `/plan`, `/build`, `/debug`, `/review`, `/research` and `/optimize` switch the mode from the composer. A provider's own command with the same name keeps working.
- Custom modes with your own instructions, under Settings > Threads.
- Mission Control: every agent that is running, waiting on you, or finished or stopped in the last day, with Stop. A waiting agent says what it needs, such as an approval, an answer or a plan review.
- Read-only modes enforced on the server through each provider's plan mode or sandbox.
- MCP servers in Settings: add or import a server once, test it, and every agent session that can take it gets its tools, in all projects or one. Tokens are stored as secrets, never in `settings.json`.
- Go to symbol in the command palette, and a `code_symbols` tool for agents, from a per-project index of TypeScript, JavaScript, Python, Go, Rust, Java and C#.
- Checks under each finished turn: whether tests, lint, type checks and builds passed, read from the exit codes of the commands the agent ran.
- Second opinion: another provider reviews a turn's changed files in Review mode, in a side chat.
- Revert one file of a turn from the Diff pane.
- Brain: a local memory of conventions, decisions and known issues, with its own page. Agents read it with `brain_search` and add to it with `brain_remember`.
- 3D model preview for GLB, glTF, OBJ, STL and FBX files.
- An app rail and a Home page with recent threads, projects and agent status.
- An OLED theme, seven accent colors and three interface densities, with the theme chosen during first-run setup.
- Short transitions for pages, tabs, messages and startup, all honoring reduced motion.

### Changed

- New name, icon and visual identity, with a neutral default palette that keeps text at WCAG AA or better.
- The server keeps its JavaScript in one byte per character, which halves resident script source (42.7 MB to 20.5 MB).
- The Windows server package no longer ships install-time patches or debug symbols.
- New threads start in Auto permissions instead of Full access.
- Includes T3 Code fixes up to upstream commit `90e6e3e69d8`. <!-- rename-scan: T3 input on purpose -->

### Removed

- Hosted services, accounts, release channels, store listings and the update feed that pointed at T3 Code. <!-- rename-scan: T3 input on purpose -->
- The iOS and Android apps, with their push relay and build tooling. Dacre runs on Windows, Linux and macOS, plus the web client.

### Fixed

- Threads on the app rail opens the thread list instead of closing it, and a collapsed thread list no longer shows through beside the rail.

- The installers explain when no release exists, and never suggest installing an npm package.
- On Linux, the desktop app no longer takes the `dacre` command name, and stale AppImage mounts leave `PATH`.
