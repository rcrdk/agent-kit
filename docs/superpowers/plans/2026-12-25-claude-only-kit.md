# Claude-only Agent Kit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the symlinked, Cursor-first kit with one real `.claude/` folder that can be copied into a project.

**Architecture:** `.claude/` is both the source and the product. A validator enforces the kit's conventions and records file hashes; an installer uses those hashes to update projects without losing local edits. A small `Bash` hook guards against wrong GitHub CLI use and skipped git hooks.

**Tech Stack:** Markdown, Node.js 22 ES modules, `node:test`. No dependencies.

**Spec:** [2026-12-25-claude-only-kit-design.md](../specs/2026-12-25-claude-only-kit-design.md). It holds the full rename tables, rule destinations, N+1 rule content, and installer states. Read both.

## Global Constraints

- No symlinks and no `.mdc` files anywhere in the repository.
- Claude Code only. No Codex or Cursor agent support.
- Every skill directory starts with `rcrdk-` and equals its `name` field. There are exactly 37.
- `core.md` is at most 8 KB (8192 bytes) and is the only kit rule without `paths`.
- Descriptions are at most 300 characters, include "Use when", and never start with "Activated with".
- Kit files never reference `superpowers:` or `caveman:`.
- Condensing a rule may shorten it, never drop what it forbids.
- Scripts have no dependencies and follow the repo's style: tabs, single quotes, no semicolons, arrow functions.
- Work on branch `refactor/claude-only-kit`. Commit steps apply only after Ricardo approves commits for this work; otherwise leave changes in the working tree. Never push.
- Do not touch consumer repositories.

## Review Focus

1. `gh` hidden in a longer command (`cd app && gh pr view`, `/opt/homebrew/bin/gh api user`): denied. Task 5.
2. Text that only mentions a command (`git commit -m "explain --no-verify"`, `echo "gh pr"`): not flagged. Task 5.
3. Kit-named files present without `agent-kit.json`: a different file is reported as a conflict, never overwritten. Task 6.
4. Invalid JSON in the project's `settings.json`: stop with a clear error and write nothing. Task 6.
5. `.claude` itself is a symlink, or the target is missing or is the kit: stop and write nothing. Task 6.

## File Structure

| File | Responsibility |
| --- | --- |
| `scripts/lib/manifest.mjs` | List kit-owned files, hash them, build the manifest |
| `scripts/check-kit.mjs` | Validate conventions; `--write` refreshes `agent-kit.json` |
| `scripts/install.mjs` | Plan and apply an install or update |
| `.claude/hooks/rcrdk-guard-bash.mjs` | Decide allow, deny, or ask for one Bash command |
| `.claude/settings.json` | Permissions and hook registration |
| `.claude/rules/rcrdk/*.md` | Standards |
| `.claude/skills/rcrdk-*/` | Tasks, with their templates and references |
| `.claude/agents/*.md` | Two read-only reviewers |
| `tests/*.test.mjs` | Tests for the three scripts and the hook |

---

### Task 1: Validator and manifest

**Files:** Create `scripts/lib/manifest.mjs`, `scripts/check-kit.mjs`, `tests/check-kit.test.mjs`

**Interfaces — Produces:**
- `listKitFiles(claudeDir: string): string[]` — sorted POSIX paths relative to `.claude/`, for files with a path segment starting with `rcrdk`
- `hashFile(path: string): string` — SHA-256 hex
- `buildManifest(claudeDir: string, version: string): { version: string, files: Record<string, string> }`
- `checkKit(root: string): string[]` — problems, empty when valid
- CLI: `node scripts/check-kit.mjs [--write]`; exit 1 on problems. `--write` keeps the current version, or uses `1.0.0` when no manifest exists

- [ ] **Step 1: Write failing tests.** Build a minimal valid kit in a temp directory with a `makeKit(overrides)` helper, then assert `checkKit` returns `[]` for it and one matching problem for each case:

| Test name | Change | Problem matches |
| --- | --- | --- |
| rejects symlinks | link inside `.claude/` | `/symlink/` |
| rejects mdc files | add `a.mdc` | `/\.mdc/` |
| rejects unprefixed skill | directory `foo` | `/rcrdk-/` |
| rejects name mismatch | `name: rcrdk-other` | `/name/` |
| rejects long description | 301 characters | `/300/` |
| rejects old description style | `Activated with /x. Use when y` | `/Activated with/` |
| requires "Use when" | text without it | `/Use when/` |
| requires paths | scoped rule without `paths` | `/paths/` |
| limits core size | 8193-byte `core.md` | `/8192/` |
| rejects dead links | `[x](missing.md)` | `/missing\.md/` |
| rejects unknown skill reference | `` `/rcrdk-nope` `` | `/rcrdk-nope/` |
| rejects plugin references | `superpowers:tdd` | `/superpowers:/` |
| rejects running a disabled skill | ``Run `/rcrdk-off` `` | `/rcrdk-off/` |
| allows suggesting a disabled skill | ``Suggest `/rcrdk-off` to the user`` | no problem |
| rejects stale hash | edit after building the manifest | `/stale/` |

