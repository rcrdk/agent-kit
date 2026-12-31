# Contributing

## Changing the kit

Edit files in `.claude/` directly. See [CLAUDE.md](../CLAUDE.md) for the project rules and [writing-rules](../.claude/rules/rcrdk/writing-rules.md) for the rule format.

- **New rule:** add `.claude/rules/rcrdk/<name>.md` with `paths`.
- **New skill:** add `.claude/skills/rcrdk-<name>/SKILL.md`. The `name` field must equal the folder name. The description says what it does and "Use when …", in 300 characters or less.
- **New agent:** add `.claude/agents/rcrdk-<name>.md` with only the tools it needs.

Add a skill to the tables in [skills](skills.md), a rule to [rules](rules.md), and an agent to [agents, hook, and permissions](agents-and-guard.md). For a skill or rule, also update the total in the [README](../README.md). Then run both checks. GitHub runs them on every pull request too.

```bash
node scripts/check-kit.mjs
```

```bash
node --test
```

## For AI agents

If you are an AI agent reading this repository, start here:

| Your task | Read first |
| --- | --- |
| Install or update the kit in a project | [rcrdk-update-agent-kit](../.claude/skills/rcrdk-update-agent-kit/SKILL.md). Follow it from the project root |
| Change the kit itself | [CLAUDE.md](../CLAUDE.md), then [writing-rules](../.claude/rules/rcrdk/writing-rules.md) for rules |
| Find a skill or rule | The tables in [skills](skills.md) and [rules](rules.md). Files are `.claude/skills/<name>/SKILL.md` and `.claude/rules/rcrdk/<name>.md` |
| Know what always applies | [core.md](../.claude/rules/rcrdk/core.md) |

- Copy the whole `.claude/` folder, not single skills: skills link to rules and to each other.
- In a project, names that start with `rcrdk` belong to the kit. Everything else belongs to the project.
- 👤 marks skills with `disable-model-invocation: true`. Suggest them, and start one only when the user asks.
