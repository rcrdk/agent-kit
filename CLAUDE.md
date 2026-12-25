# agent-kit

A ready-to-copy `.claude/` folder for Claude Code. This repository is both its source and its test ground: the kit's own rules, skills, and hook are active here.

## Commands

```bash
node scripts/check-kit.mjs --write   # refresh file hashes, then validate
node scripts/check-kit.mjs           # validate only
node --test                          # run all tests
```

Run the first and last after every change under `.claude/`. The installer refuses a kit that does not validate.

## Structure

- `.claude/rules/rcrdk/`: standards. Only `core.md` is always loaded, and it must stay under 8 KB.
- `.claude/skills/rcrdk-*/`: tasks, one folder per slash command
- `.claude/agents/`: two read-only reviewers
- `.claude/hooks/`: the Bash guard
- `scripts/`: validator and installer, without dependencies
- `docs/`: how the pieces fit together

## Project rules

- Edit files in `.claude/` directly. There is no build step.
- Never add symlinks, `.mdc` files, or content for other tools.
- Every kit file in `.claude/` has `rcrdk` at the start of its file or folder name, except `agent-kit.json` and `settings.json`. That is how the installer tells kit files from project files.
- Skills must work in any project: detect the package manager, test runner, and folder layout.
- Write a standard in a rule and link to it from skills. Do not repeat it.
- Do not reference plugins from kit files. Adapt the idea and credit it in `.claude/skills/rcrdk-licenses.md`.
- When a skill or rule is added, renamed, or removed, update the tables in `README.md`.
- Before a release, raise `version` in `.claude/agent-kit.json`.