- [ ] **Step 2:** Run `node --test tests/check-kit.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement both files.** Carry over the package-manager and test-runner checks and their allowlists from `scripts/check-rules.mjs`, using the new file names. "Running" a disabled skill means a body line where `run`, `invoke`, or `follow` precedes its `/rcrdk-*` name. Ignore links and references inside fenced code blocks. Skip `.git` and `docs/superpowers`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(scripts): add kit validator and manifest`

---

### Task 2: Rules

**Files:**
- Move: `rules/*.mdc` → `.claude/rules/rcrdk/*.md`, using the spec's destination table
- Create: `core.md`, `data-fetching.md`, `writing-rules.md` in that folder
- Create: `.claude/skills/rcrdk-manage-git/references/commit-messages.md`, `.claude/skills/rcrdk-verify-fix/references/honest-delivery.md`

**Interfaces — Produces:** rule paths that skills link to as `../../rules/rcrdk/<name>.md`

- [ ] **Step 1: Move the rules** with `git mv`. Replace `globs` with `paths`, drop `alwaysApply` and `description`, and change `.mdc` links to `.md`. Existing patterns stay the same. New ones: `project-structure`, `file-naming`, `deduplication` → `src/**`; `security` → `**/*.{ts,tsx,js,jsx}`; `documentation` → `docs/**`, `**/*.md`; `package-installation` → `**/package.json`. Quote every pattern.
- [ ] **Step 2: Write `core.md`** from the ten items listed under "Rules" in the spec. Use the new skill names. Keep these exact: the `zsh -ic 'gh-personal …'` form, the four closing headings (What changed · What you should see now · What is still unresolved · How to test in 30 seconds), and `type(scope): subject`.
- [ ] **Step 3: Write `data-fetching.md`** with all ten bullets from the spec's "N+1 rule", its severity line, and one bad and one good React example. Bad: a row component calling `useQuery` for its own author. Good: the parent loads authors with one request by ids and passes each down.
- [ ] **Step 4: Write `writing-rules.md`** (`paths: .claude/rules/**`): `.md` only, `paths` format, why only `core.md` is always on, and that rules must hold for any layout, package manager, or test runner.
- [ ] **Step 5: Compare against the originals.** For each of the 12 formerly always-on rules, list every "never", "do not", and "must", and confirm each survives in `core.md` or its new location. Restore any that are missing.
- [ ] **Step 6:** Run `wc -c .claude/rules/rcrdk/core.md` (at most 8192) and `find . -name '*.mdc' -not -path './.git/*'` (no output except `templates/`, removed in Task 7).
- [ ] **Step 7: Commit** `refactor(rules): convert to Claude rules and add data fetching`

---

### Task 3: Skills from personas and bundled skills

**Files:** Move `personas/*.md` and `skills/*/SKILL.md` → `.claude/skills/rcrdk-<new>/SKILL.md` (23 skills after merging); create `.claude/skills/rcrdk-licenses.md` and `.claude/skills/rcrdk-setup-project/templates/{CLAUDE.md,project.md}`

**Interfaces — Consumes:** rule paths from Task 2. **Produces:** the 23 names in the spec's "Personas" and "Bundled skills" tables

- [ ] **Step 1: Move and rename** following those two tables.
- [ ] **Step 2: Merge** `review-code`, `find-root-cause`, and `review-security` as the spec's merge list says. `review-code` reports one finding per line: `path:line — severity — problem. Fix.` Security findings use full prose. N+1 severity follows `data-fetching.md`.
- [ ] **Step 3: Adapt the reference material** from the spec's table, in the kit's own short sentences. No skill here goes above 6 KB. Remove any instruction to commit automatically.
- [ ] **Step 4: Write descriptions** to the global constraints. Name the neighbor for these pairs: `find-root-cause`/`debug-and-fix`, `review-code`/`review-logic`, `write-tests`/`tdd`, `manage-deployment`/`update-pipeline`, `monitor-production`/`handle-incident`.
- [ ] **Step 5: Add rule links** exactly as listed under "How skills and rules connect". Word them as "Read … before starting".
- [ ] **Step 6: Finish `setup-project` and `restart-dev`.** Both get `disable-model-invocation: true` and use `.claude/rules/project.md`. The project template comes from `templates/project.mdc.template` without front matter or persona lists. The `CLAUDE.md` template keeps the project-specific sections of `templates/AGENTS.md` and the commands block of `agents-md/base.md`; the skill detects the package manager and test runner and fills them in. It never overwrites an existing `CLAUDE.md`.
- [ ] **Step 7: Write `rcrdk-licenses.md`**: source, version, license, and which skills used it. superpowers 7.0.2 is MIT (Jesse Vincent); caveman 4.0.1 is Apache-2.0. Look up the Karpathy Guidelines copyright notice upstream. If none is found, say that in the file and tell Ricardo.
- [ ] **Step 8:** Run `node scripts/check-kit.mjs`. Expected: only problems about the 14 command skills not existing yet and the missing manifest.
- [ ] **Step 9: Commit** `refactor(skills): turn personas into prefixed skills`

