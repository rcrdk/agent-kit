# 🤖 Agent Kit

Shared **Cursor rules**, **slash commands**, and **skills** for rcrdk TypeScript / React projects. One git submodule keeps agent behavior consistent across repos — rules in `.mdc`, workflows as `/rcrdk-*` commands, and bundled skills symlinked into Cursor and Claude Code.

Used by [rcrdk/utils](https://github.com/rcrdk/utils) and app templates — vendored at `.agents/agent-kit` and wired into `.cursor/rules`, `.cursor/commands`, and `.cursor/skills` via `setup-agent-links`.

---

## What you get

| Layer | Format | Loaded by |
| ----- | ------ | --------- |
| **Rules** | `.mdc` with YAML front matter | Cursor, Claude Code (via symlinks) |
| **Commands** | `.md` slash commands | Cursor (`/rcrdk-*`) |
| **Skills** | `SKILL.md` per skill directory | Cursor, Claude Code (via symlinks) |

**Rules** cover TypeScript style, React patterns, testing, commits, security, docs upkeep, and [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp)–first discovery.

**Commands** automate commits, test fixes, rule reviews, codebase indexing, DX setup, and bootstrapping or refreshing agent-kit in consumer repos.

**Skills** bundle behavioral guidelines (e.g. [Karpathy Guidelines](skills/karpathy-guidelines/SKILL.md)) and symlink alongside optional skill submodules.

---

## Quick start

### 1. Add submodule

```bash
git submodule add git@github.com:rcrdk/agent-kit.git .agents/agent-kit
```

Or HTTPS:

```bash
git submodule add https://github.com/rcrdk/agent-kit.git .agents/agent-kit
```

Clone with submodules:

```bash
git clone --recurse-submodules <your-repo-url>
```

### 2. Link into Cursor / Claude

Your repo’s `setup-agent-links.mjs` merges agent-kit into local paths (example from [rcrdk/utils](https://github.com/rcrdk/utils)):

```bash
pnpm setup:submodules   # git submodule update --init --recursive
pnpm setup:agent-links  # symlinks rules + commands
# or
pnpm setup:agents       # both
```

After linking:

```
.cursor/rules    → agents/rules/     ← symlinks to agent-kit
.cursor/commands → agents/commands/  ← symlinks to agent-kit
.cursor/skills   → agents/skills/    ← agent-kit skills + optional submodules
.claude/rules    → agents/rules/
.claude/commands → agents/commands/
.claude/skills   → agents/skills/
```

Reload Cursor if rules or commands do not appear.

### 3. Index the codebase (optional)

In Cursor, run:

```
/rcrdk-index-codebase
```

Requires [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp). The command checks MCP config and adds `.codebase-memory/` to `.gitignore`.

---

## Repository layout

```
agent-kit/
├── rules/
│   ├── required/        # non-overridable — all projects (linked last)
│   ├── shared/          # 21 rules — all projects
│   ├── utils/           # 8 overrides — rcrdk/utils
│   └── <project>/       # per-app overrides (structure, docs, security, …)
├── skills/
│   └── karpathy-guidelines/   # bundled behavioral skill (MIT)
├── templates/
│   └── dx/                    # vendored rcrdk/utils DX configs (for /rcrdk-setup-dx)
└── commands/
    └── *.md             # 6 slash commands — all projects
```

**Merge order for rules:** `shared/` first, then `rules/<project>/`. Project files **override** shared when the filename matches. `required/` is linked last and **cannot** be overridden.

**Commands** live at `commands/` root — same set for every consumer repo.

---

## Slash commands

| Command | Description |
| ------- | ----------- |
| [`/rcrdk-commit-unstaged`](commands/rcrdk-commit-unstaged.md) | Commit staged files first, then unstaged/untracked as small Conventional Commits; tests last |
| [`/rcrdk-index-codebase`](commands/rcrdk-index-codebase.md) | Index or reindex with Codebase Memory MCP; verify install; gitignore `.codebase-memory/` |
| [`/rcrdk-review-rules`](commands/rcrdk-review-rules.md) | Review branch changes against project rules; summarize fixes; ask before implementing |
| [`/rcrdk-fix-tests`](commands/rcrdk-fix-tests.md) | Fix broken tests only; log-scoped or branch-aware discovery |
| [`/rcrdk-setup-agent-kit`](commands/rcrdk-setup-agent-kit.md) | Bootstrap or refresh agent-kit — submodule add/update, scripts, gitignore, symlinks |
| [`/rcrdk-setup-dx`](commands/rcrdk-setup-dx.md) | Install selected DX from rcrdk/utils — ESLint, Prettier, TS, EditorConfig, VS Code, Husky |

Each command is a markdown file with YAML front matter (`name`, `description`).

---

## Bootstrap a new consumer repo

From the **consumer repository root**:

```bash
# Submodule already added
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app

# Greenfield — add submodule and wire everything
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --add-submodule

# Refresh existing consumer — fetch agent-kit main, re-init submodules, regenerate scripts
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --update

# App template with skill submodules under .agents/
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --skills --add-submodule
```

Or in Cursor (after agent-kit is available in the repo): `/rcrdk-setup-agent-kit`

The script writes `scripts/setup-submodules.mjs`, `scripts/setup-agent-links.mjs`, gitignore entries, README stubs, `agents/commit-messages.cursorrules`, and `package.json` `setup:*` scripts, then runs symlink setup.

Templates live in `agent-kit/templates/` (`templates/dx/` for DX configs used by `/rcrdk-setup-dx`). Use `--dry-run` to preview, `--force-scripts` to regenerate consumer scripts.

---

## Rules overview

### Required (`rules/required/`)

Non-overridable rules for every project that vendors agent-kit.

| Rule | Purpose |
| ---- | ------- |
| [`ask-before-commit`](rules/required/ask-before-commit.mdc) | Never commit unless the user explicitly asks in the current turn |

### Shared (`rules/shared/`)

Applied to every project that vendors agent-kit.

| Category | Rules |
| -------- | ----- |
| **Discovery** | [`codebase-memory-first`](rules/shared/codebase-memory-first.mdc) — MCP before filesystem search |
| **TypeScript** | `typescript`, `type-imports`, `strict-equality`, `naming-conventions`, `function-parameters`, … |
| **Style** | `constants-and-variables`, `control-flow`, `functional-programming`, `optional-chaining`, `array-access`, … |
| **React** | (base patterns; project overrides extend) |
| **Testing** | `test-approach`, `test-fixing`, `test-mocks`, `test-organization`, `test-date-mocks`, … |
| **Meta** | `cursor-rules`, `commit-messages`, `package-installation`, `file-naming` |

### Project overrides (`rules/<project>/`)

Examples: `project-structure`, `imports`, `react-components`, `utility-functions`, `documentation`, `security`, `file-size-limits`.

Each app repo sets `AGENT_KIT_PROJECT` in its `setup-agent-links.mjs` (e.g. `utils`).

---

## Adding or changing content

### New shared rule (all projects)

1. Create `rules/shared/<name>.mdc`
2. Follow [cursor-rules.mdc](rules/shared/cursor-rules.mdc) (front matter, `alwaysApply` or `globs`)
3. Bump submodule in consumer repos

### Project-only or override

1. Create `rules/<project>/<name>.mdc`
2. Same filename as a shared rule **replaces** the shared version at link time

### New skill (bundled in agent-kit)

1. Create `skills/<name>/SKILL.md` with YAML front matter (`name`, `description`)
2. Document upstream source in [skills/README.md](skills/README.md) if vendored
3. Run `pnpm setup:agent-links` in consumer repos after submodule bump

### New slash command

1. Create `commands/<name>.md` with:

   ```yaml
   ---
   name: rcrdk-my-command
   description: One-line summary for Cursor command picker
   ---
   ```

2. Document workflow in the markdown body
3. Update consumer `agents/commands.md` and `agents/README.md` in utils, saas-template, and indexes catalog when the command ships
4. Run `pnpm setup:agent-links` in consumer repos after submodule bump

---

## Consumer setup (for maintainers)

Minimal `setup-agent-links.mjs` pattern:

```javascript
const AGENT_KIT_PATH = '.agents/agent-kit'
const AGENT_KIT_PROJECT = 'utils' // or your project key

// Link rules: rules/shared/*.mdc + rules/<project>/*.mdc → agents/rules/
// Link commands: commands/*.md → agents/commands/
// Link skills: skills/*/ → agents/skills/ (or .agents/skills/ with --skills)
// Then: .cursor/rules → agents/rules, .cursor/commands → agents/commands, .cursor/skills → agents/skills
```

See [rcrdk/utils `scripts/setup-agent-links.mjs`](https://github.com/rcrdk/utils/blob/main/scripts/setup-agent-links.mjs) for the full implementation.

**Gitignore** in consumer repos (generated symlinks and local agent data — merged by `setup-consumer.mjs`):

```gitignore
# Agent symlinks and generated links (local only)
.cursor/rules
.cursor/skills
.cursor/commands
.claude/rules
.claude/commands
.claude/skills
CLAUDE.md
.cursorrules
agents/rules/*.mdc
agents/commands/rcrdk-*.md
agents/skills/*              # utils layout — omit when using .agents/skills/
!agents/skills/README.md
.agents/skills/              # saas-template layout (--skills bootstrap)

# Codebase Memory MCP (local index — see /rcrdk-index-codebase)
.codebase-memory/
```

Keep `agents/rules/README.md`, `agents/commands/README.md`, and `agents/skills/README.md` committed as pointers to this repo. Keep `agents/commit-messages.cursorrules` committed (real file, not a symlink).

---

## Ecosystem

agent-kit is the **rules + commands** layer for rcrdk TypeScript/React repos. These tools complement it — not vendored inside agent-kit, but designed to work together:

| Tool | Role | How it connects |
| ---- | ---- | ---------------- |
| [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp) | Local repo knowledge graph — calls, routes, architecture, semantic search | [`codebase-memory-first`](rules/shared/codebase-memory-first.mdc) rule; [`/rcrdk-index-codebase`](commands/rcrdk-index-codebase.md) command |
| [Superpowers](https://github.com/obra/superpowers) | Agentic skills — brainstorming, TDD, planning, subagent-driven development, code review | Git submodule under `.agents/`; wire with `--skills` bootstrap or [saas-template `setup-agent-links`](https://github.com/rcrdk/saas-template/blob/main/scripts/setup-agent-links.mjs) |
| [Karpathy Guidelines](https://github.com/multica-ai/andrej-karpathy-skills) | Agent behavior — clarify assumptions, minimal diffs, verifiable success criteria | Bundled in [`skills/karpathy-guidelines/`](skills/karpathy-guidelines/SKILL.md) (MIT) |

### External skill submodules (optional)

App templates may vendor **additional skill libraries** as git submodules under `.agents/` (e.g. Superpowers, payment SDK skills). Consumer `setup-agent-links.mjs` symlinks agent-kit's bundled `skills/` plus each submodule's `SKILL.md` (or `skills/` folder) into `agents/skills/` or `.agents/skills/` for Cursor discovery.

Greenfield wiring:

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --skills --add-submodule
```

Then add skill submodules:

```bash
git submodule add https://github.com/obra/superpowers.git .agents/superpowers
pnpm setup:agent-links
```

Skill content stays in upstream repos — agent-kit only documents the wiring pattern.

---

## Related

| Resource | Link |
| -------- | ---- |
| [indexes catalog](https://github.com/rcrdk/indexes) | Personal map of tools and workflows |
| [saas-template](https://github.com/rcrdk/saas-template) | App template — agent-kit + skill submodules |
| Cursor rules docs | https://cursor.com/docs/context/rules |

---

## License

Same as consuming projects — internal rcrdk tooling. Open for reuse across rcrdk repos via submodule.
