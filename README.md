# Agent Kit

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Agent Kit: one .claude folder for Claude Code, with skills for each task, rules for each file type, review agents, a Git guard, and permissions">
</p>

Agent Kit is a ready-to-copy `.claude/` folder for [Claude Code](https://code.claude.com/docs), made for TypeScript and React projects. Claude then plans, builds, tests, and reviews the same way in every project, and asks before it does something risky.

| Part | What it does | When it works |
| --- | --- | --- |
| [37 skills](#skills) | Steps for one kind of task, such as planning or fixing a bug | You type `/rcrdk-…`, or Claude picks one that matches |
| [30 rules](#rules) | Standards for code, tests, docs, and security | One loads always, the others with matching files |
| [2 agents](#agents) | Independent code and security reviews | A skill starts them, or you ask |
| [1 hook and permissions](#hook-and-permissions) | Ask before risky Git commands, and block `.env` files | On every matching action |
| [3 MCP servers](#mcp-servers) | Search the code graph and control a browser | Optional; you install them |

Everything is a real file that each project owns: no symlinks, no build step, no package to install.

**Jump to:** [Quick start](#quick-start) · [Which skill?](#which-skill) · [Skills](#skills) · [Rules](#rules) · [Agents](#agents) · [MCP servers](#mcp-servers) · [Updating](#updating) · [For AI agents](#for-ai-agents)

## Quick start

You need [Claude Code](https://code.claude.com/docs), Git, and Node.js 22 or later.

**1. Clone the kit** once, next to your projects:

```bash
git clone https://github.com/rcrdk/agent-kit.git
```

**2. Ask Claude to install it.** Open Claude Code in your project and send this, with the path to your clone:

```text
Install the agent kit from ../agent-kit.
Follow .claude/skills/rcrdk-update-agent-kit/SKILL.md in that folder.
```

Claude keeps your files, merges `settings.json`, and does not commit. Review the diff.

**3. Set up the project.** Start a new session, accept the workspace trust prompt, and run:

```text
/rcrdk-setup-project
```

It writes your stack, commands, and conventions to `.claude/rules/project.md`, and a starter `CLAUDE.md` if there is none.

**4. Commit `.claude/`.** Add `.claude/settings.local.json` to `.gitignore`. If you use Prettier, add `.claude/` to `.prettierignore`; otherwise formatted kit files look edited in later updates.

**5. Work.** Describe the task in your own words, or name a skill:

```text
/rcrdk-debug-and-fix the cart total is wrong after removing an item
```

> [!NOTE]
> If you use several GitHub accounts, name the right one in `project.md`. Claude then checks it before it changes anything on GitHub.
>
> If `.claude/rules` in your project is a symlink into `agents/`, follow [moving from the old layout](docs/flows-and-adoption.md#moving-from-the-old-layout) first.

## Which skill?

| You want to | Start with |
| --- | --- |
| Build a feature from start to finish | `/rcrdk-deliver-feature` |
| Make a small, clear change | `/rcrdk-implement` |
| Turn a vague idea into a spec | `/rcrdk-clarify-requirements` |
| Fix a bug | `/rcrdk-debug-and-fix` |
| Understand a bug without changing code | `/rcrdk-find-root-cause` |
| Check a branch before merging | `/rcrdk-check-project-rules`, then `/rcrdk-review-code-and-security` |
| Commit finished work | `/rcrdk-commit-changes` |

This is the usual path for a feature. `/rcrdk-deliver-feature` covers it in one request, from planning on:

```mermaid
flowchart LR
  A["Clarify"] --> B["Plan"] --> C["Implement"] --> D["Test"] --> E["Review"] --> F["Summarize"]
  D -.->|fails| G["Find root cause"] -.-> C
  E -.->|issues| C
```

Plans with three or more steps are saved as a checklist, in `docs/plans/` unless the project has its own folder. Claude ticks each step when its check passes, so a new session can continue where the last one stopped:

```text
/rcrdk-implement continue docs/plans/checkout-coupon.md
```

Small changes need fewer steps. More paths are in [flows and adoption](docs/flows-and-adoption.md).

## Skills

A skill is a set of steps for one kind of task. Type `/rcrdk-` in Claude Code to see them all. Claude can also start a skill by itself when your request matches, except those marked 👤, which only you can start.

### Plan

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-clarify-requirements` | Asks one question at a time, then writes scope, behavior, and done criteria | A request is vague or has several readings |
| `/rcrdk-prioritize-product` | Weighs value, scope, and order between features | You are deciding what to build next |
| `/rcrdk-design-architecture` | Compares approaches and sets boundaries and interfaces, without feature code | The structure is undecided, or a change crosses modules |
| `/rcrdk-plan-task` | Breaks work into a saved checklist of steps and subtasks, with files and checks | A task has several steps, or the order is risky |
| `/rcrdk-modern-web` | Finds current HTML, CSS, and browser API guidance, with support and fallbacks | You plan, build, or review browser code |

### Build

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-implement` | Writes complete, working code | The requirement is clear |
| `/rcrdk-tdd` | Failing test, minimum code, then cleanup | Logic is critical or has many edge cases |
| `/rcrdk-write-tests` | Adds tests, with edge cases and failures | Existing or changed code lacks tests |
| `/rcrdk-refactor-code` | Splits, moves, and deduplicates code across functions and files, without changing behavior | Working code is duplicated, too long, or badly divided |
| `/rcrdk-clean-code` | Cleans in place: vague names, obvious comments, and needless abstractions | Working code looks generated or overcomplicated |
| `/rcrdk-write-docs` | Writes READMEs, feature docs, JSDoc, and decision records | Documentation is missing or out of date |
| `/rcrdk-manage-git` | Handles branches, commits, pull requests, and conflicts | You ask for Git or GitHub work |

### Fix and prove

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-find-root-cause` | Diagnoses a bug and proposes the smallest fix, without applying it | There is an error, or a bug that comes and goes |
| `/rcrdk-verify-fix` | Proves a fix with fresh evidence | Something is about to be called fixed |
| `/rcrdk-optimize-performance` | Measures, finds the bottleneck, and ranks changes | A page, endpoint, query, or bundle is slow |
| `/rcrdk-summarize-delivery` | Closes work with cause, evidence, status, and how to test | Work is complete |

### Review

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-review-code` | Finds bugs, N+1 requests, weak typing, and upkeep problems | Code is ready for review |
| `/rcrdk-review-security` | Ranks vulnerabilities by severity | A change touches sign-in, permissions, secrets, uploads, public APIs, or personal data |
| `/rcrdk-review-logic` | Compares code with its requirement | Business rules are complex |

### Platform and data

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-manage-deployment` | Designs or reviews CI/CD, environments, and rollouts | You work on workflows, Docker, or releases |
| `/rcrdk-monitor-production` | Plans observability, alerts, runbooks, and post-mortems | You work on metrics, logs, or reliability |
| `/rcrdk-model-data` | Designs schemas, pipelines, and data checks | You work on ETL, a warehouse, or large migrations |

### Whole flows

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-deliver-feature` 👤 | Plan, code, tests, and review in one request | You want the full Strict workflow |
| `/rcrdk-debug-and-fix` 👤 | Diagnoses, fixes, and proves | Something is broken and you want it fixed |
| `/rcrdk-hotfix` 👤 | One small fix, a quick check, and a short review | It is urgent and small |
| `/rcrdk-review-code-and-security` 👤 | Runs both review agents side by side and merges the findings | You are about to merge a sensitive change |
| `/rcrdk-check-project-rules` 👤 | Checks a branch against every matching rule and the docs | You prepare a branch for merging |
| `/rcrdk-fix-broken-tests` 👤 | Repairs outdated tests, and leaves a test failing when the code looks wrong | Tests fail after an intended change |
| `/rcrdk-commit-changes` 👤 | Commits in small groups, docs with their code, tests last, and never pushes | Changes are ready to commit |
| `/rcrdk-docs-with-commit-message` 👤 | Updates docs and drafts a commit message | A finished change needs docs |
| `/rcrdk-update-pipeline` 👤 | Makes one CI/CD change | You edit a workflow, Dockerfile, or release script |
| `/rcrdk-handle-incident` 👤 | Triages impact, causes, next actions, and rollback | Production is down, slow, or failing |

### Setup

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-setup-project` 👤 | Writes `project.md` and a starter `CLAUDE.md` | You add the kit, or the stack changes |
| `/rcrdk-setup-dev-tools` 👤 | Installs the ESLint, Prettier, TypeScript, commitlint, and Husky setup you choose | You start a project or align its tooling |
| `/rcrdk-index-codebase` 👤 | Indexes the project for the Codebase Memory MCP | You set up code search, or after large changes |
| `/rcrdk-restart-dev` 👤 | Stops local services, frees ports, and starts them again | The dev server is stuck or a port is taken |
| `/rcrdk-update-agent-kit` 👤 | Installs or updates the kit from a local clone and keeps your edits | The kit has new commits |

## Rules

A rule is a standard Claude follows while it works. Only `core` loads in every session. The others load when Claude opens a matching file, so they cost nothing until then.

### Loaded in every session

| Rule | What it is for |
| --- | --- |
| [`core`](.claude/rules/rcrdk/core.md) | Engineering basics, Git and GitHub limits, how to find code, when to use subagents, security, honest delivery, and the Strict and Lean workflows |

### Loaded with matching files

Open a group to see its rules.

<details>
<summary><strong>TypeScript: <code>*.ts</code> and <code>*.tsx</code></strong> · 11 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`typescript`](.claude/rules/rcrdk/typescript.md) | Type safety, `type` or `interface`, values that may be missing, and comments |
| [`imports`](.claude/rules/rcrdk/imports.md) | Aliases, and no wildcard imports |
| [`barrel-exports`](.claude/rules/rcrdk/barrel-exports.md) | Named exports only. Loads for `index.ts` and `index.tsx` |
| [`naming-conventions`](.claude/rules/rcrdk/naming-conventions.md) | Clear names for props, constants, and variables |
| [`constants-and-variables`](.claude/rules/rcrdk/constants-and-variables.md) | No magic numbers, named conditions, and return values |
| [`function-parameters`](.claude/rules/rcrdk/function-parameters.md) | One object for three or more arguments |
| [`functional-programming`](.claude/rules/rcrdk/functional-programming.md) | `const` and immutable data |
| [`control-flow`](.claude/rules/rcrdk/control-flow.md) | Early returns instead of nested `if` |
| [`single-responsibility`](.claude/rules/rcrdk/single-responsibility.md) | One job per function |
| [`file-size-limits`](.claude/rules/rcrdk/file-size-limits.md) | Components and functions under 100 lines |
| [`react-components`](.claude/rules/rcrdk/react-components.md) | Props, structure, styling, and accessibility. Loads for `*.tsx` |

</details>

<details>
<summary><strong>TypeScript and JavaScript</strong> · 2 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`data-fetching`](.claude/rules/rcrdk/data-fetching.md) | No N+1 requests |
| [`security`](.claude/rules/rcrdk/security.md) | Input validation, safe output, and API handlers |

</details>

<details>
<summary><strong>Files under <code>src/</code></strong> · 4 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`project-structure`](.claude/rules/rcrdk/project-structure.md) | Where code belongs. Also loads for `app/` |
| [`file-naming`](.claude/rules/rcrdk/file-naming.md) | kebab-case files and folders |
| [`deduplication`](.claude/rules/rcrdk/deduplication.md) | One shared helper for repeated logic |
| [`utility-functions`](.claude/rules/rcrdk/utility-functions.md) | Utilities as `const` arrow functions. Loads for `utils/` folders |

</details>

<details>
<summary><strong>Tests: <code>*.spec.*</code> and <code>*.test.*</code></strong> · 8 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`test-approach`](.claude/rules/rcrdk/test-approach.md) | Test behavior, not implementation |
| [`test-runner`](.claude/rules/rcrdk/test-runner.md) | Detect Vitest or Jest first |
| [`test-naming-and-structure`](.claude/rules/rcrdk/test-naming-and-structure.md) | How to name and lay out tests |
| [`test-organization`](.claude/rules/rcrdk/test-organization.md) | `it.each`, assertions, and snapshots |
| [`test-mocks`](.claude/rules/rcrdk/test-mocks.md) | Reuse shared mocks |
| [`test-date-mocks`](.claude/rules/rcrdk/test-date-mocks.md) | Freeze time |
| [`test-element-selection`](.claude/rules/rcrdk/test-element-selection.md) | Semantic queries first, then `data-testid` |
| [`test-fixing`](.claude/rules/rcrdk/test-fixing.md) | Decide whether the test or the code is wrong, and ask before accepting a bug |

</details>

<details>
<summary><strong>Other files</strong> · 4 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`documentation`](.claude/rules/rcrdk/documentation.md) | What to document and when. Loads for `docs/` |
| [`task-plans`](.claude/rules/rcrdk/task-plans.md) | Where plans are saved, and when a step is ticked. Loads for `plans/` folders |
| [`package-installation`](.claude/rules/rcrdk/package-installation.md) | Ask before changing dependencies, and pin versions. Loads for `package.json` |
| [`writing-rules`](.claude/rules/rcrdk/writing-rules.md) | How to write a rule. Loads for `.claude/rules/` |

</details>

Your project's own facts go in `.claude/rules/project.md`, which `/rcrdk-setup-project` creates.

## Agents

An agent, or subagent, works in its own context and returns only its findings. That gives a review fresh eyes, and keeps the main conversation small.

| Agent | What it does | Use it when |
| --- | --- | --- |
| [`rcrdk-reviewer`](.claude/agents/rcrdk-reviewer.md) | Reviews a diff for bugs, N+1 requests, and upkeep problems | You want an independent code review |
| [`rcrdk-security-reviewer`](.claude/agents/rcrdk-security-reviewer.md) | Reviews a diff for vulnerabilities | A diff touches sign-in, permissions, secrets, uploads, public APIs, or personal data |

`/rcrdk-review-code-and-security` starts both at the same time. To start one, ask for it by name: "use rcrdk-reviewer on this branch".

Both can only read and search files. They cannot edit, run commands, or use MCP servers, so Claude passes them the diff.

Claude can also give large, independent steps of a plan to general subagents. The rule for when is in [core](.claude/rules/rcrdk/core.md).

## MCP servers

An MCP server gives Claude extra tools. These are the ones the kit is written to work with. All are optional, and the kit does not install them.

| Server | What it is for | Use it when | Permission |
| --- | --- | --- | --- |
| [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp) | A graph of the code: structure, symbols, callers, and impact | Always, before reading files | Free to use |
| [Chrome DevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Controls Chrome, and reads console, network, and performance | You need to see a page work, or find out why it is slow | Ask once per session |
| [Playwright](https://github.com/microsoft/playwright-mcp) | Controls Chrome, Firefox, or WebKit | The project already uses Playwright, or you need another browser | Ask once per session |

**Codebase Memory: graph first.** Claude asks the graph where something is and what depends on it, then opens only the files it needs. This uses fewer tokens than reading files to search. Set it up with `/rcrdk-index-codebase`, and run that again after large changes. The index stays outside the repository, in `~/.cache/codebase-memory-mcp/`. Setup, storage, and upgrades are in [code index](docs/code-index.md).

**Browsers: allow them per session.** Page snapshots, screenshots, and traces can use many tokens, so the skills ask before the first use in a session. Install Chrome DevTools or Playwright, not both. Setup and safety are in [browser control](docs/browser-control.md).

## Hook and permissions

| Command | Result |
| --- | --- |
| Skipping Git hooks: `--no-verify`, `HUSKY=0`, `core.hooksPath` | Asks you |
| Force pushes, and deleting remote branches, also with `gh pr close --delete-branch` | Asks you |
| Discarding local work: `git reset --hard`, `git clean -f`, `git checkout <file>`, `git restore`, `git stash drop`, `git worktree remove --force`, and deleting or overwriting a branch with `git branch -D`, `-f`, or `-M`, `git checkout -B`, or `git switch -C` | Asks you |
| `gh pr merge`, `gh repo delete` and other `gh … delete` commands, and the same through `gh api` | Asks you |
| `gh repo archive`, `gh repo edit --visibility` | Asks you |
| Reading or editing `.env`, `.env.local`, `.env.*.local`, and `.env.` with `production`, `prod`, `staging`, `preview`, `development`, `dev`, or `test` | Blocked by `permissions.deny`, at any depth. `.env.example` stays readable |
| `git commit`, `git push` | Asks you, through `permissions.ask`, or the hook for `git -C <dir> commit` |

Commits and pushes ask in auto mode too; this was checked for `git commit` with Claude Code 2.1.318. In a run with nobody to ask, such as `claude -p`, they are refused.

These catch mistakes. They are **not a security boundary**: a script or an unusual command can get around them. A recursive `grep`, for example, can still read an `.env` file. The hook needs Node.js, and Claude Code must start at the project root to find it.

## Updating

Pull the kit clone, then in the project run:

```text
/rcrdk-update-agent-kit ../agent-kit
```

`.claude/agent-kit.json` in each project records the kit commit it came from. Claude compares that commit with the current one, so it can tell the kit's changes from yours. It shows the list and waits for your approval.

| File in the project | What happens |
| --- | --- |
| New in the kit | Added |
| Not edited | Updated, or removed if the kit removed it |
| Edited, and the kit did not change it | Kept |
| Edited, and the kit changed it too | Claude asks: keep, take, or merge |
| Deleted by you | Stays deleted |

Only committed kit content is copied. Commit or stash your own `.claude/` changes first, so Git can undo the update.

## What belongs to whom

| Path | Owner |
| --- | --- |
| `.claude/**/rcrdk*`, `.claude/agent-kit.json` | Kit |
| `.claude/settings.json` | Shared |
| `CLAUDE.md`, `.claude/rules/project.md`, everything else | Project |

## For AI agents

If you are an AI agent reading this repository, start here:

| Your task | Read first |
| --- | --- |
| Install or update the kit in a project | [rcrdk-update-agent-kit](.claude/skills/rcrdk-update-agent-kit/SKILL.md). Follow it from the project root |
| Change the kit itself | [CLAUDE.md](CLAUDE.md), then [writing-rules](.claude/rules/rcrdk/writing-rules.md) for rules |
| Find a skill or rule | The tables above. Files are `.claude/skills/<name>/SKILL.md` and `.claude/rules/rcrdk/<name>.md` |
| Know what always applies | [core.md](.claude/rules/rcrdk/core.md) |

- Copy the whole `.claude/` folder, not single skills: skills link to rules and to each other.
- In a project, names that start with `rcrdk` belong to the kit. Everything else belongs to the project.
- 👤 marks skills with `disable-model-invocation: true`. Suggest them, and start one only when the user asks.

## Changing the kit

Edit files in `.claude/` directly. See [CLAUDE.md](CLAUDE.md) for the project rules and [writing-rules](.claude/rules/rcrdk/writing-rules.md) for the rule format.

- **New rule:** add `.claude/rules/rcrdk/<name>.md` with `paths`.
- **New skill:** add `.claude/skills/rcrdk-<name>/SKILL.md`. The `name` field must equal the folder name. The description says what it does and "Use when …", in 300 characters or less.
- **New agent:** add `.claude/agents/rcrdk-<name>.md` with only the tools it needs.

Add it to the tables above, then run both checks. GitHub runs them on every pull request too.

```bash
node scripts/check-kit.mjs
```

```bash
node --test
```

## More

- [Foundations](docs/foundations.md): how the pieces connect
- [Flows and adoption](docs/flows-and-adoption.md): which skill to use when
- [Code index](docs/code-index.md): Codebase Memory MCP setup and storage
- [Browser control](docs/browser-control.md): Chrome DevTools and Playwright MCP setup
- [Credits and licenses](.claude/skills/rcrdk-licenses.md) of the projects some skills are adapted from

## License

[MIT](LICENSE). The adapted parts keep the licenses listed in the credits.
