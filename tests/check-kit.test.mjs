import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

import { checkKit } from '../scripts/check-kit.mjs'

const skill = ({ name, description = 'Does a thing. Use when testing.', extra = '', body = '' }) =>
	`---\nname: ${name}\ndescription: ${description}\n${extra}---\n\n# Title\n\n${body}\n`

const README = '[2 skills](docs/skills.md) [2 rules](docs/rules.md)\n'

const SKILLS_DOC = ['| `/rcrdk-on` | a |', '| `/rcrdk-off` 👤 | b |', ''].join('\n')

const RULES_DOC = [
	'| [`core`](../.claude/rules/rcrdk/core.md) | c |',
	'<summary>TypeScript · 1 rules</summary>',
	'| [`scoped`](../.claude/rules/rcrdk/scoped.md) | d |',
	'</details>',
	'',
].join('\n')

const agent = (tools) => ({ '.claude/agents/rcrdk-a.md': `---\nname: rcrdk-a\n${tools}skills:\n  - rcrdk-on\n---\n` })

const BASE_FILES = {
	'README.md': README,
	'docs/skills.md': SKILLS_DOC,
	'docs/rules.md': RULES_DOC,
	'.claude/settings.json': '{}\n',
	'.claude/rules/rcrdk/core.md': '# Core\n',
	'.claude/rules/rcrdk/scoped.md': "---\npaths:\n  - '**/*.ts'\n---\n\n# Scoped\n",
	'.claude/skills/rcrdk-on/SKILL.md': skill({ name: 'rcrdk-on' }),
	'.claude/skills/rcrdk-off/SKILL.md': skill({ name: 'rcrdk-off', extra: 'disable-model-invocation: true\n' }),
}

const writeFiles = (root, files) => {
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true })
		writeFileSync(join(root, path), content)
	}
}

const makeKit = (overrides = {}) => {
	const root = mkdtempSync(join(tmpdir(), 'check-kit-'))
	writeFiles(root, { ...BASE_FILES, ...overrides })
	return root
}

const withSkill = (options) => ({ '.claude/skills/rcrdk-on/SKILL.md': skill({ name: 'rcrdk-on', ...options }) })

test('accepts a valid kit', () => {
	assert.deepEqual(checkKit(makeKit()), [])
})

