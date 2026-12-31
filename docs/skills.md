# Skills

A skill is a set of steps for one kind of task. Type `/rcrdk-` in Claude Code to see them all. Claude can also start a skill by itself when your request matches, except those marked 👤, which only you can start.

## Plan

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-clarify-requirements` | Asks one question at a time, then writes scope, behavior, and done criteria | A request is vague or has several readings |
| `/rcrdk-prioritize-product` | Weighs value, scope, and order between features | You are deciding what to build next |
| `/rcrdk-design-architecture` | Compares approaches and sets boundaries and interfaces, without feature code | The structure is undecided, or a change crosses modules |
| `/rcrdk-plan-task` | Breaks work into a saved checklist of steps and subtasks, with files and checks | A task has several steps, or the order is risky |
| `/rcrdk-modern-web` | Finds current HTML, CSS, and browser API guidance, with support and fallbacks | You plan, build, or review browser code |

## Build

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-implement` | Writes complete, working code | The requirement is clear |
| `/rcrdk-tdd` | Failing test, minimum code, then cleanup | Logic is critical or has many edge cases |
| `/rcrdk-write-tests` | Adds tests, with edge cases and failures | Existing or changed code lacks tests |
| `/rcrdk-refactor-code` | Splits, moves, and deduplicates code across functions and files, without changing behavior | Working code is duplicated, too long, or badly divided |
| `/rcrdk-clean-code` | Cleans in place: vague names, obvious comments, and needless abstractions | Working code looks generated or overcomplicated |
| `/rcrdk-write-docs` | Writes READMEs, feature docs, JSDoc, and decision records | Documentation is missing or out of date |
| `/rcrdk-manage-git` | Handles branches, commits, pull requests, and conflicts | You ask for Git or GitHub work |

## Fix and prove

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-find-root-cause` | Diagnoses a bug and proposes the smallest fix, without applying it | There is an error, or a bug that comes and goes |
| `/rcrdk-verify-fix` | Proves a fix with fresh evidence | Something is about to be called fixed |
| `/rcrdk-optimize-performance` | Measures, finds the bottleneck, and ranks changes | A page, endpoint, query, or bundle is slow |
| `/rcrdk-summarize-delivery` | Closes work with cause, evidence, status, and how to test | Work is complete |

## Review

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-review-code` | Finds bugs, N+1 requests, weak typing, and upkeep problems | Code is ready for review |
| `/rcrdk-review-security` | Ranks vulnerabilities by severity | A change touches sign-in, permissions, secrets, uploads, public APIs, or personal data |
| `/rcrdk-review-logic` | Compares code with its requirement | Business rules are complex |

## Platform and data

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-manage-deployment` | Designs or reviews CI/CD, environments, and rollouts | You work on workflows, Docker, or releases |
| `/rcrdk-monitor-production` | Plans observability, alerts, runbooks, and post-mortems | You work on metrics, logs, or reliability |
| `/rcrdk-model-data` | Designs schemas, pipelines, and data checks | You work on ETL, a warehouse, or large migrations |

## Whole flows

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

## Setup

| Skill | What it does | Use it when |
| --- | --- | --- |
| `/rcrdk-setup-project` 👤 | Writes `project.md` and a starter `CLAUDE.md` | You add the kit, or the stack changes |
| `/rcrdk-setup-dev-tools` 👤 | Installs the ESLint, Prettier, TypeScript, commitlint, and Husky setup you choose | You start a project or align its tooling |
| `/rcrdk-index-codebase` 👤 | Indexes the project for the Codebase Memory MCP | You set up code search, or after large changes |
| `/rcrdk-restart-dev` 👤 | Stops local services, frees ports, and starts them again | The dev server is stuck or a port is taken |
| `/rcrdk-update-agent-kit` 👤 | Installs or updates the kit from a local clone and keeps your edits | The kit has new commits |
