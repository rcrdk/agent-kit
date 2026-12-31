# Agents, hook, and permissions

## Agents

An agent, or subagent, works in its own context and returns only its findings. That gives a review fresh eyes, and keeps the main conversation small.

| Agent | What it does | Use it when |
| --- | --- | --- |
| [`rcrdk-reviewer`](../.claude/agents/rcrdk-reviewer.md) | Reviews a diff for bugs, N+1 requests, and upkeep problems | You want an independent code review |
| [`rcrdk-security-reviewer`](../.claude/agents/rcrdk-security-reviewer.md) | Reviews a diff for vulnerabilities | A diff touches sign-in, permissions, secrets, uploads, public APIs, or personal data |

`/rcrdk-review-code-and-security` starts both at the same time. To start one, ask for it by name: "use rcrdk-reviewer on this branch".

Both can only read and search files. They cannot edit, run commands, or use MCP servers, so Claude passes them the diff.

Claude can also give large, independent steps of a plan to general subagents. The rule for when is in [core](../.claude/rules/rcrdk/core.md).

## Hook and permissions

| Command | Result |
| --- | --- |
| Skipping Git hooks: `--no-verify`, `HUSKY=0`, `core.hooksPath` | Asks you |
| Force pushes, and deleting remote branches, also with `gh pr close --delete-branch` | Asks you |
| Discarding local work: `git reset --hard`, `git clean -f`, `git checkout <file>`, `git restore`, `git stash drop`, `git worktree remove --force`, and deleting or overwriting a branch with `git branch -D`, `-f`, or `-M`, `git checkout -B`, or `git switch -C` | Asks you |
| `gh pr merge`, `gh repo delete` and other `gh … delete` commands, and the same through `gh api` | Asks you |
| `gh repo archive`, `gh repo edit --visibility` | Asks you |
| Reading or editing `.env`, `.env.local`, `.env.*.local`, and `.env.` with `production`, `prod`, `staging`, `preview`, `development`, `dev`, or `test` | Blocked by `permissions.deny`, at any depth. `.env.example` stays readable |
| `git commit`, `git push` | Asks you, through `permissions.ask`, or the hook for `git -C <dir> commit` |

Commits and pushes ask in auto mode too; this was checked for `git commit` with Claude Code 2.1.318. In a run with nobody to ask, such as `claude -p`, they are refused.

These catch mistakes. They are **not a security boundary**: a script or an unusual command can get around them. A recursive `grep`, for example, can still read an `.env` file. The hook needs Node.js, and Claude Code must start at the project root to find it.
