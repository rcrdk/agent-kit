# agent-kit

Shared **Cursor rules** and **slash commands** for TypeScript / React projects. One submodule, consistent agent behavior across repos.

Used by [rcrdk/utils](https://github.com/rcrdk/utils) and app templates — vendored at `.agents/agent-kit` and wired into `.cursor/rules` and `.cursor/commands` via `setup-agent-links`.

---

## What you get

| Layer | Format | Loaded by |
| ----- | ------ | --------- |
| **Rules** | `.mdc` with YAML front matter | Cursor, Claude Code (via symlinks) |
| **Commands** | `.md` slash commands | Cursor (`/rcrdk-*`) |

**Rules** cover TypeScript style, React patterns, testing, commits, security, docs upkeep, and [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp)–first discovery.

**Commands** automate commits, test fixes, rule reviews, codebase indexing, and bootstrapping agent-kit in new repos.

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
.claude/rules    → agents/rules/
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
│   ├── shared/          # 21 rules — all projects
│   ├── utils/           # 8 overrides — rcrdk/utils
│   └── <project>/       # per-app overrides (structure, docs, security, …)
└── commands/
    └── *.md             # 5 slash commands — all projects
```

**Merge order for rules:** `shared/` first, then `rules/<project>/`. Project files **override** shared when the filename matches.

**Commands** live at `commands/` root — same set for every consumer repo.

---

## Slash commands

| Command | Description |
| ------- | ----------- |
| [`/rcrdk-commit-unstaged`](commands/rcrdk-commit-unstaged.md) | Commit staged files first, then unstaged/untracked as small Conventional Commits; tests last |
| [`/rcrdk-index-codebase`](commands/rcrdk-index-codebase.md) | Index or reindex with Codebase Memory MCP; verify install; gitignore `.codebase-memory/` |
| [`/rcrdk-review-rules`](commands/rcrdk-review-rules.md) | Review branch changes against project rules; summarize fixes; ask before implementing |
| [`/rcrdk-fix-tests`](commands/rcrdk-fix-tests.md) | Fix broken tests only; log-scoped or branch-aware discovery |
| [`/rcrdk-setup-agent-kit`](commands/rcrdk-setup-agent-kit.md) | Bootstrap agent-kit in a repo — submodule, scripts, gitignore, symlinks |

Each command is a markdown file with YAML front matter (`name`, `description`).

---

## Bootstrap a new consumer repo

From the **consumer repository root**:

```bash
# Submodule already added
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app

# Greenfield — add submodule and wire everything
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --add-submodule

# App template with skill submodules under .agents/
node .agents/agent-kit/scripts/setup-consumer.mjs --project my-app --skills --add-submodule
```

Or in Cursor (after agent-kit is available in the repo): `/rcrdk-setup-agent-kit`

The script writes `scripts/setup-submodules.mjs`, `scripts/setup-agent-links.mjs`, gitignore entries, README stubs, `agents/commit-messages.cursorrules`, and `package.json` `setup:*` scripts, then runs symlink setup.

Templates live in `agent-kit/templates/`. Use `--dry-run` to preview, `--force-scripts` to regenerate consumer scripts.

---

## Rules overview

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

### New slash command

1. Create `commands/<name>.md` with:

   ```yaml
   ---
   name: rcrdk-my-command
   description: One-line summary for Cursor command picker
   ---
   ```

2. Document workflow in the markdown body
3. Run `pnpm setup:agent-links` in consumer repos after submodule bump

---

## Consumer setup (for maintainers)

Minimal `setup-agent-links.mjs` pattern:

```javascript
const AGENT_KIT_PATH = '.agents/agent-kit'
const AGENT_KIT_PROJECT = 'utils' // or your project key

// Link rules: rules/shared/*.mdc + rules/<project>/*.mdc → agents/rules/
// Link commands: commands/*.md → agents/commands/
// Then: .cursor/rules → agents/rules, .cursor/commands → agents/commands
```

See [rcrdk/utils `scripts/setup-agent-links.mjs`](https://github.com/rcrdk/utils/blob/main/scripts/setup-agent-links.mjs) for the full implementation.

**Gitignore** in consumer repos (generated symlinks):

```gitignore
.cursor/rules
.cursor/commands
agents/rules/*.mdc
agents/commands/rcrdk-*.md
```

Keep `agents/rules/README.md` and `agents/commands/README.md` committed as pointers to this repo.

---

## Related

| Resource | Link |
| -------- | ---- |
| Codebase Memory MCP | https://github.com/DeusData/codebase-memory-mcp |
| rcrdk/utils | https://github.com/rcrdk/utils |
| Cursor rules docs | https://cursor.com/docs/context/rules |

---

## License

Same as consuming projects — internal rcrdk tooling. Open for reuse across rcrdk repos via submodule.
