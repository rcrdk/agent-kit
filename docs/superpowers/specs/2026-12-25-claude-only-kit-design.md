# Claude-only, copy-ready agent-kit

Status: approved · 2026-12-25

Items marked **(call)** are proposals made while writing this document, not decisions Ricardo stated.

## Intent

Make agent-kit a folder that can be copied into a project and works in Claude Code immediately, with no symlinks and no linking step.

Decided by Ricardo:

- No symlinks. The kit is ready to copy.
- Claude Code only. Codex was considered and dropped. Cursor support is removed.
- Every skill callable with `/` starts with `rcrdk-`.
- A new rule prevents N+1 calls, mostly on the front end.
- Four upgrades are included: slim always-on rules, merged duplicate roles, enforcing hooks, safe updates.
- The repository docs are updated in the same change.

## Problems in the current kit

- Consumers need `setup:agent-links`, which creates ten symlinks, all gitignored. A fresh clone has no working kit until the script runs.
- Claude Code documents only `.md` files with a `paths` field for `.claude/rules/`. The kit ships `.mdc` with `globs`, so scoped rules never load automatically in Claude. Always-on rules arrive only through `@` imports.
- Always-on rules total about 41 KB in every session, plus the 5.8 KB shared `AGENTS.md` body.
- Personas are installed as subagents. `/do` or `/secure` is not a real slash command; it works only because a rule describes the routing.
- `code-reviewer`, `debugger`, and `security-reviewer` exist as both a persona and a skill, with different text.
- Setup overwrites every kit-owned file, including deliberate local edits.

## Goals

- `cp -R agent-kit/.claude my-project/` gives a working kit in a project that has no `.claude/`.
- Kit files never mix with project files, so either can change independently.
- Always-on kit rules stay at or below 8 KB.

## Non-goals

- Codex, Cursor, or other tools.
- Publishing as a Claude Code plugin. Commands would become `/plugin:skill`, not `/rcrdk-*`.
- Changing consumer repositories. That is separate work after this lands.
- Compatibility with the old `agents/` layout, in line with the kit's own principles.

## Anti-goals

- A build step between editing and copying.
- Silently overwriting a project's local edits.
- A smaller kit that drops a safety rule. Condensing may shorten a rule, not remove what it forbids.

## Approaches

| Approach | Trade-off | Outcome |
| --- | --- | --- |
| One real `.claude/` folder, edited and copied as is | No duplication; serves one tool only | **Chosen**: follows from "Claude only" |
| One source built into a committed `dist/` | Serves several tools; adds a build and stale-output risk | Not needed for one tool |
| Claude Code plugin | Built-in updates; forces `/plugin:skill` names | Conflicts with the `rcrdk-` prefix |

## Design

### Repository layout

```text
agent-kit/
├── .claude/                      # copy this
│   ├── agent-kit.json            # version + file hashes
│   ├── settings.json             # permissions + hook registration
│   ├── rules/rcrdk/*.md          # kit-owned rules
│   ├── skills/rcrdk-*/SKILL.md   # every slash command
│   ├── agents/rcrdk-*.md         # two read-only reviewers
│   └── hooks/rcrdk-guard-bash.mjs
├── scripts/
│   ├── install.mjs               # install or update a project
│   └── check-kit.mjs             # validate; --write refreshes hashes
├── tests/
├── docs/
├── CLAUDE.md                     # guidance for working on agent-kit
└── README.md
```

The kit's own `.claude/` is also active while editing agent-kit, so the kit is exercised on itself.

Removed: `rules/`, `personas/`, `commands/`, `skills/`, `agents-md/`, `templates/`, `scripts/setup-consumer.mjs`, `scripts/check-rules.mjs`. Useful content moves first. Templates move beside the skill that uses them, so a copied skill is self-contained:

- `templates/dx/` → `skills/rcrdk-setup-dev-tools/templates/`
- project and `CLAUDE.md` templates → `skills/rcrdk-setup-project/templates/`
- `templates/mcp.json` → `skills/rcrdk-index-codebase/templates/`

### Ownership in a consumer

