# Foundations

How the pieces of agent-kit work together. The full lists are in [skills](skills.md) and [rules](rules.md).

## The pieces

| Piece | Answers | Loaded |
| --- | --- | --- |
| Rules | What does good look like? | `core.md` always, the others for matching files |
| Skills | How is this task done? | When you type the command, or when Claude matches the description |
| Subagents | Who checks it with fresh eyes? | When a skill starts them, or for large independent steps |
| Hook and permissions | What must not happen by accident? | On every Bash command |

```mermaid
flowchart LR
  request[Your request] --> skill["Skill: /rcrdk-*"]
  core[core.md] --> skill
  project[project.md] --> skill
  skill -->|opens files| scoped[Scoped rules]
  skill -->|links to| scoped
  skill --> bash[Bash command]
  bash --> guard{Hook and permissions}
  guard --> result[Runs, asks, or is blocked]
```

## How skills use rules

1. `core.md` is always loaded, so every skill follows it.
2. Scoped rules load when Claude opens a matching file, whichever skill is running.
3. Skills that need a rule before any file is open link to it. A review that only reads a diff would otherwise miss it.

A standard is written once, in a rule. Skills link to it.

## One job per skill

| Phase | Skill | Does not |
| --- | --- | --- |
| Context | `/rcrdk-setup-project` | Change code |
| Structure | `/rcrdk-design-architecture` | Write feature code |
| Steps | `/rcrdk-plan-task` | Write code |
| Build | `/rcrdk-implement` | Widen the scope |
| Diagnose | `/rcrdk-find-root-cause` | Apply the fix |
| Check | `/rcrdk-write-tests`, `/rcrdk-review-code`, `/rcrdk-review-security` | Reviews do not edit code |
| Finish | `/rcrdk-verify-fix`, `/rcrdk-summarize-delivery` | Claim more than the evidence shows |

When work is unclear, plan before implementing.

## Honest delivery

Nothing is called fixed until symptom, cause, and evidence agree. [core.md](../.claude/rules/rcrdk/core.md) holds the short version and [honest delivery](../.claude/skills/rcrdk-verify-fix/references/honest-delivery.md) the full one.

## Why one copied folder

Each project owns its copy and can change it. Nothing is fetched or linked, so a fresh clone works at once. The kit commit recorded in `agent-kit.json` lets a later update tell the kit's changes from the project's.
