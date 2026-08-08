# Agent Kit

Shared **Cursor rules**, **workflow personas**, **slash commands**, and **skills** for rcrdk TypeScript / React projects. One git submodule keeps agent behavior consistent across repos — coding rules in `.mdc`, Strict/Lean personas, `/rcrdk-*` macros and ops commands, and bundled skills symlinked into Cursor and Claude Code.

Used by [rcrdk/utils](https://github.com/rcrdk/utils) and app templates — vendored at `.agents/agent-kit` and wired into `.cursor/rules`, `.cursor/agents`, `.cursor/commands`, and `.cursor/skills` via `setup-agent-links`.

Deeper diagrams and adoption flows: [docs/foundations.md](docs/foundations.md) · [docs/flows-and-adoption.md](docs/flows-and-adoption.md).

---

## What you get

| Layer | Format | Loaded by |
| ----- | ------ | --------- |
| **Rules** | `.mdc` with YAML front matter | Cursor, Claude Code (via symlinks) |
| **Personas** | `.md` agents (`name` + `description`) | Cursor + Claude (`.cursor/agents`, `.claude/agents`) |
| **Commands** | `.md` slash commands | Cursor / Claude (`/rcrdk-*`) |
| **Skills** | `SKILL.md` per skill directory | Cursor, Claude Code (via symlinks) |

**Rules** cover TypeScript style, React patterns, testing, commits, GitHub CLI account safety (`gh-personal` only), security, docs upkeep, [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp)–first discovery, plus always-on **workflow orchestration** and **honest delivery**.

**Personas** separate roles (`/plan` vs `/do` vs `/review`) with Strict/Lean pipelines and a `/secure` gate — see [workflow-orchestrator](rules/workflow-orchestrator.mdc).

**Commands** automate commits, test fixes, rule reviews, codebase indexing, DX/setup, and multi-phase macros (full delivery, hotfix, dual review, incidents, …).

**Skills** bundle behavioral refinements (Karpathy Guidelines, TDD, clean code, reviewers, …) and symlink alongside optional skill submodules.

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
pnpm setup:agent-links  # symlinks rules + personas + commands + skills
# or
pnpm setup:agents       # both
```

After linking:

```
.cursor/rules    → agents/rules/     ← symlinks to agent-kit
.cursor/agents   → agents/personas/  ← workflow personas
.cursor/commands → agents/commands/  ← symlinks to agent-kit
.cursor/skills   → agents/skills/    ← agent-kit skills + optional submodules
.claude/rules    → agents/rules/
.claude/commands → agents/commands/
.claude/skills   → agents/skills/
.claude/agents   → agents/personas/  ← same personas for Claude Code
```

Reload Cursor if rules, agents, or commands do not appear.

### 3. Calibrate the project (recommended)

In Cursor, run:

```
/intake
```

Reads the app root `README.md` and writes `project.mdc` (Strict/Lean, security gate, active agents/skills) using [templates/project.mdc.template](templates/project.mdc.template).

### 4. Index the codebase (optional)

```
/rcrdk-index-codebase
```

Requires [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp). The command checks MCP config and adds `.codebase-memory/` to `.gitignore`.

---

## Repository layout

```
agent-kit/
├── rules/
│   └── *.mdc            # flat — coding + workflow rules for every project
├── personas/
│   └── *.md             # slash-routed workflow agents (/plan, /do, …)
├── agents-md/
│   └── base.md          # shared body injected into each consumer's AGENTS.md
├── scripts/
│   ├── link-agents.mjs  # the linker consumers run through a stub
│   ├── setup-consumer.mjs
│   └── check-rules.mjs  # validates rules, commands, personas, and base.md
├── skills/
│   └── <name>/SKILL.md  # bundled skills (incl. karpathy-guidelines)
├── docs/
│   ├── foundations.md
│   └── flows-and-adoption.md
├── templates/
│   ├── AGENTS.md
│   ├── project.mdc.template
│   ├── agents-*.md
│   ├── mcp.json
│   ├── claude-settings.json
│   └── dx/
└── commands/
    └── *.md             # /rcrdk-* ops + macros
```

**Rules are flat and universal.** Every `.mdc` in `rules/` links into every consumer repo — no per-project folders, no overrides. Where projects genuinely differ, the rule covers both cases and states how to detect which applies: [`project-structure`](rules/project-structure.mdc) (feature-driven vs flat `src/`), [`package-installation`](rules/package-installation.mdc) (pnpm / yarn / npm / bun), [`test-runner`](rules/test-runner.mdc) (Vitest / Jest).

**Personas** live in kit `personas/` as `.md` files with `name` + `description` (Cursor + Claude agent format). They link to `agents/personas/` → `.cursor/agents` and `.claude/agents`.

**Commands** live at `commands/` root — same set for every consumer repo.

**`agents-md/base.md`** is injected — not symlinked — into each consumer's root `AGENTS.md`, between `<!-- BEGIN:agent-kit-base -->` and `<!-- END:agent-kit-base -->`. See [agents-md/README.md](agents-md/README.md).

**A second block**, between `<!-- BEGIN:agent-kit-rules -->` and `<!-- END:agent-kit-rules -->`, is generated from the rules themselves for Claude Code.

**Consumer scripts are stubs.** `scripts/setup-agent-links.mjs` imports [`scripts/link-agents.mjs`](scripts/link-agents.mjs) from the submodule. The `--skills` layout sets `AGENT_KIT_SKILLS_LAYOUT=1` before importing.

---

## Quality modes (Strict / Lean)

Set in `project.mdc` (via `/intake`). Default without a file: **Lean** for small tasks.

| Mode | Pipeline |
| ---- | -------- |
| **Strict** | `/plan` → `/do` → `/debug` → `/test` → `/review` → **`/secure` if gate** → `/refactor`? → `/doc` / `/git` |
| **Lean** | `/do` → `/debug` if needed → `/review` → `/git`; `/test` and `/secure` if gate or requested |

**`/secure` gate** after `/review` when the change touches secrets, auth/RBAC, multi-tenant, PII/GDPR, or public APIs/webhooks/uploads. When unsure, run `/secure`. Details: [workflow-orchestrator](rules/workflow-orchestrator.mdc).

---

## Personas

| Command | Persona | Role |
| ------- | ------- | ---- |
| `/intake` | [intake](personas/intake.md) | README → `project.mdc` |
| `/architect` | [architect](personas/architect.md) | Architecture — no feature code |
| `/plan` | [planner](personas/planner.md) | Plan + Strict/Lean handoff |
| `/do` | [executor](personas/executor.md) | Implementation |
| `/review` | [code-reviewer](personas/code-reviewer.md) | Code review |
| `/debug` | [debugger](personas/debugger.md) | Diagnosis / root cause |
| `/test` | [qa-tester](personas/qa-tester.md) | Tests |
| `/secure` | [security-reviewer](personas/security-reviewer.md) | Security |
| `/refactor` | [refactorer](personas/refactorer.md) | Structure without behavior change |
| `/doc` | [document-specialist](personas/document-specialist.md) | Docs / JSDoc |
| `/git` | [git-master](personas/git-master.md) | Branches, commits, PRs |
| `/restart` | [restart](personas/restart.md) | Local restart from `project.mdc` |
| `/devops` | [devops](personas/devops.md) | CI/CD, environments, deploy |
| `/sre` | [sre](personas/sre.md) | Incidents, observability |
| `/data` | [data-engineer](personas/data-engineer.md) | Data pipelines / modeling |
| `/product` | [product](personas/product.md) | Prioritization / roadmap |

`/agents` lists active agents and skills from `project.mdc`.

---

## Slash commands

### Ops

| Command | Description |
| ------- | ----------- |
| [`/rcrdk-commit-unstaged`](commands/rcrdk-commit-unstaged.md) | Commit staged files first, then unstaged/untracked as small Conventional Commits; tests last |
| [`/rcrdk-index-codebase`](commands/rcrdk-index-codebase.md) | Index or reindex with Codebase Memory MCP; verify install; gitignore `.codebase-memory/` |
| [`/rcrdk-review-rules`](commands/rcrdk-review-rules.md) | Review branch changes against project rules; summarize fixes; ask before implementing |
| [`/rcrdk-fix-tests`](commands/rcrdk-fix-tests.md) | Fix broken tests only; log-scoped or branch-aware discovery |
| [`/rcrdk-setup-agent-kit`](commands/rcrdk-setup-agent-kit.md) | Bootstrap or refresh agent-kit — submodule add/update, scripts, gitignore, symlinks |
| [`/rcrdk-setup-dx`](commands/rcrdk-setup-dx.md) | Install selected DX from rcrdk/utils — ESLint, Prettier, TS, EditorConfig, VS Code, Husky |

### Macros (multi-phase)

| Command | Description |
| ------- | ----------- |
| [`/rcrdk-full-delivery`](commands/rcrdk-full-delivery.md) | Strict pipeline in one conversation |
| [`/rcrdk-hotfix`](commands/rcrdk-hotfix.md) | Lean implement + debug + light review |
| [`/rcrdk-dual-review`](commands/rcrdk-dual-review.md) | Code review + security in one pass |
| [`/rcrdk-debug-and-fix`](commands/rcrdk-debug-and-fix.md) | Debugger then executor |
| [`/rcrdk-document-commit`](commands/rcrdk-document-commit.md) | Docs + conventional commit message (no auto-commit) |
| [`/rcrdk-honest-close`](commands/rcrdk-honest-close.md) | Symptom/cause/evidence close summary |
| [`/rcrdk-platform-pipeline`](commands/rcrdk-platform-pipeline.md) | CI/CD-only DevOps pass |
| [`/rcrdk-prod-incident`](commands/rcrdk-prod-incident.md) | Production incident triage (SRE) |

Each command is a markdown file with YAML front matter (`name`, `description`).

---

## Bootstrap a new consumer repo

From the **consumer repository root**:

```bash
# Submodule already added
node .agents/agent-kit/scripts/setup-consumer.mjs

# Greenfield — add submodule and wire everything
node .agents/agent-kit/scripts/setup-consumer.mjs --add-submodule

# Refresh existing consumer — fetch agent-kit main, re-init submodules, regenerate scripts
node .agents/agent-kit/scripts/setup-consumer.mjs --update

# App template with skill submodules under .agents/
node .agents/agent-kit/scripts/setup-consumer.mjs --skills --add-submodule
```

Or in Cursor (after agent-kit is available in the repo): `/rcrdk-setup-agent-kit`

The script writes `scripts/setup-submodules.mjs`, `scripts/setup-agent-links.mjs`, gitignore entries, README stubs, `agents/commit-messages.cursorrules`, and `package.json` `setup:*` scripts, then runs symlink setup.

Templates live in `agent-kit/templates/` (`templates/dx/` for DX configs used by `/rcrdk-setup-dx`). Use `--dry-run` to preview, `--force-scripts` to regenerate consumer scripts.

---

## Rules overview

All rules live in `rules/` and apply to every project that vendors agent-kit.

| Category | Rules |
| -------- | ----- |
| **Workflow** | [`workflow-orchestrator`](rules/workflow-orchestrator.mdc) — Strict/Lean, `/secure` gate, persona routing; [`honest-delivery`](rules/honest-delivery.mdc) — symptom/cause/evidence DoD |
| **Discovery** | [`codebase-memory-first`](rules/codebase-memory-first.mdc) — MCP before filesystem search |
| **Architecture** | [`project-structure`](rules/project-structure.mdc), `imports`, `barrel-exports`, `file-size-limits`, `deduplication` |
| **TypeScript** | `typescript`, `type-imports`, `strict-equality`, `naming-conventions`, `function-parameters`, … |
| **Style** | `constants-and-variables`, `control-flow`, `functional-programming`, `optional-chaining`, `array-access`, … |
| **React** | `react-components`, `utility-functions` |
| **Testing** | [`test-runner`](rules/test-runner.mdc), `test-approach`, `test-fixing`, `test-mocks`, `test-organization`, `test-date-mocks`, … |
| **Process** | [`ask-before-commit`](rules/ask-before-commit.mdc), [`github-cli`](rules/github-cli.mdc) — `gh-personal` alias only, `commit-messages`, [`package-installation`](rules/package-installation.mdc), `documentation`, `security`, `cursor-rules`, `file-naming` |

### Writing a rule that fits every project

A rule must hold in a flat `src/utils/` repo and a feature-driven `src/features/` repo, under any package manager, with Vitest or Jest. When something varies, name the signal to detect it (lockfile, `devDependencies`, presence of `src/features/`) and cover each case — never hardcode one project's paths or commands.

---

## Skills overview

See [skills/README.md](skills/README.md). Bundled: `karpathy-guidelines`, `clean`, `code-reviewer`, `debugger`, `evidence-verifier`, `interviewer`, `logic-reviewer`, `performance`, `security-reviewer`, `tdd`.

---

## Adding or changing content

### New rule (applies to every project)

1. Create `rules/<name>.mdc`
2. Follow [cursor-rules.mdc](rules/cursor-rules.mdc) (front matter, `alwaysApply` or `globs`)
3. Make it hold for every consumer — cover both `src/` layouts, any package manager, either test runner
4. Bump submodule in consumer repos

### New persona

1. Create `personas/<name>.md` with YAML front matter (`name`, `description`)
2. Add a row to [workflow-orchestrator](rules/workflow-orchestrator.mdc) routing
3. Document in this README’s Personas table
4. Bump submodule and re-link consumers

### Validate before committing

```bash
node scripts/check-rules.mjs
```

Checks front matter, dead `.mdc` links, hardcoded package managers or test runners, personas, and unknown tokens in `base.md`.

### Shared `AGENTS.md` content

1. Edit [agents-md/base.md](agents-md/base.md)
2. Bump the submodule in consumer repos and run `pnpm setup:agents`
3. Commit the regenerated `AGENTS.md` — never edit inside the markers in a consumer repo

### New skill (bundled in agent-kit)

1. Create `skills/<name>/SKILL.md` with YAML front matter (`name`, `description`)
2. Document in [skills/README.md](skills/README.md)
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

// Link rules: rules/*.mdc → agents/rules/
// Link personas: personas/*.md → agents/personas/
// Link commands: commands/*.md → agents/commands/
// Link skills: skills/*/ → agents/skills/ (or .agents/skills/ with --skills)
// Then: .cursor/rules → agents/rules, .cursor/agents + .claude/agents → agents/personas,
//       .cursor/commands → agents/commands, .cursor/skills → agents/skills
// Finally: inject agents-md/base.md into AGENTS.md, rendering {{pm}}, {{run}}, {{addExact}}, {{testRunner}}
```

See [rcrdk/utils `scripts/setup-agent-links.mjs`](https://github.com/rcrdk/utils/blob/main/scripts/setup-agent-links.mjs) for the consumer stub pattern.

**Gitignore** in consumer repos (generated symlinks and local agent data — merged by `setup-consumer.mjs`):

```gitignore
# Agent symlinks and generated links (local only)
.cursor/rules
.cursor/skills
.cursor/commands
.cursor/agents
.claude/rules
.claude/commands
.claude/skills
.claude/agents
CLAUDE.md
.cursorrules
agents/rules/*.mdc
agents/commands/rcrdk-*.md
agents/personas/*.md
agents/skills/*              # utils layout — omit when using .agents/skills/
!agents/skills/README.md
.agents/skills/              # saas-template layout (--skills bootstrap)

# Codebase Memory MCP (local index — see /rcrdk-index-codebase)
.codebase-memory/
```

Keep `agents/rules/README.md`, `agents/commands/README.md`, `agents/personas/README.md`, and `agents/skills/README.md` committed as pointers to this repo. Keep `agents/commit-messages.cursorrules` committed (real file, not a symlink).

---

## Ecosystem

agent-kit is the **rules + personas + commands + skills** layer for rcrdk TypeScript/React repos. These tools complement it — not vendored inside agent-kit, but designed to work together:

| Tool | Role | How it connects |
| ---- | ---- | ---------------- |
| [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp) | Local repo knowledge graph — calls, routes, architecture, semantic search | [`codebase-memory-first`](rules/codebase-memory-first.mdc) rule; [`/rcrdk-index-codebase`](commands/rcrdk-index-codebase.md) command |
| [Superpowers](https://github.com/obra/superpowers) | Agentic skills — brainstorming, TDD, planning, subagent-driven development, code review | Git submodule under `.agents/`; wire with `--skills` bootstrap or [saas-template `setup-agent-links`](https://github.com/rcrdk/saas-template/blob/main/scripts/setup-agent-links.mjs) |
| [Karpathy Guidelines](https://github.com/multica-ai/andrej-karpathy-skills) | Agent behavior — clarify assumptions, minimal diffs, verifiable success criteria | Bundled in [`skills/karpathy-guidelines/`](skills/karpathy-guidelines/SKILL.md) (MIT) |

### External skill submodules (optional)

App templates may vendor **additional skill libraries** as git submodules under `.agents/` (e.g. Superpowers, payment SDK skills). Consumer `setup-agent-links.mjs` symlinks agent-kit's bundled `skills/` plus each submodule's `SKILL.md` (or `skills/` folder) into `agents/skills/` or `.agents/skills/` for Cursor discovery.

Greenfield wiring:

```bash
node .agents/agent-kit/scripts/setup-consumer.mjs --skills --add-submodule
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
| [docs/foundations.md](docs/foundations.md) | Kit ↔ Cursor diagrams, role separation |
| [docs/flows-and-adoption.md](docs/flows-and-adoption.md) | Flows A–H, adoption checklist, maintenance |
| [indexes catalog](https://github.com/rcrdk/indexes) | Personal map of tools and workflows |
| [saas-template](https://github.com/rcrdk/saas-template) | App template — agent-kit + skill submodules |
| Cursor rules docs | https://cursor.com/docs/context/rules |

---

## License

Same as consuming projects — internal rcrdk tooling. Open for reuse across rcrdk repos via submodule.
