---
name: rcrdk-setup-agent-kit
description: Bootstrap agent-kit in this repo — submodule, gitignore, setup scripts, symlinks, and pnpm setup:agents
---

# Set up agent-kit in this project

When this command runs, wire **[agent-kit](https://github.com/rcrdk/agent-kit)** into the **current git repository**: submodule, consumer scripts, gitignore entries, README stubs, and local symlinks for Cursor / Claude rules and slash commands.

Do **not** commit unless the user explicitly asks. Do **not** push.

## Goal

Make this repo a standard agent-kit consumer so rules and commands come from `.agents/agent-kit` and `pnpm setup:agents` keeps symlinks current.

## Step 1 — Confirm project key

The **project key** selects `rules/<key>/` overrides inside agent-kit (kebab-case).

1. If the user provided a key in this invocation, use it.
2. Otherwise infer from repo name (folder basename, lowercased, non-alphanumeric → `-`), e.g. `my-saas-app`.
3. If inference is ambiguous or the key may not exist in agent-kit yet, **ask once** before proceeding.

Known keys today: `utils`, `saas-template`. New apps need `rules/<key>/` added in agent-kit (can be empty initially — shared rules still apply).

## Step 2 — Detect layout

Check whether this repo uses **skill submodules** under `.agents/` (e.g. superpowers, payment skills):

- **Yes** → pass `--skills` (symlinks skills into `.agents/skills/`, like saas-template).
- **No** → omit `--skills` (default: `agents/skills/`, like utils).

Also check:

| Path | Meaning |
| ---- | ------- |
| `.agents/agent-kit/` | Submodule already present |
| `scripts/setup-agent-links.mjs` | Partial / prior setup |
| `agents/rules/*.mdc` tracked in git | Legacy — setup removes stale index entries |

## Step 3 — Run setup script

From the **repository root** (`git rev-parse --show-toplevel`):

### A) Submodule already present

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills]
```

### B) Submodule not present yet

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] --add-submodule
```

Default submodule URL: `git@github.com:rcrdk/agent-kit.git`. Use `--submodule-url https://github.com/rcrdk/agent-kit.git` if SSH is unavailable.

### C) Re-bootstrap scripts only

If scripts exist but are stale:

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] --force-scripts
```

### D) Preview without writes

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> --dry-run
```

The script:

1. Adds / verifies `.agents/agent-kit` submodule (with `--add-submodule`)
2. Appends gitignore entries for generated symlinks
3. Writes `scripts/setup-submodules.mjs`, `scripts/setup-agent-links.mjs`
4. Writes `agents/rules/README.md`, `agents/commands/README.md`, `agents/commit-messages.cursorrules`
5. Adds `setup:submodules`, `setup:agent-links`, `setup:agents` to `package.json` when missing
6. Runs submodule init + `setup:agent-links`

If agent-kit is not cloned yet and the script cannot be run, add the submodule manually first:

```bash
git submodule add git@github.com:rcrdk/agent-kit.git .agents/agent-kit
git submodule update --init --recursive
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills]
```

## Step 4 — New project overrides in agent-kit (when needed)

If `rules/<key>/` does not exist in agent-kit:

1. Tell the user shared rules still apply via `rules/shared/`.
2. Recommend adding `rules/<key>/` in [agent-kit](https://github.com/rcrdk/agent-kit) for project-specific overrides (copy from `rules/utils/` or `rules/saas-template/` as a starting point).
3. Do **not** block setup — consumer wiring can complete first.

## Step 5 — Verify

After the script succeeds:

1. Confirm symlinks exist: `.cursor/rules`, `.cursor/commands`, `agents/rules/*.mdc`, `agents/commands/*.md`.
2. Confirm slash commands appear in Cursor (reload if needed): `/rcrdk-commit-unstaged`, `/rcrdk-setup-agent-kit`, etc.
3. Optionally run `/rcrdk-index-codebase` if using Codebase Memory MCP.

## Step 6 — Summarize

Reply with:

```markdown
## agent-kit setup complete

- **Project key**: <key>
- **Submodule**: `.agents/agent-kit` <added | already present>
- **Skills layout**: <agents/skills | .agents/skills>
- **Scripts**: `pnpm setup:agents` (submodules + symlinks)
- **Rules**: `rules/shared/` + `rules/<key>/`
- **Commands**: `commands/*.md` → `.cursor/commands`

### Next steps

1. Reload Cursor if rules/commands did not appear.
2. Add `rules/<key>/` in agent-kit if project overrides are missing.
3. Run `/rcrdk-index-codebase` for Codebase Memory MCP (optional).
4. Commit `.gitmodules`, scripts, README stubs, and `.gitignore` when ready.
```

## Hard boundaries

1. Do not commit or push unless the user explicitly asks.
2. Do not overwrite existing `scripts/setup-*.mjs` without `--force-scripts` — report and ask if regeneration is needed.
3. Do not edit rule or command **content** in the consumer repo — those live in agent-kit.
4. Do not remove legacy tracked rule files from git history in this command — the setup script only clears stale index entries for symlink paths.
