# MCP servers

An MCP server gives Claude extra tools. These are the ones the kit is written to work with. All are optional, and the kit does not install them.

| Server | What it is for | Use it when | Permission |
| --- | --- | --- | --- |
| [Codebase Memory](https://github.com/DeusData/codebase-memory-mcp) | A graph of the code: structure, symbols, callers, and impact | Always, before reading files | Free to use |
| [Chrome DevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Controls Chrome, and reads console, network, and performance | You need to see a page work, or find out why it is slow | Ask once per session |
| [Playwright](https://github.com/microsoft/playwright-mcp) | Controls Chrome, Firefox, or WebKit | The project already uses Playwright, or you need another browser | Ask once per session |

**Codebase Memory: graph first.** Claude asks the graph where something is and what depends on it, then opens only the files it needs. This uses fewer tokens than reading files to search. Set it up with `/rcrdk-index-codebase`, and run that again after large changes. The index stays outside the repository, in `~/.cache/codebase-memory-mcp/`. Setup, storage, and upgrades are in [code index](code-index.md).

**Browsers: allow them per session.** Page snapshots, screenshots, and traces can use many tokens, so the skills ask before the first use in a session. Install Chrome DevTools or Playwright, not both. Setup and safety are in [browser control](browser-control.md).
