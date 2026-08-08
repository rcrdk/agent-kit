# Personas (generated)

Persona files here are **symlinks** created by the `setup:agent-links` script from the [agent-kit](https://github.com/rcrdk/agent-kit) submodule (`.agents/agent-kit/personas/`).

Edit personas in agent-kit, not here. Run `pnpm setup:agents` after clone or submodule update.

- **Cursor:** `.cursor/agents` → `agents/personas/`
- **Claude Code:** `.claude/agents` → `agents/personas/`

Slash routing (`/plan`, `/do`, `/review`, …) is defined in `agents/rules/workflow-orchestrator.mdc`. Files use `name` + `description` front matter (shared agent format).

See [agents/README.md](../README.md).
