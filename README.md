# Agent Kit

A ready-to-copy `.claude/` folder for [Claude Code](https://code.claude.com/docs), made for rcrdk TypeScript and React projects. It adds 38 `/rcrdk-*` skills, coding rules that load when they are relevant, two read-only reviewers, and a guard for risky Git and GitHub commands.

Everything is a real file. There are no symlinks, no build step, and nothing to run after cloning a project that uses it.

## Quick start

For a project **without** a `.claude/` folder, from the project root:

```bash
cp -R ~/dev/agent-kit/.claude . && rm -f .claude/settings.local.json
```

The second part drops your personal settings for the kit clone, if there are any.

For a project that **already has** one, use the installer. It adds what is missing and keeps your files:

```bash
node ~/dev/agent-kit/scripts/install.mjs . --dry-run
```

```bash
node ~/dev/agent-kit/scripts/install.mjs .
```

Then:

1. Start a new Claude Code session at the project root and accept the workspace trust prompt.
2. Run `/rcrdk-setup-project` to create `.claude/rules/project.md` and, if missing, `CLAUDE.md`.
3. Commit `.claude/`. Add `.claude/settings.local.json` to `.gitignore`.
4. If the project uses Prettier, add `.claude/` to `.prettierignore`. Otherwise formatting makes kit files look edited, and updates stop reaching them.

> **Coming from the old layout?** If `.claude/rules` and similar paths are symlinks into `agents/`, do not use `cp`: it writes through the links. The installer detects this, stops, and lists what to remove.

Requires Node.js 22 or later for the hook and the scripts.

## Updating

Pull the kit, then run the installer again, or use `/rcrdk-update-agent-kit`. `.claude/agent-kit.json` records a hash for each kit file, so the installer knows what you edited.

| File in the project | What happens |
| --- | --- |
| Missing, never installed | Added |
| Not edited | Updated |
| Edited, and the kit did not change it | Kept |
| Edited, and the kit changed it too | Kept and reported as a conflict; exit code 1 |
| Deleted by you | Stays deleted |
| No longer in the kit | Removed if not edited, otherwise kept |

Settle a conflict by naming the file, with the path relative to `.claude/`. `--force` takes the kit's version. `--keep` keeps yours, merged or not, until the kit changes that file again:

```bash
node ~/dev/agent-kit/scripts/install.mjs . --force rules/rcrdk/typescript.md
```

```bash
node ~/dev/agent-kit/scripts/install.mjs . --keep rules/rcrdk/typescript.md
```

In `settings.json`, the installer adds missing permissions and hooks and never removes any. A permission you deleted comes back on the next update. So does the hook, unless you also deleted its script.

## What belongs to whom

| Path | Owner |
| --- | --- |
| `.claude/**/rcrdk*`, `.claude/agent-kit.json` | Kit |
| `.claude/settings.json` | Shared |
| `CLAUDE.md`, `.claude/rules/project.md`, everything else | Project |

## Skills

Type `/rcrdk-` in Claude Code to see them. Claude can also start the unmarked ones by itself, based on their descriptions. Only you can start the ones marked 👤.

### Workflow

| Skill | Purpose |
| --- | --- |
| `/rcrdk-clarify-requirements` | Ask questions before building |
| `/rcrdk-prioritize-product` | Decide what is worth building |
| `/rcrdk-design-architecture` | Decide structure and boundaries, no feature code |
| `/rcrdk-plan-task` | Plan steps, files, and checks |
| `/rcrdk-implement` | Write the code |
| `/rcrdk-modern-web` | Look up current HTML, CSS, and browser API guidance |
| `/rcrdk-find-root-cause` | Diagnose a bug and propose a fix |
| `/rcrdk-write-tests` | Add tests and edge cases |
| `/rcrdk-tdd` | Test first, then code |
| `/rcrdk-refactor-code` | Restructure without changing behavior |
| `/rcrdk-write-docs` | Write docs, JSDoc, and decision records |
| `/rcrdk-manage-git` | Branches, commits, pull requests, conflicts |
| `/rcrdk-verify-fix` | Prove a fix works |
| `/rcrdk-summarize-delivery` | Close work with evidence and status |

### Review and quality

| Skill | Purpose |
| --- | --- |
| `/rcrdk-review-code` | Bugs, N+1 requests, maintainability |
| `/rcrdk-review-security` | Vulnerabilities by severity |
| `/rcrdk-review-logic` | Business rules against the requirement |
| `/rcrdk-optimize-performance` | Find and fix real bottlenecks |
| `/rcrdk-clean-code` | Remove vague or generated-looking code |
| `/rcrdk-coding-guidelines` | Karpathy's guidelines |

### Platform and data

| Skill | Purpose |
| --- | --- |
| `/rcrdk-manage-deployment` | CI/CD, environments, rollouts |
| `/rcrdk-monitor-production` | Observability, runbooks, post-mortems |
| `/rcrdk-model-data` | Schemas and data pipelines |

### Whole flows 👤

| Skill | Purpose |
| --- | --- |
| `/rcrdk-deliver-feature` | Plan, code, tests, and review in one request |
| `/rcrdk-debug-and-fix` | Diagnose, fix, and prove |
| `/rcrdk-hotfix` | One small urgent fix |
| `/rcrdk-review-code-and-security` | Both reviews in parallel, one list |
| `/rcrdk-check-project-rules` | Check a branch against every matching rule |
| `/rcrdk-fix-broken-tests` | Repair tests without touching production code |
| `/rcrdk-commit-changes` | Commit in small groups, tests last |
| `/rcrdk-docs-with-commit-message` | Update docs and draft a commit message |
| `/rcrdk-update-pipeline` | One CI/CD change |
| `/rcrdk-handle-incident` | Triage a production incident |

### Setup 👤

| Skill | Purpose |
| --- | --- |
| `/rcrdk-setup-project` | Write the project context |
| `/rcrdk-setup-dev-tools` | ESLint, Prettier, TypeScript, Husky, and more |
| `/rcrdk-index-codebase` | Index for the [Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp) |
| `/rcrdk-restart-dev` | Restart local services |
| `/rcrdk-update-agent-kit` | Install or update the kit |

## Rules

Rules live in [.claude/rules/rcrdk/](.claude/rules/rcrdk/). Only [core.md](.claude/rules/rcrdk/core.md) loads in every session. The others load when Claude opens a matching file.

| Loads for | Rules |
| --- | --- |
| Every session | `core` |
| TypeScript and React | `typescript`, `type-imports`, `imports`, `barrel-exports`, `naming-conventions`, `function-parameters`, `functional-programming`, `control-flow`, `constants-and-variables`, `optional-chaining`, `array-access`, `strict-equality`, `single-responsibility`, `file-size-limits`, `utility-functions`, `react-components` |
| TypeScript and JavaScript | [`data-fetching`](.claude/rules/rcrdk/data-fetching.md) (no N+1 requests), `security` |
| `**/src/**` (`project-structure` also for `app/**`) | `project-structure`, `file-naming`, `deduplication` |
| `*.spec.ts`, `*.spec.tsx` | `test-runner`, `test-approach`, `test-naming-and-structure`, `test-organization`, `test-mocks`, `test-date-mocks`, `test-element-selection`, `test-fixing` |
| Docs and Markdown | `documentation` |
| `package.json` | `package-installation` |
| Claude rules | `writing-rules` |

## Hook and permissions

| Command | Result |
| --- | --- |
| `gh`, `gh-myside`, `GH_CONFIG_DIR=… gh` | Blocked; Claude is told to use `zsh -ic 'gh-personal …'` |
| `git commit --no-verify`, `git push --no-verify`, any force push | Asks you |
| `git commit`, `git push` | Asks you, through `permissions.ask`, or the hook for `git -C <dir> commit` |

Commits and pushes ask in auto mode too; this was checked for `git commit` with Claude Code 2.1.318. In a run with nobody to ask, such as `claude -p`, they are refused.

These catch mistakes. They are **not a security boundary**: a script or an unusual command can get around them. The hook needs Node.js, and Claude Code must start at the project root to find it. If you do not use the `gh-personal` alias, remove the hook from `settings.json`, delete `.claude/hooks/rcrdk-guard-bash.mjs`, and edit the GitHub CLI section of `core.md`.

## Changing the kit

Edit files in `.claude/` directly. See [CLAUDE.md](CLAUDE.md) for the project rules and [writing-rules](.claude/rules/rcrdk/writing-rules.md) for the rule format.

- **New rule:** add `.claude/rules/rcrdk/<name>.md` with `paths`.
- **New skill:** add `.claude/skills/rcrdk-<name>/SKILL.md`. The `name` field must equal the folder name. The description says what it does and "Use when …", in 300 characters or less.

Add either one to the tables above, then:

```bash
node scripts/check-kit.mjs --write
```

```bash
node --test
```

## More

- [Foundations](docs/foundations.md): how the pieces connect
- [Flows and adoption](docs/flows-and-adoption.md): which skill to use when
- [Credits and licenses](.claude/skills/rcrdk-licenses.md)
