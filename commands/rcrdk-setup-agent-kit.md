---
name: rcrdk-setup-agent-kit
description: Bootstrap or refresh agent-kit — submodule add/update, scripts, gitignore, symlinks, and pnpm setup:agents
---

# Set up or refresh agent-kit in this project

When this command runs, wire or **refresh** **[agent-kit](https://github.com/rcrdk/agent-kit)** in the **current git repository**: submodule (add or update), consumer scripts, gitignore entries, README stubs, and local symlinks for Cursor / Claude rules, commands, and skills.

Works for **fresh installs** and **existing consumers** — always re-sync symlinks; optionally pull the latest agent-kit (and re-init skill submodules).

Do **not** commit unless the user explicitly asks. Do **not** push.

## Goal

Make (or keep) this repo a standard agent-kit consumer so rules, commands, and bundled skills come from `.agents/agent-kit` and `pnpm setup:agents` keeps symlinks current.

## Step 0 — Detect install state

| State | Signals | Mode |
| ----- | ------- | ---- |
| **Fresh** | No `.agents/agent-kit/` | Install — needs `--add-submodule` |
| **Installed** | `.agents/agent-kit/` exists | Refresh — update submodules + re-link |
| **Partial** | Submodule present but missing `scripts/setup-agent-links.mjs` | Repair — run setup without `--add-submodule` |

When **installed**, prefer **refresh** behavior (do not re-add the submodule). Infer the project key and layout from existing files before asking the user (see Step 1).

## Step 1 — Confirm project key

The **project key** selects `rules/<key>/` overrides inside agent-kit (kebab-case).

1. If the user provided a key in this invocation, use it.
2. If **installed**, read `AGENT_KIT_PROJECT` from `scripts/setup-agent-links.mjs` when present.
3. Otherwise infer from repo name (folder basename, lowercased, non-alphanumeric → `-`), e.g. `my-saas-app`.
4. If inference is ambiguous or the key may not exist in agent-kit yet, **ask once** before proceeding.

Known keys today: `utils`, `saas-template`. New apps need `rules/<key>/` added in agent-kit (can be empty initially — shared rules still apply).

## Step 2 — Detect layout

Check whether this repo uses **skill submodules** under `.agents/` (e.g. superpowers, payment skills):

- **Yes** → pass `--skills` (symlinks skills into `.agents/skills/`, like saas-template).
- **No** → omit `--skills` (default: `agents/skills/`, like utils).

When **installed**, infer from `scripts/setup-agent-links.mjs`:

- `SKILLS_LINK_DIR = '.agents/skills'` → pass `--skills`
- `SKILLS_LINK_DIR = 'agents/skills'` → omit `--skills`

Also check:

| Path | Meaning |
| ---- | ------- |
| `.agents/agent-kit/` | Submodule present — refresh mode |
| `scripts/setup-agent-links.mjs` | Prior setup — merge missing gitignore / scripts |
| `agents/rules/*.mdc` tracked in git | Legacy — setup removes stale index entries |
| `.gitmodules` with entries beyond agent-kit | Skill submodules — re-init on refresh |

## Step 3 — Run setup script

From the **repository root** (`git rev-parse --show-toplevel`):

### A) Already installed (default refresh)

Pull latest agent-kit, re-init all submodules to recorded SHAs, sync consumer files, refresh symlinks:

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] --update
```

Use this when the user runs `/rcrdk-setup-agent-kit` on an existing consumer (even if they only said "update" or "refresh").

### B) Fresh install — submodule not present yet

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] --add-submodule
```

Default submodule URL: `git@github.com:rcrdk/agent-kit.git`. Use `--submodule-url https://github.com/rcrdk/agent-kit.git` if SSH is unavailable.

### C) Re-bootstrap scripts from latest templates

When `setup-agent-links.mjs` or `setup-submodules.mjs` drifted from agent-kit templates:

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] --force-scripts [--update]
```

Ask before `--force-scripts` unless the user explicitly asked to refresh scripts.

### D) Preview without writes

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills] [--update] --dry-run
```

The script:

1. Adds / verifies `.agents/agent-kit` submodule (`--add-submodule` on fresh install)
2. With `--update`: fetches latest `origin/main` for agent-kit, then `git submodule update --init --recursive` for all submodules
3. Appends missing gitignore entries (Cursor/Claude symlinks, skill links, `.codebase-memory/`)
4. Writes / merges `scripts/setup-submodules.mjs`, `scripts/setup-agent-links.mjs`, README stubs, `agents/commit-messages.cursorrules`
5. Adds `setup:submodules`, `setup:agent-links`, `setup:agents` to `package.json` when missing
6. Runs `setup:submodules` + `setup:agent-links` (refreshes all rule, command, and skill symlinks)

If agent-kit is not cloned yet and the script cannot be run, add the submodule manually first:

```bash
git submodule add git@github.com:rcrdk/agent-kit.git .agents/agent-kit
git submodule update --init --recursive
node .agents/agent-kit/scripts/setup-consumer.mjs --project <key> [--skills]
```

### After `--update`

The parent repo may show `.agents/agent-kit` as modified (new submodule SHA). Tell the user to commit that pointer when they want the team pinned to the new agent-kit version.

## Step 4 — New project overrides in agent-kit (when needed)

If `rules/<key>/` does not exist in agent-kit:

1. Tell the user shared rules still apply via `rules/shared/`.
2. Recommend adding `rules/<key>/` in [agent-kit](https://github.com/rcrdk/agent-kit) for project-specific overrides (copy from `rules/utils/` or `rules/saas-template/` as a starting point).
3. Do **not** block setup — consumer wiring can complete first.

## Step 5 — Verify

After the script succeeds:

1. Confirm symlinks exist: `.cursor/rules`, `.cursor/commands`, `.cursor/skills`, `agents/rules/*.mdc`, `agents/commands/*.md`, skill symlinks under `agents/skills/` or `.agents/skills/`.
2. Confirm bundled skills (e.g. `karpathy-guidelines`) and `ask-before-commit` required rule are linked when using a recent agent-kit SHA.
3. Confirm slash commands appear in Cursor (reload if needed): `/rcrdk-commit-unstaged`, `/rcrdk-setup-agent-kit`, etc.
4. Optionally run `/rcrdk-index-codebase` if using Codebase Memory MCP.

## Step 6 — Summarize

Reply with:

```markdown
## agent-kit <setup | refresh> complete

- **Mode**: <fresh install | refresh>
- **Project key**: <key>
- **Submodule**: `.agents/agent-kit` <added | updated to <sha> | already at <sha>>
- **Skills layout**: <agents/skills | .agents/skills>
- **Scripts**: `pnpm setup:agents` (submodules + symlinks)
- **Rules**: `rules/shared/` + `rules/<key>/` + `rules/required/`
- **Commands**: `commands/*.md` → `.cursor/commands`

### Next steps

1. Reload Cursor if rules/commands/skills did not appear.
2. Add `rules/<key>/` in agent-kit if project overrides are missing.
3. Run `/rcrdk-index-codebase` for Codebase Memory MCP (optional).
4. Commit submodule pointer, `.gitmodules`, scripts, README stubs, and `.gitignore` when ready.
```

## Hard boundaries

1. Do not commit or push unless the user explicitly asks.
2. Do not overwrite existing `scripts/setup-*.mjs` without `--force-scripts` — report and ask if regeneration is needed.
3. Do not edit rule or command **content** in the consumer repo — those live in agent-kit.
4. Do not remove legacy tracked rule files from git history in this command — the setup script only clears stale index entries for symlink paths.
