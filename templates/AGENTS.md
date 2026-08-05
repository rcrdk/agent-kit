# __PROJECT_TITLE__ — AI Agent Guide

You are a senior engineer working on __PROJECT_TITLE__. Prioritize type safety, small reviewable diffs, and existing project conventions.

<!-- BEGIN:agent-kit-base -->

<!-- END:agent-kit-base -->

<!-- BEGIN:agent-kit-rules -->

<!-- END:agent-kit-rules -->

## Project Rules

<!-- Project-specific do/don't that the shared rules cannot cover. -->

## Project Structure

<!-- Describe the layout: feature-driven (src/features + src/shared) or flat (src/<domain>). -->

## Tech Stack

<!-- Framework, language, styling, package manager, test runner. -->

## Extended Documentation

Agent rules and settings come from **[agent-kit](https://github.com/rcrdk/agent-kit)** (`.agents/agent-kit`). Symlinks in `agents/`, `.cursor/`, and `.claude/` are generated locally and not committed to git.

The blocks between `<!-- BEGIN:agent-kit-base -->` / `<!-- END:agent-kit-base -->` and `<!-- BEGIN:agent-kit-rules -->` / `<!-- END:agent-kit-rules -->` are injected by `setup:agent-links` — **never edit them here**; edit agent-kit. Everything outside the markers is project-local.

- **[agents/README.md](agents/README.md)** — agent documentation index
- **[agents/commands.md](agents/commands.md)** — command reference
