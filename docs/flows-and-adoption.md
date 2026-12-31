# Flows and adoption

## Which skill when

| Situation | Path |
| --- | --- |
| Feature, Strict | `/rcrdk-deliver-feature`, or step by step as below |
| Small change, Lean | `/rcrdk-implement` → `/rcrdk-review-code` |
| Urgent small fix | `/rcrdk-hotfix` |
| Bug, cause unknown | `/rcrdk-find-root-cause` to understand it, `/rcrdk-debug-and-fix` to fix it |
| Continue a saved plan | `/rcrdk-implement continue docs/plans/<task>.md` |
| Vague request | `/rcrdk-clarify-requirements` → `/rcrdk-plan-task` |
| Choosing between features | `/rcrdk-prioritize-product` → `/rcrdk-plan-task` |
| Before merging | `/rcrdk-check-project-rules`, then `/rcrdk-review-code-and-security` |
| HTML, CSS, or browser API work | `/rcrdk-modern-web`, then `/rcrdk-implement`. Planning and code review also suggest it |
| Slow page or endpoint | `/rcrdk-optimize-performance` |
| Docs and commit message | `/rcrdk-docs-with-commit-message` |
| CI or deploy change | `/rcrdk-update-pipeline` |
| Production incident | `/rcrdk-handle-incident` |
| Data work | `/rcrdk-model-data`, with `/rcrdk-review-security` for personal data |

## Strict, step by step

```mermaid
flowchart TD
  A[Request] --> B{Structure decided?}
  B -->|no| C["/rcrdk-design-architecture"]
  B -->|yes| D["/rcrdk-plan-task"]
  C --> D
  D --> E["/rcrdk-implement"]
  E --> F["/rcrdk-find-root-cause, if something fails"]
  F --> G["/rcrdk-write-tests"]
  G --> R["/rcrdk-refactor-code, if useful"]
  R --> H["/rcrdk-review-code"]
  H --> I{Sensitive surface?}
  I -->|yes| J["/rcrdk-review-security"]
  I -->|no| K["/rcrdk-summarize-delivery"]
  J --> K
```

Strict or Lean is set in `.claude/rules/project.md`. Sensitive surfaces are listed in [core.md](../.claude/rules/rcrdk/core.md).

## Adopting the kit

1. Ask a Claude session to install it. See [quick start](../README.md#-quick-start).
2. Run `/rcrdk-setup-project` and check the values it marks as inferred.
3. Agree on Strict or Lean.
4. Optional: `/rcrdk-setup-dev-tools`, `/rcrdk-index-codebase`, and [browser control](browser-control.md).
5. Commit `.claude/` and `CLAUDE.md`.

## Moving from the old layout

Older versions kept content in `agents/` and linked `.claude/` and `.cursor/` to it. For each project:

1. Remove the links in `.claude/` and `.cursor/`, and the `CLAUDE.md` and `.cursorrules` links. The content stays in `agents/`.
2. Move files that exist only in this project out of `agents/`. Project rules go to `.claude/rules/`, as `.md` with `paths`. Project skills go to `.claude/skills/`.
3. Compare kit files the project edited with the new versions, and carry over what still matters.
4. Install the kit as described in [quick start](../README.md#-quick-start).
5. Rename `AGENTS.md` to `CLAUDE.md`, and remove the block between the `agent-kit-rules` markers and links into `agents/`.
6. Move `project.mdc` to `.claude/rules/project.md`, without its front matter.
7. Delete `agents/`, `scripts/setup-agent-links.mjs`, and the `setup:agent-links` script and anything that calls it, such as `predev`.
8. In `.gitignore`, remove the `.claude/*` and `CLAUDE.md` entries, so the new files are committed. In `.prettierignore`, replace the `agents/` entries with `.claude/`.
