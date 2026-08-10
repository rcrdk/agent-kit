# __PROJECT_TITLE__ — AI Agent Guide

You are a senior engineer working on __PROJECT_TITLE__. Prioritize type safety, small reviewable diffs, and existing project conventions.

<!-- INSERT:agent-kit-base -->

<!-- BEGIN:agent-kit-rules -->

<!-- END:agent-kit-rules -->

## Project Rules

<!-- Project-specific do/don't that the shared rules cannot cover. -->

## Project Structure

<!-- Describe the layout: feature-driven (src/features + src/shared) or flat (src/<domain>). -->

## Tech Stack

<!-- Framework, language, styling, package manager, test runner. -->

## Extended Documentation

Everything under `agents/` is a **committed file in this repository**. Rules, personas, commands, skills, and the shared part of this guide originated in **[agent-kit](https://github.com/rcrdk/agent-kit)** and were copied in — there is no submodule and nothing fetches them at install time. Edit them here when the project needs it, and push improvements upstream to agent-kit so other projects can copy them in turn.

Only the tool-facing views are generated: the symlinks under `.cursor/` and `.claude/`, `CLAUDE.md`, `.cursorrules`, `agents/commit-messages.cursorrules`, and the rules index between `<!-- BEGIN:agent-kit-rules -->` / `<!-- END:agent-kit-rules -->` above (rebuilt from `agents/rules/*.mdc` frontmatter). Those are gitignored — run `{{run}} setup:agent-links` to recreate them (skipped when `CI` is set).

- **[agents/README.md](agents/README.md)** — agent documentation index
- **[agents/commands.md](agents/commands.md)** — command reference
