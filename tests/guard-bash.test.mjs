import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { evaluateCommand } from '../.claude/hooks/rcrdk-guard-bash.mjs'

const HOOK_PATH = fileURLToPath(new URL('../.claude/hooks/rcrdk-guard-bash.mjs', import.meta.url))

const CASES = {
	allow: [
		'gh pr view --json url',
		'gh pr create --body-file - && git status',
		'grep "push --force" file.txt',
		'echo "git push --force"',
		"echo '$(git push --force)'",
		'git commit -m "explain --no-verify"',
		'git commit -m "--no-verify"',
		'git commit -am "never git push --force"',
		'git commit -uno -m x',
		'git push origin main',
		'git push -n origin main',
		'git log --grep="push --force"',
		'command -v git push --force',
		'args=(git push --force)',
		'[[ $name =~ ^(gh|git)$ ]]',
		'[[ $name =~ (gh|git) ]] && echo yes',
		'case $x in\n  gh) echo a ;;\n  git|gh) echo b ;;\nesac',
		'git -C app status',
		'ls # git push --force',
		'git commit -m "$(cat <<\'EOF\'\nfix(cli): stop (once) using\ngit push --force\nEOF\n)"',
		'cat <<EOF > notes.md\ngit push --force\nEOF',
		'git reset HEAD~1',
		'git reset --soft HEAD~1',
		'git clean -n',
		'git clean -ndx',
		'git clean -fdn',
		'git branch -d merged',
		'git branch --list -a',
		'git checkout main',
		'git checkout -b feat/x',
		'git checkout -b fix/a.ts origin/main',
		'git checkout --track origin/feat/x',
		'git checkout main 2>/dev/null',
		'git checkout main > out.txt',
		'git checkout 1.x',
		'git checkout v1.2.3',
		'git switch main',
		'git switch -c feat/x',
		'git branch -m new-name',
		'git branch feat/x main',
		'git branch --format "%(refname)"',
		'git worktree remove ../app-x',
		'git worktree add -f ../app-x',
		'git restore --staged src/a.ts',
		'git restore -S src/a.ts',
		'git stash',
		'git stash pop',
		'git push origin main:main',
		'git push --follow-tags',
		'git push -u origin feat/x',
		'git config user.name',
		'git config --get core.hooksPath',
		'HUSKY=1 git commit -m x',
		'HUSKY=0 npm install',
		'gh pr list',
		'gh pr view 4 --json state',
		'gh pr create --title "merge the delete button"',
		'gh repo view',
		'gh repo edit --add-topic react',
		'gh pr close 4',
		'gh pr close 4 -c "delete it"',
		'gh api graphql -f query="query { viewer { login } }"',
		'gh api graphql -f query="{ repository(name: \\"a\\") { deleteBranchOnMerge } }"',
		'gh api repos/a/b/pulls/4',
		'gh api repos/a/b/pulls/4/merge',
		'gh api -X POST repos/a/b/issues',
		'',
	],
	ask: [
		'git commit --no-verify -m x',
		'git commit -n -m x',
		'git commit -anm x',
		'git -C app commit --no-verify',
		'git -c user.name=x commit -n',
		'git push --no-verify',
		'git push --force',
		'git push -f',
		'git push -uf origin main',
		'git push --force-with-lease',
		'git push --force-with-lease=main origin main',
		'git push origin +main',
		'npm test && git push --force',
		'read a <<< "$x"\ngit push --force origin main',
		'git push --mirror',
		'git -C app commit -m x',
		'git -C app push',
		'cd app && git push --force',
		'/usr/bin/git push --force',
		'FOO=1 git push --force',
		"zsh -ic 'git push --force'",
		"zsh -ic 'FOO=1 git push --force'",
		'echo $(git push --force)',
		'echo "out: $(git push --force)"',
		'echo `git push --force`',
		'true\ngit push --force',
		'(git push --force)',
		'if true; then git push --force; fi',
		'case $x in\n  a) git push --force ;;\nesac',
		'env FOO=1 git push --force',
		'cat list | xargs -n 1 git push --force origin',
		'ls 2>&1 | git push --force',
		'gh pr view && git push --force',
		'jq . <<< "$(git push --force)"',
		'timeout 30 git push --force',
		'timeout -k 5 30 git push --force',
		'nice -n 5 git push --force',
		'2>/dev/null git push --force',
		'> out.txt git push --force',
		'args=(a $(git push --force))',
		'git commit --no-verif -m x',
		'git push --no-ver',
		'git push --forc',
		'HUSKY=0 git commit -m x',
		'env HUSKY=0 git push',
		'export HUSKY=0; git commit -m x',
		'git config core.hooksPath /dev/null',
		'git config set core.hookspath /dev/null',
		'git push origin --delete main',
		'git push -d origin main',
		'git push origin :main',
		'git push --prune origin',
		'git reset --hard',
		'git reset --hard origin/main',
		'git -C app reset --hard',
		'git clean -fdx',
		'git clean --force',
		'git branch -D feat/x',
		'git branch --delete --force feat/x',
		'git checkout .',
		'git checkout -- src/a.ts',
		'git checkout -f main',
		'git checkout src/a.ts',
		'git checkout README.md 2>/dev/null',
		'git checkout HEAD~1 src/a',
		'git checkout tests',
		'git checkout -B main',
		'git switch -C main',
		'git switch --force-create main',
		'git branch -f main HEAD~3',
		'git branch -M main',
		'git branch -C a b',
		'git reset --merge',
		'git worktree remove --force ../app-x',
		'git worktree remove -f ../app-x',
		'git switch --discard-changes main',
		'git restore src/a.ts',
		'git restore --staged --worktree src/a.ts',
		'git stash drop',
		'git stash clear',
		'gh pr merge 4 --merge',
		'gh -R a/b pr merge 4',
		'gh pr merge --auto',
		'cd app && gh pr merge',
		'gh repo delete a/b --yes',
		'gh release delete v1',
		'gh pr close 4 --delete-branch',
		'gh pr close 4 -d',
		'gh repo archive a/b',
		'gh repo edit --visibility private',
		'gh repo edit a/b --visibility=public',
		'gh api graphql -f query="mutation { mergePullRequest(input: {}) { clientMutationId } }"',
		'gh api graphql -f query="mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }"',
		'gh api graphql -f query="mutation { deleteRef(input: {}) { clientMutationId } }"',
		'gh api -X DELETE repos/a/b',
		'gh api --method=delete repos/a/b',
		'gh api -XDELETE repos/a/b',
		'gh api -X PUT repos/a/b/pulls/4/merge',
	],
}

