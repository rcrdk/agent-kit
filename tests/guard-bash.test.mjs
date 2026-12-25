import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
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
	],
}

for (const [decision, commands] of Object.entries(CASES)) {
	for (const command of commands) {
		test(`${decision}: ${JSON.stringify(command)}`, () => {
			assert.equal(evaluateCommand(command).decision, decision)
		})
	}
}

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
