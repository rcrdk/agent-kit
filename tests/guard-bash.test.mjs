import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { evaluateCommand } from '../.claude/hooks/rcrdk-guard-bash.mjs'

const HOOK_PATH = fileURLToPath(new URL('../.claude/hooks/rcrdk-guard-bash.mjs', import.meta.url))

const CASES = {
	deny: [
		'gh pr view',
		'cd app && gh pr view',
		'/opt/homebrew/bin/gh api user',
		'GH_CONFIG_DIR=~/.x gh pr list',
		'gh-myside pr list',
		"zsh -ic 'gh pr view'",
		"zsh -ic 'GH_CONFIG_DIR=~/.x gh pr view'",
		'echo $(gh api user)',
		'echo "login: $(gh api user)"',
		'echo `gh api user`',
		'true\ngh pr view',
		'(gh pr view)',
		'if true; then gh pr view; fi',
		'env FOO=1 gh pr view',
		'cat list | xargs -n 1 gh pr view',
		'ls 2>&1 | gh pr create --body-file -',
		'gh pr view && git push --force',
		'jq .login <<< "$(gh api user)"',
		'jq . <<< "$j"\ngh pr merge 3',
		'timeout 30 gh pr list',
		'timeout -k 5 30 gh pr list',
		'nice -n 5 gh pr list',
		'2>/dev/null gh pr list',
		'> out.txt gh pr list',
		'tools=(a $(gh api user))',
	],
	allow: [
		"zsh -ic 'gh-personal pr view --json url'",
		'grep gh file.txt',
		'echo "gh pr"',
		"echo '$(gh api user)'",
		'git commit -m "explain --no-verify"',
		'git commit -m "--no-verify"',
		'git commit -am "never use gh"',
		'git commit -uno -m x',
		'git push origin main',
		'git push -n origin main',
		'git log --grep="push --force"',
		'command -v gh',
		'tools=(gh git jq)',
		'[[ $name =~ ^(gh|git)$ ]]',
		'[[ $name =~ (gh|git) ]] && echo yes',
		'case $x in\n  gh) echo a ;;\n  git|gh) echo b ;;\nesac',
		'git -C app status',
		'ls # gh pr view',
		'git commit -m "$(cat <<\'EOF\'\nfix(cli): stop (once) using\ngh pr view\ngit push --force\nEOF\n)"',
		'cat <<EOF > notes.md\ngh pr view\nEOF',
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
	],
}

for (const [decision, commands] of Object.entries(CASES)) {
	for (const command of commands) {
		test(`${decision}: ${JSON.stringify(command)}`, () => {
			assert.equal(evaluateCommand(command).decision, decision)
		})
	}
}

test('deny reason names gh-personal', () => {
	assert.match(evaluateCommand('gh pr view').reason, /gh-personal/)
})

const runHook = (input) => spawnSync('node', [HOOK_PATH], { input, encoding: 'utf8' })

test('prints a deny decision', () => {
	const { status, stdout } = runHook(JSON.stringify({ tool_input: { command: 'gh pr view' } }))
	const output = JSON.parse(stdout).hookSpecificOutput

	assert.equal(status, 0)
	assert.equal(output.hookEventName, 'PreToolUse')
	assert.equal(output.permissionDecision, 'deny')
})

for (const input of ['not json', '', '{}', '{"tool_input":{"command":"ls"}}']) {
	test(`stays silent for ${JSON.stringify(input)}`, () => {
		const { status, stdout } = runHook(input)
		assert.deepEqual([status, stdout], [0, ''])
	})
}