---

### Task 4: Skills from commands, and reviewer subagents

**Files:**
- Move: `commands/*.md` → `.claude/skills/rcrdk-<new>/SKILL.md` (14)
- Move: `templates/dx/` → `.claude/skills/rcrdk-setup-dev-tools/templates/`; `templates/mcp.json` → `.claude/skills/rcrdk-index-codebase/templates/`
- Create: `.claude/agents/rcrdk-reviewer.md`, `.claude/agents/rcrdk-security-reviewer.md`

- [ ] **Step 1: Move and rename** following the spec's "Commands" table. Every one except `summarize-delivery` gets `disable-model-invocation: true`. Keep `argument-hint` and `allowed-tools`.
- [ ] **Step 2: Update macros** to run the new skills by name. `deliver-feature` runs, in order: `plan-task`, `implement`, `find-root-cause` if needed, `write-tests`, `review-code`, `review-security` if the gate applies, `summarize-delivery`.
- [ ] **Step 3: Update `check-project-rules`** to read `.claude/rules/**/*.md`, select those whose `paths` match the changed files, and always include `core.md` and `project.md`.
- [ ] **Step 4: Update `index-codebase`** to use the project's `.mcp.json`, and `setup-dev-tools` to use its own `templates/` folder.
- [ ] **Step 5: Rewrite `update-agent-kit`:** find the clone (ask when unknown), run `install.mjs <project> --dry-run`, show the result, wait for approval, run it, then report conflicts.
- [ ] **Step 6: Create the subagents** with `tools: Read, Grep, Glob` and `skills:` set to `rcrdk-review-code` or `rcrdk-review-security`. `review-code-and-security` gives both the diff text and changed file list, because they have no Bash, then combines the findings.
- [ ] **Step 7:** Run `ls -d .claude/skills/rcrdk-*/ | wc -l` (37), `grep -rl 'disable-model-invocation: true' .claude/skills | wc -l` (15), and `node scripts/check-kit.mjs` (only the missing manifest).
- [ ] **Step 8: Commit** `refactor(skills): turn commands into skills and add reviewers`

---

### Task 5: Bash guard and settings

**Files:** Create `.claude/hooks/rcrdk-guard-bash.mjs`, `.claude/settings.json`, `tests/guard-bash.test.mjs`

**Interfaces — Produces:** `evaluateCommand(command: string): { decision: 'allow' | 'deny' | 'ask', reason?: string }`. Run directly, it reads the hook JSON from stdin. It prints `hookSpecificOutput` for deny and ask, prints nothing for allow, and exits 0.

- [ ] **Step 1: Write failing tests** as one table of command and decision:

| Decision | Commands |
| --- | --- |
| deny | `gh pr view` · `cd app && gh pr view` · `/opt/homebrew/bin/gh api user` · `GH_CONFIG_DIR=~/.x gh pr list` · `gh-myside pr list` · `zsh -ic 'gh pr view'` · `echo $(gh api user)` |
| allow | `zsh -ic 'gh-personal pr view --json url'` · `grep gh file.txt` · `echo "gh pr"` · `git commit -m "explain --no-verify"` · `git push origin main` · `git log --grep="push --force"` · empty string |
| ask | `git commit --no-verify -m x` · `git commit -n -m x` · `git push --no-verify` · `git push --force` · `git push -f` · `git push --force-with-lease` · `git push origin +main` |

Also assert that the deny reason contains `gh-personal`, and that malformed stdin exits 0 with no output. `git push origin main` is "allow" here because `permissions.ask` handles it.

- [ ] **Step 2:** Run `node --test tests/guard-bash.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Use a small quote-aware tokenizer: split on unquoted `&&`, `||`, `;`, `|`, `&`, and newlines; strip leading `VAR=value`; compare the executable's base name. Check `$(…)`, backticks, and the argument of `zsh`/`bash`/`sh` `-c` or `-ic` the same way. Treat heredoc bodies as text. Do not match with one regex over the whole string.
- [ ] **Step 4: Write `settings.json`:** the `allow` and `ask` lists from `templates/claude-settings.json`, plus one `PreToolUse` entry, matcher `Bash`, with `"command": "node"` and `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/rcrdk-guard-bash.mjs"]`.
- [ ] **Step 5:** Run the tests again. Expected: PASS.
- [ ] **Step 6: Commit** `feat(hooks): guard GitHub CLI and git hook bypass`

