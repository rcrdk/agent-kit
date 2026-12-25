# Code index

[Codebase Memory MCP](https://github.com/DeusData/codebase-memory-mcp) keeps a graph of the code: symbols, callers, and dependencies. Claude asks the graph first and opens only the files it needs, which uses fewer tokens. The rule is in [core.md](../.claude/rules/rcrdk/core.md).

## Set up

Add the server once for all your projects:

```bash
claude mcp add --scope user codebase-memory -- npx -y codebase-memory-mcp@0.13.0
```

To share it with a team instead, put [the template](../.claude/skills/rcrdk-index-codebase/templates/mcp.json) in the project's `.mcp.json`. Use one of the two, not both.

Download it before the first session, because that can take longer than Claude Code waits for a server:

```bash
npx -y codebase-memory-mcp@0.13.0 --version
```

Then run `/rcrdk-index-codebase` in each project.

## Where the files are

Outside the repository. Each project has a database in `~/.cache/codebase-memory-mcp/`, next to the server's settings and logs.

- **Keep it there:** the kit always indexes with `persistence: false`. `persistence: true` writes a copy to `.codebase-memory/` in the repository.
- **Use another folder:** set `CBM_CACHE_DIR` to an absolute path outside your repositories. Use the same value everywhere the server runs, because it accepts one folder per account. Existing indexes do not move; index again.

```bash
claude mcp add --scope user codebase-memory -e CBM_CACHE_DIR=/absolute/path -- npx -y codebase-memory-mcp@0.13.0
```

- **Remove one index:** ask Claude to call `delete_project`, or index again to rebuild it. The code is not affected.

## Upgrading

Change the version here, in the template, and in `/rcrdk-index-codebase`, then in each project's config. Use 0.10.2 or later: older versions can fail to start through `npx`. The first index after an upgrade is a full rebuild.
