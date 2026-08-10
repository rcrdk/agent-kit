# AGENTS.md base

`base.md` is the shared body of every consumer project's root `AGENTS.md` — the sections that are identical across projects (engineering principles, do/don't, testing, commands, boundaries, PR checklist, when stuck).

`scripts/link-agents.mjs` injects it into the project file between these markers:

```markdown
<!-- BEGIN:agent-kit-base -->

...injected content...

<!-- END:agent-kit-base -->
```

Edit `base.md` here. Never edit inside the markers in a project — the next `pnpm setup:agents` (or `pnpm dev`) overwrites it.

## Why injection instead of a symlink

Root `AGENTS.md` cannot be a symlink to this file: each project keeps its own title, intro, project structure, tech stack, code examples, and doc links. Only the shared middle is managed.

## Why injection instead of `@import`

Claude Code expands `@path` imports in `CLAUDE.md`; Cursor does not expand them in `AGENTS.md`. Injecting real text means both tools read the same bytes, and the committed file stays complete with no build step in CI.

## Tokens

`base.md` may use `{{pm}}`, `{{run}}`, `{{addExact}}`, and `{{testRunner}}`. They are resolved per project at injection time from the `packageManager` field / lockfile and `devDependencies`.

## Conditional blocks

Content that only applies to some projects goes between `<!-- if:<flag> -->` and `<!-- /if:<flag> -->`; prefix the flag with `!` on both tags to invert it. The body is kept or dropped at injection time, and the markers never reach the generated `AGENTS.md`.

Only `tests` exists today — true when Vitest or Jest is in `dependencies` / `devDependencies`. Guard every mention of a test command with it, otherwise projects without a runner get a checklist pointing at scripts they do not have.

## The rules block

The same script injects a second block between `<!-- BEGIN:agent-kit-rules -->` and `<!-- END:agent-kit-rules -->`, generated from `rules/*.mdc` front matter — `@` imports for `alwaysApply: true`, links plus globs for the rest. It exists because Claude Code has no rules directory; Cursor gets the rules through `.cursor/rules`.

## Project-local content

Anything project-specific goes **outside** the markers — usually a `## Project Rules` section right after the block for extra do/don't bullets that reference project paths.

## Applying a change

1. Edit `base.md` here and commit in agent-kit.
2. In each consumer, bump the submodule (`git -C .agents/agent-kit pull`) and run `pnpm setup:agents`.
3. Commit the regenerated `AGENTS.md` — it is a tracked file, not a generated artifact ignored by git.
