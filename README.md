# Agent Kit

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="Agent Kit: one .claude folder for Claude Code, with skills for each task, rules for each file type, review agents, a Git guard, and permissions">
</p>

A ready-to-copy `.claude/` folder for [Claude Code](https://code.claude.com/docs), made for TypeScript and React projects. Claude then plans, builds, tests, and reviews the same way in every project, and asks before it does something risky.

I use it in my own public projects, such as [rcrdk.dev](https://github.com/rcrdk/rcrdk.dev), [nextjs-fastify-saas-rbac](https://github.com/rcrdk/nextjs-fastify-saas-rbac), and [fast-feet-api](https://github.com/rcrdk/fast-feet-api).

[![Check kit](https://github.com/rcrdk/agent-kit/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/rcrdk/agent-kit/actions/workflows/check.yml)
![Claude Code](https://img.shields.io/badge/Claude%20Code-05122A?style=flat&logo=claude&logoColor=D97757)
![TypeScript](https://img.shields.io/badge/TypeScript-05122A?style=flat&logo=typescript&logoColor=3178C6)
![React](https://img.shields.io/badge/React-05122A?style=flat&logo=react&logoColor=61DAFB)
![Node.js 22 or later](https://img.shields.io/badge/Node.js%2022%2B-05122A?style=flat&logo=nodedotjs&logoColor=5FA04E)

## 👀 What changes in practice

**Claude shows proof before it says "fixed".** `/rcrdk-debug-and-fix` ends with a table like this one, filled in here with [a real fix](https://github.com/rcrdk/in-bio-micro-saas/pull/21):

| Symptom | Cause | Evidence |
| --- | --- | --- |
| The landing page video opens an unrelated music video | A placeholder video was never replaced | The block is gone from the three pages, checked in Chrome. Lint, types, tests, and build pass |

**Risky commands wait for you.** This is the real answer of the hook to `git reset --hard`:

```text
This can permanently discard local work. Confirm only if you asked for it.
```

**Standards load only when they matter.** One short rule file is always on. The others load when Claude opens a matching file, so they cost nothing until then.

## 📦 What is inside

| Part | What it does | When it works |
| --- | --- | --- |
| [37 skills](docs/skills.md) | Steps for one kind of task, such as planning or fixing a bug | You type `/rcrdk-…`, or Claude picks one that matches |
| [30 rules](docs/rules.md) | Standards for code, tests, docs, and security | One loads always, the others with matching files |
| [2 agents](docs/agents-and-guard.md#agents) | Independent code and security reviews, with read-only access | A skill starts them, or you ask |
| [1 hook and permissions](docs/agents-and-guard.md#hook-and-permissions) | Ask before risky Git commands, and block `.env` files | On every matching action |
| [3 MCP servers](docs/mcp-servers.md) | Search the code graph and control a browser | Optional; you install them |

Everything is a real file that each project owns: no symlinks, no build step, no package to install.

## 🚀 Quick start

You need [Claude Code](https://code.claude.com/docs), Git, and Node.js 22 or later.

**1. Clone the kit** once, next to your projects:

```bash
git clone https://github.com/rcrdk/agent-kit.git
```

**2. Ask Claude to install it.** Open Claude Code in your project and send this, with the path to your clone:

```text
Install the agent kit from ../agent-kit.
Follow .claude/skills/rcrdk-update-agent-kit/SKILL.md in that folder.
```

Claude keeps your files, merges `settings.json`, and does not commit. Review the diff.

**3. Set up the project.** Start a new session, accept the workspace trust prompt, and run:

```text
/rcrdk-setup-project
```

It writes your stack, commands, and conventions to `.claude/rules/project.md`, and a starter `CLAUDE.md` if there is none.

**4. Commit `.claude/`.** Add `.claude/settings.local.json` to `.gitignore`. If you use Prettier, add `.claude/` to `.prettierignore`; otherwise formatted kit files look edited in later updates.

**5. Work.** Describe the task in your own words, or name a skill:

```text
/rcrdk-debug-and-fix the cart total is wrong after removing an item
```

> [!NOTE]
> If you use several GitHub accounts, name the right one in `project.md`. Claude then checks it before it changes anything on GitHub.
>
> If `.claude/rules` in your project is a symlink into `agents/`, follow [moving from the old layout](docs/flows-and-adoption.md#moving-from-the-old-layout) first.

## 🧭 Which skill?

| You want to | Start with |
| --- | --- |
| Build a feature from start to finish | `/rcrdk-deliver-feature` |
| Make a small, clear change | `/rcrdk-implement` |
| Turn a vague idea into a spec | `/rcrdk-clarify-requirements` |
| Fix a bug | `/rcrdk-debug-and-fix` |
| Understand a bug without changing code | `/rcrdk-find-root-cause` |
| Check a branch before merging | `/rcrdk-check-project-rules`, then `/rcrdk-review-code-and-security` |
| Commit finished work | `/rcrdk-commit-changes` |

This is the usual path for a feature. `/rcrdk-deliver-feature` covers it in one request, from planning on:

```mermaid
flowchart LR
  A["Clarify"] --> B["Plan"] --> C["Implement"] --> D["Test"] --> E["Review"] --> F["Summarize"]
  D -.->|fails| G["Find root cause"] -.-> C
  E -.->|issues| C
```

Plans with three or more steps are saved as a checklist, in `docs/plans/` unless the project has its own folder. Claude ticks each step when its check passes, so a new session can continue where the last one stopped:

```text
/rcrdk-implement continue docs/plans/checkout-coupon.md
```

Small changes need fewer steps. More paths are in [flows and adoption](docs/flows-and-adoption.md).

## 🧠 Technical decisions

- **Copied, not installed.** Each project can edit its copy. The update skill compares commits, so it can tell the kit's changes from yours, and asks when both changed.
- **Reviewers cannot change anything.** The agents can only read and search files. They start with a clean context, so they do not defend code they just wrote.
- **One place per standard.** A rule states it, and skills link to it.
- **The kit is tested.** A validator checks names, links, sizes, and permissions, and 210 tests cover the validator and the Git guard. GitHub runs both on every pull request.
- **The guard has limits.** It catches mistakes, but it is not a security boundary. A script or an unusual command can get around it.

## 🔄 Updating

Pull the kit clone, then in the project run:

```text
/rcrdk-update-agent-kit ../agent-kit
```

Claude shows the list of changes and waits for your approval. Your edits are kept, and files you deleted stay deleted. The details are in [updating](docs/updating.md).

## 📚 Documentation

| Guide | What it has |
| --- | --- |
| [Skills](docs/skills.md) | Every skill, by phase, with when to use it |
| [Rules](docs/rules.md) | Every rule, by file type |
| [Agents, hook, and permissions](docs/agents-and-guard.md) | What each agent can do, and every guarded command |
| [MCP servers](docs/mcp-servers.md) | Which servers the kit works with, and links to their setup |
| [Updating](docs/updating.md) | What happens to each file, and who owns what |
| [Foundations](docs/foundations.md) | How the pieces connect |
| [Flows and adoption](docs/flows-and-adoption.md) | Which skill to use when |
| [Contributing](docs/contributing.md) | How to add a skill, rule, or agent |

If you are an AI agent reading this repository, start with [the notes for AI agents](docs/contributing.md#for-ai-agents).

## 📄 License

[MIT](LICENSE). Some skills are adapted from other projects, and keep the licenses listed in [the credits](.claude/skills/rcrdk-licenses.md).