- Kit-owned: `agent-kit.json` and everything named `rcrdk` or `rcrdk-*` under `.claude/`.
- Shared: `.claude/settings.json`. The installer adds missing entries and never removes any.
- Project-owned: `CLAUDE.md`, `.claude/rules/project.md`, and any other file.

`/rcrdk-setup-project` creates `CLAUDE.md` when missing and writes `.claude/rules/project.md`, which replaces `project.mdc`. That file has no `paths`, so Claude loads it at launch without an instruction to go and read it.

All kit files are committed in the consumer. Nothing is gitignored except `.claude/settings.local.json` and `.codebase-memory/`.

### Skills

All 14 commands, 16 personas, and 10 skills become skills. Merging the three duplicates leaves 37. The directory name and `name` field always match.

Names say what the skill does, usually verb then object. Well-known terms (`tdd`, `hotfix`) stay.

**Personas**

| Current | New | Purpose |
| --- | --- | --- |
| `/intake` | `/rcrdk-setup-project` | Read the README and set up project context |
| `/architect` | `/rcrdk-design-architecture` | Decide system structure, no feature code |
| `/plan` | `/rcrdk-plan-task` | Plan steps before coding |
| `/do` | `/rcrdk-implement` | Write the code |
| `/review` | `/rcrdk-review-code` | Review for bugs and maintainability |
| `/debug` | `/rcrdk-find-root-cause` | Diagnose a problem and propose a minimal fix |
| `/test` | `/rcrdk-write-tests` | Add tests and edge cases |
| `/secure` | `/rcrdk-review-security` | Look for vulnerabilities |
| `/refactor` | `/rcrdk-refactor-code` | Restructure without changing behavior |
| `/doc` | `/rcrdk-write-docs` | Write docs and JSDoc |
| `/git` | `/rcrdk-manage-git` | Branches, commits, PRs, conflicts |
| `/restart` | `/rcrdk-restart-dev` | Restart local services |
| `/devops` | `/rcrdk-manage-deployment` | CI/CD, environments, deploys |
| `/sre` | `/rcrdk-monitor-production` | Observability and post-mortems |
| `/data` | `/rcrdk-model-data` | Data models and pipelines |
| `/product` | `/rcrdk-prioritize-product` | Prioritization and roadmap |

**Bundled skills**

| Current | New | Purpose |
| --- | --- | --- |
| `clean` | `/rcrdk-clean-code` | Remove vague or AI-looking code |
| `evidence-verifier` | `/rcrdk-verify-fix` | Prove a fix works |
| `interviewer` | `/rcrdk-clarify-requirements` | Ask questions before building |
| `karpathy-guidelines` | `/rcrdk-coding-guidelines` | Karpathy guidelines |
| `logic-reviewer` | `/rcrdk-review-logic` | Check business rules and edge cases |
| `performance` | `/rcrdk-optimize-performance` | Find and fix bottlenecks |
| `tdd` | `/rcrdk-tdd` | Test first, then code |

The Karpathy skill keeps its MIT notice.

**Commands**

| Current | New | Purpose |
| --- | --- | --- |
| `/rcrdk-commit-unstaged` | `/rcrdk-commit-changes` | Commit changes in small groups |
| `/rcrdk-debug-and-fix` | `/rcrdk-debug-and-fix` | Diagnose, then apply the fix |
| `/rcrdk-document-commit` | `/rcrdk-docs-with-commit-message` | Update docs and draft a commit message |
| `/rcrdk-dual-review` | `/rcrdk-review-code-and-security` | Both reviews together |
| `/rcrdk-fix-tests` | `/rcrdk-fix-broken-tests` | Repair failing tests only |
| `/rcrdk-full-delivery` | `/rcrdk-deliver-feature` | Plan through review in one request |
| `/rcrdk-honest-close` | `/rcrdk-summarize-delivery` | What changed, with evidence |
| `/rcrdk-hotfix` | `/rcrdk-hotfix` | Small urgent fix |
| `/rcrdk-index-codebase` | `/rcrdk-index-codebase` | Index for codebase memory |
| `/rcrdk-platform-pipeline` | `/rcrdk-update-pipeline` | CI/CD-only change |
| `/rcrdk-prod-incident` | `/rcrdk-handle-incident` | Triage a production incident |
| `/rcrdk-review-rules` | `/rcrdk-check-project-rules` | Check a branch against project rules |
| `/rcrdk-setup-agent-kit` | `/rcrdk-update-agent-kit` | Install or update the kit |
| `/rcrdk-setup-dx` | `/rcrdk-setup-dev-tools` | ESLint, Prettier, Husky and similar |

