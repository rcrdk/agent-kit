## Engineering Principles

- Do not preserve backward compatibility — remove obsolete paths instead of adding compatibility layers, fallbacks, or migrations
- Choose the simplest implementation that fully meets the current requirements — avoid speculative abstractions, configuration, and indirection
- Grow the system in layers: start from the smallest version that works end to end, then add each new capability on top of a product that already works
- Never trade a working product for unfinished complexity
- Keep components modular and concerns clearly separated
- Prefer established, well-maintained libraries when they reduce overall complexity or improve reliability — do not reimplement common functionality without a clear reason
- Lean on the dependencies already in the project before writing your own implementation or adding packages; check a library's docs and types before assuming it lacks a capability (adding a new dependency still needs approval — see [Ask first](#ask-first))
- Make architectural decisions for the long term — do not accept a stopgap that only works for now and is meant to be replaced later

## Do

- Use `import type { X }` for TypeScript type-only imports
- Use early returns to reduce nesting
- Keep functions focused on a single responsibility; extract helpers when needed
- Use an object parameter when a function has three or more arguments
- Prefer functional style: `const`, immutability, `map`/`filter`/`reduce`, and pure functions
- Omit curly braces for single-statement blocks; use arrow implicit return for single-expression functions (not components)
- Assign function results and complex conditions to `const` before returning or branching
- Use `.at()` instead of bracket notation for array access
- Use optional chaining when accessing nested properties that may be undefined
- Use `@/` absolute imports when the relative path goes up more than one folder level
- Use named exports (no default exports for components)
- Use `interface` for React component props wrapped in `Readonly`
- Pin exact dependency versions (`{{addExact}} <package>`)
- Run `{{run}} typecheck` before concluding CI failures are unrelated to your changes

## Don't

- Never use `any` — use proper types, `unknown`, or generics
- Never use wildcard imports (`import * from`)
- Never use barrel wildcard exports (`export * from`)
- Never commit secrets or `.env` files
- Never skip hooks (`--no-verify`) unless explicitly requested
- Never use default exports for React components

<!-- if:tests -->
## Testing

- Tests run on **{{testRunner}}** — use its API, never mix runners
- Prioritize functional tests (observable behavior) over implementation details
- Use `it.each` for similar test cases
- Reuse shared mocks from `@/mocks/` and `__mocks__` when available
- Extract `defaultProps`, `baseProps`, or `defaultOptions` when tests share common inputs
- When fixing failing tests, prefer updating the test; ask before changing production behavior

<!-- /if:tests -->
## Commands

<!-- if:tests -->
This project uses **{{pm}}** and **{{testRunner}}**. See [agents/commands.md](agents/commands.md) for the full reference. Key commands:
<!-- /if:tests -->
<!-- if:!tests -->
This project uses **{{pm}}**. No test runner is configured — ignore test steps in the shared rules until one is added. See [agents/commands.md](agents/commands.md) for the full reference. Key commands:
<!-- /if:!tests -->

```bash
{{run}} typecheck   # Type check
{{run}} lint:fix    # Lint and fix
<!-- if:tests -->
{{run}} test        # Unit tests
<!-- /if:tests -->
{{run}} dev         # Dev server
```

## Workflow (Strict / Lean)

Agent-kit provides slash **personas** (`/intake`, `/plan`, `/do`, `/debug`, `/test`, `/review`, `/secure`, …) routed by [`workflow-orchestrator`](agents/rules/workflow-orchestrator.mdc). Quality mode and the `/secure` gate live in `project.mdc` (create or refresh with `/intake`).

| Mode | Typical pipeline |
| ---- | ---------------- |
| **Strict** | `/plan` → `/do` → `/debug` → `/test` → `/review` → `/secure` if gate → `/doc` / `/git` |
| **Lean** | `/do` → `/debug` if needed → `/review` → `/git` |

Macros such as `/rcrdk-full-delivery` and `/rcrdk-hotfix` run multi-phase flows in one request. Close deliveries per [`honest-delivery`](agents/rules/honest-delivery.mdc) (symptom / cause / evidence). See [agent-kit docs](https://github.com/rcrdk/agent-kit/blob/main/docs/flows-and-adoption.md).

## Boundaries

### Always do

- Run typecheck on changed files before committing
<!-- if:tests -->
- Run relevant tests before pushing
<!-- /if:tests -->
- Follow commit format: `type(scope): subject` (see [agents/rules/commit-messages.mdc](agents/rules/commit-messages.mdc))
- Match existing naming and file structure conventions
- Call the GitHub CLI only through the `gh-personal` alias — `zsh -ic 'gh-personal …'` (see [agents/rules/github-cli.mdc](agents/rules/github-cli.mdc))

### Ask first

- Adding new dependencies
- Deleting files
- Large refactors spanning many modules

### Never do

- Commit secrets or API keys
- Force push to shared branches
- Modify unrelated code in the same PR
- Run plain `gh`, `gh-myside`, or `GH_CONFIG_DIR=… gh` — always `gh-personal`

## PR Checklist

- [ ] Commit includes scoped subject (when applicable) and valid type
- [ ] Typecheck passes: `{{run}} typecheck`
- [ ] Lint passes: `{{run}} lint`
<!-- if:tests -->
- [ ] Relevant tests pass: `{{run}} test:run`
<!-- /if:tests -->
- [ ] Diff is small and focused
- [ ] No secrets committed

## When Stuck

- Ask a clarifying question before large speculative changes
- Propose a short plan for complex tasks
- Fix type errors before test failures
- Read surrounding code and match existing patterns