---

### Task 6: Installer

**Files:** Create `scripts/install.mjs`, `tests/install.test.mjs`

**Interfaces:**
- Consumes: `listKitFiles`, `hashFile`, `buildManifest` from Task 1
- Produces: `planInstall({ kitRoot, projectRoot, force }: { kitRoot: string, projectRoot: string, force: string[] }): { actions: Array<{ type: 'add' | 'update' | 'keep' | 'conflict' | 'deleted' | 'remove' | 'orphan', path: string }>, manifest: object, settings: object }`, which throws before any write, and `applyInstall(plan, { kitRoot, projectRoot }): void`
- CLI: `node scripts/install.mjs <project> [--dry-run] [--force <path>]…`; paths are relative to `.claude/`; exit 1 on conflict or error

- [ ] **Step 1: Write failing tests** using temp directories:
  - one test for each of the seven states in the spec's table, asserting the action type and the file's content afterwards
  - "conflict is reported again on the next run"
  - "force takes the kit version of one file only"
  - "dry run writes nothing"
  - "existing different file without a manifest is a conflict"; an identical one is adopted
  - "settings merge adds missing entries, keeps project entries, and is unchanged on a second run"
  - "invalid settings.json stops without writing"
  - "refuses a symlink at `.claude`, `.claude/rules`, or a kit file", asserting the link target is unchanged
  - "refuses a missing directory" and "refuses the kit itself"
  - "never touches `rules/project.md` or an unprefixed skill"
- [ ] **Step 2:** Run `node --test tests/install.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Compare three hashes per file: old manifest, project, and kit. A conflict or locally deleted file keeps its old manifest hash. Refuse to run when `checkKit(kitRoot)` reports problems. When links are found, print them and the cleanup commands, but do not delete anything.
- [ ] **Step 4:** Run the tests again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(scripts): add installer with safe updates`

---

### Task 7: Docs, cleanup, and manifest

**Files:**
- Rewrite: `README.md`, `docs/foundations.md`, `docs/flows-and-adoption.md`
- Create: `CLAUDE.md`, `.gitignore`, `.claude/agent-kit.json`
- Delete: `rules/`, `personas/`, `commands/`, `skills/`, `agents-md/`, `templates/`, `scripts/setup-consumer.mjs`, `scripts/check-rules.mjs`

- [ ] **Step 1: Confirm nothing is lost.** List every file still in the folders to delete and name its replacement, or why it is obsolete. Then delete them.
- [ ] **Step 2: Rewrite the docs** per the spec's "Documentation" section. README order: what it is; copy quick start with the symlink warning; update with the installer; skills table; rules table; hooks and their limits (not a security boundary; needs Node; the session must start at the project root); adding a rule or skill; credits. Say to use the installer, not `cp`, when the project already has `.claude/`.
- [ ] **Step 3: Write `CLAUDE.md`** for kit contributors: edit `.claude/` directly, run `check-kit.mjs --write` and `node --test` after each change, and raise the version for a release. `.gitignore` lists `.claude/settings.local.json` and `.codebase-memory/`.
- [ ] **Step 4: Remove Cursor references.** Run `grep -rniE 'cursor|codex|symlink|setup:agent-links|project\.mdc' . --exclude-dir=.git --exclude-dir=superpowers`. Only editor or CSS meanings, the symlink guard, and its warnings may remain.
- [ ] **Step 5:** Run `node scripts/check-kit.mjs --write && node scripts/check-kit.mjs && node --test`. Expected: no problems, all tests pass.
- [ ] **Step 6: Commit** `docs: rewrite for the Claude-only kit`

---

### Task 8: Check in real Claude Code

**Files:** none, unless a check fails

- [ ] **Step 1:** In a temp git repository, run `cp -R <kit>/.claude .` and add `src/list.tsx`.
- [ ] **Step 2:** Start Claude Code there. Confirm `/rcrdk-` lists 37 skills with descriptions.
- [ ] **Step 3:** With `/context` or `/memory`, confirm `core.md` loads at launch. After reading `src/list.tsx`, confirm `data-fetching.md` loads.
- [ ] **Step 4:** Ask for `gh pr list`. Expected: denied, naming `gh-personal`. Ask for a commit. Expected: a prompt. Repeat the commit in auto mode and record what happens in the README's hook section.
- [ ] **Step 5:** Ask for a list of posts that shows each author's name from `/users/:id`. Expected: Claude avoids one request per row, or says a batch endpoint is missing.
- [ ] **Step 6:** Edit one kit rule in the temp project, change the same rule in a temp copy of the kit, and run the installer. Expected: conflict reported, local edit kept, exit code 1.
- [ ] **Step 7:** Report each of the spec's five acceptance items as passed, failed, or not checked.