for (const [decision, commands] of Object.entries(CASES)) {
	for (const command of commands) {
		test(`${decision}: ${JSON.stringify(command)}`, () => {
			assert.equal(evaluateCommand(command).decision, decision)
		})
	}
}

test('looks for checked out files in the given folder', () => {
	const folder = mkdtempSync(join(tmpdir(), 'guard-bash-'))
	writeFileSync(join(folder, 'Makefile'), '')

	assert.equal(evaluateCommand('git checkout Makefile', folder).decision, 'ask')
	assert.equal(evaluateCommand('git checkout Makefile', tmpdir()).decision, 'allow')
})

const runHook = (input) => spawnSync('node', [HOOK_PATH], { input, encoding: 'utf8' })

test('prints an ask decision', () => {
	const { status, stdout } = runHook(JSON.stringify({ tool_input: { command: 'git push --force' } }))
	const output = JSON.parse(stdout).hookSpecificOutput

	assert.equal(status, 0)
	assert.equal(output.hookEventName, 'PreToolUse')
	assert.equal(output.permissionDecision, 'ask')
})

for (const input of ['not json', '', '{}', '{"tool_input":{"command":"ls"}}', '{"tool_input":{"command":"gh pr view"}}']) {
	test(`stays silent for ${JSON.stringify(input)}`, () => {
		const { status, stdout } = runHook(input)
		assert.deepEqual([status, stdout], [0, ''])
	})
}