Merging keeps the more complete process and adds what only the other version had:

- `rcrdk-review-code`: skill version, plus the security-gate handoff from the persona.
- `rcrdk-find-root-cause`: skill process and regression test, plus the triad table, closing status, and "no stack trace" steps from the persona.
- `rcrdk-review-security`: skill version, plus the gate section from the persona.

**(call)** The former commands except `rcrdk-summarize-delivery`, plus `rcrdk-setup-project` and `rcrdk-restart-dev` (15 skills), set `disable-model-invocation: true`: only the user starts them. The other 22 stay available to Claude because other skills use them; `rcrdk-implement` and `rcrdk-verify-fix` close with `rcrdk-summarize-delivery`. Suggesting a disabled skill to the user is fine. A macro must never depend on a disabled skill.

The `/agents` listing is removed; Claude Code's own skill list covers it.

#### Descriptions

Claude Code lists skill descriptions in the `/` menu, and Claude uses them to decide when to load a skill by itself. Each one therefore:

- says what the skill does, then "Use when ..." with words a user would really type
- says what it is not for when a neighbor is close, such as `rcrdk-find-root-cause` and `rcrdk-debug-and-fix`
- does not start with "Activated with /..."
- stays at or below 300 characters **(call)**

Example: `Finds the root cause of a bug and proposes a minimal fix without applying it. Use when there is an error, stack trace, failing behavior, or intermittent bug. To also apply the fix, use rcrdk-debug-and-fix.`

Skills with `disable-model-invocation: true` still show their description to the user in the menu, but Claude does not see it.

### Reference material

Ricardo asked for the skills to draw on Karpathy Guidelines, superpowers, and caveman.

**(call)** They are sources to adapt, not dependencies. A kit skill never tells Claude to load `superpowers:*` or `caveman:*`, so a copied kit works without those plugins. Take the principle and rewrite it briefly in the kit's own voice; do not paste whole files. Superpowers skills run up to about 20 KB each, and most kit skills are under 5 KB.

| Kit skill | Draws on | What to take |
| --- | --- | --- |
| `core.md`, `rcrdk-implement` | Karpathy; caveman `lean-build`, `surgical-patch` | State assumptions, minimum code, touch only what the task needs, define success first, stop when it passes |
| `rcrdk-plan-task` | superpowers `writing-plans` | Right-sized tasks, exact files, a check for each step, self-review |
| `rcrdk-clarify-requirements` | superpowers `brainstorming` | Read the project before asking, one question at a time, approval before building |
| `rcrdk-find-root-cause` | superpowers `systematic-debugging`; caveman `investigate-first` | No fix without a root cause; rank hypotheses by evidence and by how cheaply they can be disproved |
| `rcrdk-tdd`, `rcrdk-write-tests` | superpowers `test-driven-development` | Watch the test fail before writing code |
| `rcrdk-verify-fix`, `rcrdk-summarize-delivery` | superpowers `verification-before-completion`; caveman `verify-and-stop` | No completion claim without fresh evidence; stop when proof is complete |
| `rcrdk-refactor-code` | caveman `safe-refactor` | Same proof before and after; one boundary at a time |
| `rcrdk-review-code` | caveman `caveman-review`; superpowers `requesting-code-review` | One finding per line: location, problem, fix; full prose for security |
| `rcrdk-manage-git`, `rcrdk-commit-changes` | caveman `caveman-commit` | Short subject; body only when the reason is not obvious |

The kit's rules win on conflict. In particular, no skill commits on its own, even where a source says to.

Caveman's speaking style is not adopted: kit skills use short, normal sentences, and output style stays each user's choice.

