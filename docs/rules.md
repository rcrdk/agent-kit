# Rules

A rule is a standard Claude follows while it works. Only `core` loads in every session. The others load when Claude opens a matching file, so they cost nothing until then.

## Loaded in every session

| Rule | What it is for |
| --- | --- |
| [`core`](../.claude/rules/rcrdk/core.md) | Engineering basics, Git and GitHub limits, how to find code, when to use subagents, security, honest delivery, and the Strict and Lean workflows |

## Loaded with matching files

Open a group to see its rules.

<details>
<summary><strong>TypeScript: <code>*.ts</code> and <code>*.tsx</code></strong> · 11 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`typescript`](../.claude/rules/rcrdk/typescript.md) | Type safety, `type` or `interface`, values that may be missing, and comments |
| [`imports`](../.claude/rules/rcrdk/imports.md) | Aliases, and no wildcard imports |
| [`barrel-exports`](../.claude/rules/rcrdk/barrel-exports.md) | Named exports only. Loads for `index.ts` and `index.tsx` |
| [`naming-conventions`](../.claude/rules/rcrdk/naming-conventions.md) | Clear names for props, constants, and variables |
| [`constants-and-variables`](../.claude/rules/rcrdk/constants-and-variables.md) | No magic numbers, named conditions, and return values |
| [`function-parameters`](../.claude/rules/rcrdk/function-parameters.md) | One object for three or more arguments |
| [`functional-programming`](../.claude/rules/rcrdk/functional-programming.md) | `const` and immutable data |
| [`control-flow`](../.claude/rules/rcrdk/control-flow.md) | Early returns instead of nested `if` |
| [`single-responsibility`](../.claude/rules/rcrdk/single-responsibility.md) | One job per function |
| [`file-size-limits`](../.claude/rules/rcrdk/file-size-limits.md) | Components and functions under 100 lines |
| [`react-components`](../.claude/rules/rcrdk/react-components.md) | Props, structure, styling, and accessibility. Loads for `*.tsx` |

</details>

<details>
<summary><strong>TypeScript and JavaScript</strong> · 2 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`data-fetching`](../.claude/rules/rcrdk/data-fetching.md) | No N+1 requests |
| [`security`](../.claude/rules/rcrdk/security.md) | Input validation, safe output, and API handlers |

</details>

<details>
<summary><strong>Files under <code>src/</code></strong> · 4 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`project-structure`](../.claude/rules/rcrdk/project-structure.md) | Where code belongs. Also loads for `app/` |
| [`file-naming`](../.claude/rules/rcrdk/file-naming.md) | kebab-case files and folders |
| [`deduplication`](../.claude/rules/rcrdk/deduplication.md) | One shared helper for repeated logic |
| [`utility-functions`](../.claude/rules/rcrdk/utility-functions.md) | Utilities as `const` arrow functions. Loads for `utils/` folders |

</details>

<details>
<summary><strong>Tests: <code>*.spec.*</code> and <code>*.test.*</code></strong> · 8 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`test-approach`](../.claude/rules/rcrdk/test-approach.md) | Test behavior, not implementation |
| [`test-runner`](../.claude/rules/rcrdk/test-runner.md) | Detect Vitest or Jest first |
| [`test-naming-and-structure`](../.claude/rules/rcrdk/test-naming-and-structure.md) | How to name and lay out tests |
| [`test-organization`](../.claude/rules/rcrdk/test-organization.md) | `it.each`, assertions, and snapshots |
| [`test-mocks`](../.claude/rules/rcrdk/test-mocks.md) | Reuse shared mocks |
| [`test-date-mocks`](../.claude/rules/rcrdk/test-date-mocks.md) | Freeze time |
| [`test-element-selection`](../.claude/rules/rcrdk/test-element-selection.md) | Semantic queries first, then `data-testid` |
| [`test-fixing`](../.claude/rules/rcrdk/test-fixing.md) | Decide whether the test or the code is wrong, and ask before accepting a bug |

</details>

<details>
<summary><strong>Other files</strong> · 4 rules</summary>

| Rule | What it is for |
| --- | --- |
| [`documentation`](../.claude/rules/rcrdk/documentation.md) | What to document and when. Loads for `docs/` |
| [`task-plans`](../.claude/rules/rcrdk/task-plans.md) | Where plans are saved, and when a step is ticked. Loads for `plans/` folders |
| [`package-installation`](../.claude/rules/rcrdk/package-installation.md) | Ask before changing dependencies, and pin versions. Loads for `package.json` |
| [`writing-rules`](../.claude/rules/rcrdk/writing-rules.md) | How to write a rule. Loads for `.claude/rules/` |

</details>

Your project's own facts go in `.claude/rules/project.md`, which `/rcrdk-setup-project` creates.
