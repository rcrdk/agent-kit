# AGENTS.md base

`base.md` is the shared body of every consumer project's root `AGENTS.md` — the sections that are identical across projects (engineering principles, do/don't, testing, commands, boundaries, PR checklist, when stuck).

`scripts/setup-consumer.mjs` inserts it **once**, at install time, where `templates/AGENTS.md` carries the `<!-- INSERT:agent-kit-base -->` placeholder. Nothing regenerates it afterwards: the consumer's `AGENTS.md` is ordinary prose that project owns and may adapt.

## Why insertion instead of a symlink

Root `AGENTS.md` cannot be a symlink to this file: each project keeps its own title, intro, project structure, tech stack, code examples, and doc links. Only the shared middle comes from here.

## Why insertion instead of `@import`

Claude Code expands `@path` imports in `CLAUDE.md`; Cursor does not expand them in `AGENTS.md`. Inserting real text means both tools read the same bytes, and the committed file stays complete with no build step in CI.

## Tokens

`base.md` may use `{{pm}}`, `{{run}}`, `{{addExact}}`, and `{{testRunner}}`. They are resolved per project at install time from the `packageManager` field / lockfile and `devDependencies`.

## Conditional blocks

Content that only applies to some projects goes between `<!-- if:<flag> -->` and `<!-- /if:<flag> -->`; prefix the flag with `!` on both tags to invert it. The body is kept or dropped at install time, and the markers never reach the generated `AGENTS.md`.

Only `tests` exists today — true when Vitest or Jest is in `dependencies` / `devDependencies`. Guard every mention of a test command with it, otherwise projects without a runner get a checklist pointing at scripts they do not have.

## The rules block

The consumer's own `scripts/setup-agent-links.mjs` maintains a second block between `<!-- BEGIN:agent-kit-rules -->` and `<!-- END:agent-kit-rules -->`, generated from that project's `agents/rules/*.mdc` front matter — `@` imports for `alwaysApply: true`, links plus globs for the rest. Unlike the base, this one **is** regenerated on every run, because it must track the rule files actually present. It exists because Claude Code has no rules directory; Cursor gets the rules through `.cursor/rules`.

## Project-local content

Anything project-specific goes outside the shared body — usually a `## Project Rules` section after the rules block, for extra do/don't bullets that reference project paths.

## Applying a change

Because the base is inserted once, an edit here does **not** reach existing consumers automatically.

1. Edit `base.md` here and commit in agent-kit.
2. In each consumer, apply the same edit to its `AGENTS.md` by hand (or re-run `setup-consumer.mjs` against a fresh `AGENTS.md` and merge).
3. Commit the result — `AGENTS.md` is a tracked file, not a generated artifact.