Credits and license notices go in `.claude/skills/rcrdk-licenses.md`, so they travel with a copy. It names each source and version, and includes the license text for anything adapted closely. Confirm the upstream copyright notice for Karpathy Guidelines while doing this: the current file says only `license: MIT`.

### Subagents

**(call)** Only two remain: `rcrdk-reviewer` and `rcrdk-security-reviewer`. Each has read-only tools and preloads its matching skill through `skills:`, so the instructions exist once. `/rcrdk-review-code-and-security` runs both. Other personas gain nothing from a separate context.

### Rules

Rules become `.md`. `globs` becomes `paths`; `alwaysApply` and other unused fields go.

One always-on file, `core.md`, holds in condensed form:

- engineering principles from `agents-md/base.md`
- never commit or push unless asked
- `gh-personal` only
- ask before adding a dependency; detect the package manager
- symptom / cause / evidence, and the four closing sections
- no secrets, and the `/rcrdk-review-security` gate
- codebase-memory before text search, when that server is available
- search for existing code before writing new code
- commit message format
- Strict/Lean pipelines using the new names

Full versions move to where they apply:

| Rule | Destination |
| --- | --- |
| `project-structure`, `file-naming`, `deduplication` | `paths: src/**` |
| `security` | `paths: **/*.{ts,tsx,js,jsx}` |
| `documentation` | `paths: docs/**`, `**/*.md` |
| `package-installation` | `paths: **/package.json` |
| `commit-messages` | reference file in `rcrdk-manage-git` |
| `honest-delivery` | reference file in `rcrdk-verify-fix` |
| `ask-before-commit`, `github-cli`, `codebase-memory-first`, `workflow-orchestrator` | condensed into `core.md` |
| `cursor-rules` | rewritten as `writing-rules.md`, `paths: .claude/rules/**` |

The other scoped rules keep their existing patterns as `paths`.

### How skills and rules connect

Rules say what good code looks like. Skills say how to do a task. A skill names a rule instead of repeating it, so each standard is written once.

| Connection | When it applies |
| --- | --- |
| `core.md` | Always loaded, so every skill follows it |
| Scoped rules | Claude loads them when it reads or edits a matching file, whichever skill is running |
| Direct link | A skill that depends on a rule links to it and tells Claude to read it |

Direct links are needed because reading only a `git diff` opens no matching file, so scoped rules may not load:

- `rcrdk-check-project-rules`: every rule whose `paths` match the changed files, plus the project's own rules
- `rcrdk-review-code`: `data-fetching.md`, and other rules matching the changed files
- `rcrdk-optimize-performance`: `data-fetching.md`
- `rcrdk-review-security`: `security.md`
- `rcrdk-write-tests`, `rcrdk-fix-broken-tests`, `rcrdk-tdd`: the `test-*` rules
- `rcrdk-write-docs`: `documentation.md`

The two reviewer subagents follow the same links through their preloaded skills. `check-kit.mjs` fails when a linked rule does not exist.

### N+1 rule

New `data-fetching.md`, scoped to `**/*.{ts,tsx,js,jsx}`:

- The number of requests must not grow with the number of items shown.
- Do not fetch inside a list-item component or call a query hook per row. The parent fetches the collection and passes data down.
- `Promise.all(ids.map(fetchOne))` is still N+1. Running in parallel hides the delay, not the request count.
- Prefer, in order: fields included in the list response, one batch request by ids, then a server-side aggregate.
- When no batch endpoint exists, say so and propose one. Do not quietly ship the loop. If it is accepted, limit concurrency and record why.
- For bulk changes, send one bulk mutation and invalidate the cache once.
- Fetching details on demand (opening a row, hovering, entering the viewport) is allowed when it is bounded and cached. Several components sharing one cached query key are not N+1.
- On the server, do not query inside a loop. Use a join, an `IN` query, the ORM's relation loading, or a per-request loader.
- Request waterfalls are a separate problem: start independent requests together.
- For a list that loads related data, test that the request count is the same for 1 item and for many.

It includes one good and one bad React example. `rcrdk-review-code`, `rcrdk-optimize-performance`, and `rcrdk-check-project-rules` check it. Unbounded N+1 is reported as Critical, otherwise Important.

