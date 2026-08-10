# Foundations

How agent-kit relates to Cursor and a consuming app. Tables for humans live in the [README](../README.md).

## Kit ↔ Cursor ↔ consumer

```mermaid
flowchart LR
  subgraph kit [agent-kit repository]
    rules[rules/*.mdc]
    personas[personas/*.md]
    commands[commands/*.md]
    skills[skills/*/SKILL.md]
  end
  subgraph consumer [consumer repo]
    ar[agents/rules]
    ap[agents/personas]
    ac[agents/commands]
    as[agents/skills]
  end
  subgraph cursor [Cursor]
    cr[.cursor/rules]
    ca[.cursor/agents]
    cc[.cursor/commands]
    cs[.cursor/skills]
  end
  subgraph claude [Claude Code]
    cla[.claude/agents]
  end
  rules --> ar --> cr
  personas --> ap --> ca
  ap --> cla
  commands --> ac --> cc
  skills --> as --> cs
```

Kit content is **copied into** the consumer under `agents/` as committed files — the left-hand arrows are a one-time copy, not a live link. The consumer's own `setup:agent-links` then points `.cursor/*` and `.claude/*` at those folders.

## Role separation

| Phase | Persona | Job |
| ----- | ------- | --- |
| Context | `/intake` | README → `project.mdc` |
| Design structure | `/architect` | System/module shape — no feature code |
| Spec | `/plan` | Ordered steps + Strict/Lean handoff — no implementation |
| Build | `/do` | Implement against the plan |
| Diagnose | `/debug` | Root cause + minimal fix |
| Quality | `/test`, `/review`, `/secure` | Tests, code review, security gate |
| Polish | `/refactor`, `/doc`, `/git` | Structure, docs, SCM |

Do not collapse plan and implement into one vague pass when the work is ambiguous — use `/plan` then `/do` (or `/rcrdk-full-delivery` for a Strict one-shot).

## Spec-first (light SDD)

1. Prefer a short written plan before non-trivial code.
2. Handoff checkboxes mirror **Strict** or **Lean** from `project.mdc` / [`workflow-orchestrator`](../rules/workflow-orchestrator.mdc).
3. `/secure` is never implicit when the change touches a sensitive surface.

## Honest delivery

[`honest-delivery`](../rules/honest-delivery.mdc) is always on: symptom / cause / evidence before claiming “fixed”, then the four close sections. See also `/rcrdk-honest-close`.

## Further reading

- [Flows and adoption](flows-and-adoption.md)
- [README](../README.md) — full tables (personas, macros, coding rules)