const REJECTED = [
	['rejects mdc files', { '.claude/rules/rcrdk/a.mdc': 'x' }, /\.mdc/],
	['rejects unprefixed skill', { '.claude/skills/foo/SKILL.md': skill({ name: 'foo' }) }, /rcrdk-/],
	['rejects name mismatch', withSkill({ name: 'rcrdk-other' }), /name/],
	['rejects missing description', withSkill({ description: '' }), /description/],
	['rejects long description', withSkill({ description: `Use when ${'x'.repeat(292)}` }), /300/],
	['rejects old description style', withSkill({ description: 'Activated with /x. Use when y' }), /Activated with/],
	['requires "Use when"', withSkill({ description: 'Does a thing.' }), /Use when/],
	['rejects a description YAML cannot parse', withSkill({ description: 'Does this: that. Use when x' }), /quote/],
	['requires paths', { '.claude/rules/rcrdk/scoped.md': '# Scoped\n' }, /paths/],
	['limits core size', { '.claude/rules/rcrdk/core.md': 'x'.repeat(8193) }, /8192/],
	['rejects dead links', withSkill({ body: '[x](missing.md)' }), /missing\.md/],
	['rejects unknown skill reference', withSkill({ body: 'See `/rcrdk-nope`' }), /rcrdk-nope/],
	['rejects plugin references', withSkill({ body: 'Load superpowers:tdd' }), /superpowers:/],
	['rejects running a disabled skill', withSkill({ body: 'Run `/rcrdk-off`' }), /rcrdk-off/],
	['rejects unlimited Bash', withSkill({ extra: 'allowed-tools: Read, Bash, Edit\n' }), /Bash without a command/],
	['rejects a Bash wildcard', withSkill({ extra: 'allowed-tools: Bash(*)\n' }), /Bash without a command/],
	['rejects unlimited Bash in a list', withSkill({ extra: 'allowed-tools:\n  - Read\n  - Bash\n' }), /Bash without a command/],
	['rejects broken settings', { '.claude/settings.json': '{bad' }, /not valid JSON/],
	['rejects a missing hook file', { '.claude/settings.json': '{"a":"${CLAUDE_PROJECT_DIR}/.claude/hooks/x.mjs"}' }, /x\.mjs/],
	['rejects a broken JSON template', { '.claude/skills/rcrdk-on/templates/a.json': '{' }, /not valid JSON/],
	['rejects a missing template', { '.claude/skills/rcrdk-on/templates/README.md': '| `a` | `b.json` | `c` |\n' }, /b\.json/],
	['rejects an agent that can change things', agent('tools: Read, Bash\n'), /Bash is not read-only/],
	['rejects an agent without a tools list', agent(''), /no tools list/],
	['rejects an unlisted skill', { 'docs/skills.md': SKILLS_DOC.replace('| `/rcrdk-on` | a |', '') }, /rcrdk-on is not in/],
	['rejects a wrong 👤 mark', { 'docs/skills.md': SKILLS_DOC.replace(' 👤', '') }, /👤 mark of rcrdk-off/],
	['rejects an unlisted rule', { 'docs/rules.md': RULES_DOC.replace(/.*`scoped`.*/, '') }, /scoped is not in/],
	['rejects a wrong total', { 'README.md': README.replace('2 rules', '9 rules') }, /says 9 rules/],
	['rejects a wrong group total', { 'docs/rules.md': RULES_DOC.replace('· 1 rules', '· 5 rules') }, /group says 5/],
	['rejects hardcoded package manager', withSkill({ body: 'Type pnpm test' }), /pnpm/],
]

for (const [name, overrides, pattern] of REJECTED) {
	test(name, () => {
		const problems = checkKit(makeKit(overrides))
		assert.ok(
			problems.some((problem) => pattern.test(problem)),
			`expected ${pattern} in ${JSON.stringify(problems)}`,
		)
	})
}

test('accepts a read-only agent', () => {
	assert.deepEqual(checkKit(makeKit(agent('tools: Read, Grep, Glob\n'))), [])
})

test('rejects a kit without the skill and rule lists', () => {
	const root = makeKit()
	rmSync(join(root, 'docs'), { recursive: true })

	const problems = checkKit(root)

	assert.ok(problems.includes('docs/skills.md: is missing'))
	assert.ok(problems.includes('docs/rules.md: is missing'))
})

test('rejects symlinks', () => {
	const root = makeKit()
	symlinkSync('core.md', join(root, '.claude/rules/rcrdk/link.md'))
	assert.ok(checkKit(root).some((problem) => /symlink/.test(problem)))
})

test('accepts Bash limited to a command', () => {
	assert.deepEqual(checkKit(makeKit(withSkill({ extra: 'allowed-tools: Bash(git status:*), Read\n' }))), [])
})

test('allows suggesting a disabled skill', () => {
	assert.deepEqual(checkKit(makeKit(withSkill({ body: 'Suggest `/rcrdk-off` to the user' }))), [])
})

test('allows docs for people to say "run" for a disabled skill', () => {
	assert.deepEqual(checkKit(makeKit({ 'docs/a.md': 'Run `/rcrdk-off`\n' })), [])
})

test('ignores links and references inside code blocks', () => {
	assert.deepEqual(checkKit(makeKit(withSkill({ body: '```md\n[x](missing.md) /rcrdk-nope\n```' }))), [])
})

test('ignores worktrees and scratch folders', () => {
	const root = makeKit()
	writeFiles(root, { '.claude/worktrees/a/.claude/rules/rcrdk/x.mdc': 'x', '.superpowers/note.md': '[x](missing.md)' })
	assert.deepEqual(checkKit(root), [])
})
