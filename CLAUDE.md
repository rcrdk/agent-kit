# agent-kit

A ready-to-copy `.claude/` folder for Claude Code. This repository is both its source and its test ground: the kit's own rules, skills, and hook are active here.

## Commands

```bash
node scripts/check-kit.mjs   # validate the kit
node --test                  # run all tests
```

Run both after every change under `.claude/`. The `Check kit` workflow runs them on pull requests and on `main`. Projects copy committed content, so commit only a kit that validates.

## Structure

- `.claude/rules/rcrdk/`: standards. Only `core.md` is always loaded, and it must stay under 8 KB.
- `.claude/skills/rcrdk-*/`: tasks, one folder per slash command
- `.claude/agents/`: two read-only reviewers
- `.claude/hooks/`: the Bash guard
- `scripts/`: the validator, without dependencies. Projects do not need it
- `docs/`: the lists of skills and rules, and how the pieces fit together

## Project rules

- GitHub account: `rcrdk`.
- Edit files in `.claude/` directly. There is no build step.
- Never add symlinks, `.mdc` files, or content for other tools.
- Every kit file in `.claude/` has `rcrdk` at the start of its file or folder name, except `settings.json`. That is how kit files are told apart from project files.
- Skills must work in any project: detect the package manager, test runner, and folder layout.
- Write a standard in a rule and link to it from skills. Do not repeat it.
- Do not reference plugins from kit files. Adapt the idea and credit it in `.claude/skills/rcrdk-licenses.md`.
- When a skill or rule is added, renamed, or removed, update its table in `docs/skills.md` or `docs/rules.md`, and the total in `README.md`.
- There is no version number. Projects record the kit commit they came from, so do not rewrite history on `main`.