### Enforcement

`settings.json` keeps `git commit` and `git push` under `permissions.ask`. Claude Code recommends permissions over hooks for this.

One `PreToolUse` hook on `Bash`, a Node script with no dependencies, handles what permission patterns express poorly:

| Command | Result |
| --- | --- |
| `gh`, `gh-myside`, or `GH_CONFIG_DIR=… gh` | Denied, with the correct `gh-personal` form |
| `zsh -ic 'gh-personal …'` | Allowed through |
| `git commit` or `git push` with `--no-verify`; force push | Ask |

The hook matches commands, not mentions: `grep gh file` and `echo "gh pr"` pass. It is a guard against mistakes, not a security boundary, and the README says so. N+1 stays a rule and a review check because text matching would produce false alarms.

### Safe updates

`agent-kit.json` records the kit version and a SHA-256 for each kit-owned file. It travels with a plain copy, so later updates have a baseline.

`node scripts/install.mjs <project> [--dry-run] [--force <path>]`:

| State in the project | Action |
| --- | --- |
| Missing, never installed | Add |
| Unchanged since install | Update |
| Edited locally, kit unchanged | Keep |
| Edited locally, kit also changed | Keep, report as conflict, exit code 1 |
| Deleted locally | Leave deleted and report |
| Removed from the kit, unchanged locally | Delete |
| Removed from the kit, edited locally | Keep and report |

A conflict keeps its old baseline hash, so it is reported again until resolved. `--force <path>` takes the kit version of one file.

**Symlink guard:** existing consumers have `.claude/rules` and similar paths as symlinks into `agents/`. Copying over them would write through the links. The installer stops before writing anything, lists the links, and prints the cleanup steps. The README gives the same warning for plain `cp`.

`/rcrdk-update-agent-kit` becomes a short wrapper: find the kit clone, dry-run, show the result, then install.

### Validation

`check-kit.mjs` fails on:

- any symlink in the repository, or any `.mdc` file
- a kit skill that references `superpowers:` or `caveman:`
- a skill without the `rcrdk-` prefix, or whose `name` differs from its directory
- a kit rule other than `core.md` without `paths`
- `core.md` above 8 KB
- a description that is missing, over 300 characters, or starts with "Activated with"
- dead relative links, or a `/rcrdk-*` reference to a skill that does not exist
- a skill that tells Claude to invoke a skill marked `disable-model-invocation`
- stale hashes in `agent-kit.json`
- the package-manager and test-runner checks that exist today

`node --test` covers the installer states above, the symlink guard, settings merging, and the hook's allowed, denied, and ask cases.

### Documentation

Rewrite `README.md`, `docs/foundations.md`, and `docs/flows-and-adoption.md` for Claude only: copy-first quick start, new layout, prefixed names, update flow, and hook limits. Remove Cursor references everywhere, including `templates/dx`, unless they describe the editor rather than the agent.

## Acceptance

1. `check-kit.mjs` and `node --test` pass.
2. Copying `.claude/` into an empty test project shows `/rcrdk-*` commands in Claude Code.
3. In that project, `core.md` loads at launch, and `data-fetching.md` loads after a `.tsx` file is read.
4. `git commit` prompts, and plain `gh` is denied, in a real session. Confirm the behavior in auto mode too; the documentation read so far does not fully settle it.
5. An update keeps a locally edited rule and reports it.

## After this lands

`rcrdk.dev`, `saas-template`, and `utils` still use the old `agents/` layout. Each needs one change: remove the links and `agents/`, install the kit, rename `AGENTS.md` to `CLAUDE.md` and drop its generated rules block, convert `project.mdc` if present, and remove `setup:agent-links` from `package.json`. Project-only files in `agents/` must be moved first.

`saas-template` needs the most care. It has its own `project.mdc` and `abacatepay` skill, and its copies of three rules (`constants-and-variables`, `documentation`, `project-structure`) and two commands (`rcrdk-review-rules`, `rcrdk-setup-dx`) differ from the kit. The other two differ only in README files.

## Left to the builder

Exact wording of condensed rules, script internals, and test fixtures.
