import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { applyInstall, planInstall } from '../scripts/install.mjs'
import { buildManifest } from '../scripts/lib/manifest.mjs'

const CLI_PATH = fileURLToPath(new URL('../scripts/install.mjs', import.meta.url))
const RULE = 'rules/rcrdk/one.md'
const HOOK = 'hooks/rcrdk-guard-bash.mjs'
const OTHER_RULE = 'rules/rcrdk/two.md'
const ruleContent = (text) => `---\npaths:\n  - '**/*.ts'\n---\n\n# ${text}\n`

const KIT_SETTINGS = {
	permissions: { allow: ['Glob'], ask: ['Bash(git push:*)'] },
	hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node', args: ['.claude/hooks/rcrdk-guard-bash.mjs'] }] }] },
}

const makeDirectory = () => mkdtempSync(join(tmpdir(), 'install-'))

const write = (root, path, content) => {
	const target = join(root, '.claude', path)
	mkdirSync(dirname(target), { recursive: true })
	writeFileSync(target, content)
}

const read = (root, path) => readFileSync(join(root, '.claude', path), 'utf8')
const has = (root, path) => existsSync(join(root, '.claude', path))

const releaseKit = (kitRoot) =>
	write(kitRoot, 'agent-kit.json', JSON.stringify(buildManifest(join(kitRoot, '.claude'), '1.0.0')))

const makeKit = () => {
	const kitRoot = makeDirectory()
	write(kitRoot, 'rules/rcrdk/core.md', '# Core\n')
	write(kitRoot, RULE, ruleContent('One'))
	write(kitRoot, OTHER_RULE, ruleContent('Two'))
	write(kitRoot, 'settings.json', JSON.stringify(KIT_SETTINGS))
	releaseKit(kitRoot)
	return kitRoot
}

const install = (kitRoot, projectRoot, force = []) => {
	const plan = planInstall({ kitRoot, projectRoot, force })
	applyInstall(plan, { kitRoot, projectRoot })
	return plan
}

const makeInstalled = () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	install(kitRoot, projectRoot)
	return { kitRoot, projectRoot }
}

const changeKit = (kitRoot, path, content) => {
	write(kitRoot, path, content)
	releaseKit(kitRoot)
}

const typeOf = (plan, path) => plan.actions.find((action) => action.path === path)?.type
const snapshot = (root) => readdirSync(root, { recursive: true }).sort()

test('adds missing files to a new project', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	const plan = install(kitRoot, projectRoot)

	assert.equal(typeOf(plan, RULE), 'add')
	assert.equal(read(projectRoot, RULE), ruleContent('One'))
	assert.deepEqual(JSON.parse(read(projectRoot, 'agent-kit.json')), JSON.parse(read(kitRoot, 'agent-kit.json')))
})

test('has nothing to do on a second run', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	const settings = read(projectRoot, 'settings.json')

	const plan = install(kitRoot, projectRoot)

	assert.deepEqual([plan.actions, plan.hasNewSettings], [[], false])
	assert.equal(read(projectRoot, 'settings.json'), settings)
})

test('updates files that were not edited', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	changeKit(kitRoot, RULE, ruleContent('New'))

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'update')
	assert.equal(read(projectRoot, RULE), ruleContent('New'))
})

test('keeps local edits when the kit did not change', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	write(projectRoot, RULE, 'mine')

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'keep')
	assert.equal(read(projectRoot, RULE), 'mine')
})

test('conflict is kept and reported again on the next run', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	write(projectRoot, RULE, 'mine')
	changeKit(kitRoot, RULE, ruleContent('New'))

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'conflict')
	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'conflict')
	assert.equal(read(projectRoot, RULE), 'mine')
})

test('leaves deleted files deleted, on every run', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	rmSync(join(projectRoot, '.claude', RULE))
	changeKit(kitRoot, RULE, ruleContent('New'))

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'deleted')
	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'deleted')
	assert.equal(has(projectRoot, RULE), false)
})

test('removes unedited files the kit dropped', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	rmSync(join(kitRoot, '.claude', RULE))
	releaseKit(kitRoot)

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'remove')
	assert.equal(has(projectRoot, RULE), false)
})

test('keeps edited files the kit dropped', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	write(projectRoot, RULE, 'mine')
	rmSync(join(kitRoot, '.claude', RULE))
	releaseKit(kitRoot)

	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'orphan')
	assert.equal(read(projectRoot, RULE), 'mine')
})

test('force takes the kit version of one file only', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	write(projectRoot, RULE, 'mine')
	write(projectRoot, OTHER_RULE, 'mine')
	write(kitRoot, OTHER_RULE, ruleContent('New two'))
	changeKit(kitRoot, RULE, ruleContent('New'))
	const plan = install(kitRoot, projectRoot, [RULE])

	assert.equal(read(projectRoot, RULE), ruleContent('New'))
	assert.equal(read(projectRoot, OTHER_RULE), 'mine')
	assert.equal(typeOf(plan, OTHER_RULE), 'conflict')
})

test('keep settles a conflict until the kit changes that file again', () => {
	const { kitRoot, projectRoot } = makeInstalled()
	write(projectRoot, RULE, 'merged')
	changeKit(kitRoot, RULE, ruleContent('New'))
	const plan = planInstall({ kitRoot, projectRoot, keep: [RULE] })
	applyInstall(plan, { kitRoot, projectRoot })

	assert.equal(typeOf(plan, RULE), 'keep')
	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'keep')
	assert.equal(read(projectRoot, RULE), 'merged')

	changeKit(kitRoot, RULE, ruleContent('Newer'))
	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'conflict')
})

test('does not bring back the hook entry after the hook file was deleted', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	changeKit(kitRoot, HOOK, '// hook')
	install(kitRoot, projectRoot)
	rmSync(join(projectRoot, '.claude', HOOK))
	write(projectRoot, 'settings.json', '{}')
	install(kitRoot, projectRoot)

	assert.equal(JSON.parse(read(projectRoot, 'settings.json')).hooks, undefined)
})

test('force rejects a path the kit does not have', () => {
	assert.throws(() => planInstall({ kitRoot: makeKit(), projectRoot: makeDirectory(), force: ['nope.md'] }), /nope\.md/)
})

test('without a manifest, a different file is a conflict and an equal one is adopted', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	write(projectRoot, RULE, 'mine')
	write(projectRoot, OTHER_RULE, ruleContent('Two'))
	const plan = install(kitRoot, projectRoot)

	assert.equal(typeOf(plan, RULE), 'conflict')
	assert.equal(typeOf(plan, OTHER_RULE), undefined)
	assert.equal(read(projectRoot, RULE), 'mine')
	assert.ok(JSON.parse(read(projectRoot, 'agent-kit.json')).files[OTHER_RULE])
	assert.equal(typeOf(install(kitRoot, projectRoot), RULE), 'conflict')
})

test('settings merge keeps project entries and adds missing ones once', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	const own = { matcher: 'Edit', hooks: [{ type: 'command', command: 'mine' }] }
	write(
		projectRoot,
		'settings.json',
		JSON.stringify({ model: 'opus', permissions: { allow: ['Read'] }, hooks: { PreToolUse: [own] } }),
	)
	install(kitRoot, projectRoot)
	install(kitRoot, projectRoot)

	assert.deepEqual(JSON.parse(read(projectRoot, 'settings.json')), {
		model: 'opus',
		permissions: { allow: ['Read', 'Glob'], ask: ['Bash(git push:*)'] },
		hooks: { PreToolUse: [own, ...KIT_SETTINGS.hooks.PreToolUse] },
	})
})

test('invalid settings.json stops without writing', () => {
	const projectRoot = makeDirectory()
	write(projectRoot, 'settings.json', '{ nope')
	const before = snapshot(projectRoot)

	assert.throws(() => install(makeKit(), projectRoot), /settings\.json/)
	assert.deepEqual(snapshot(projectRoot), before)
})

test('a manifest cannot point outside the kit files', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	writeFileSync(join(projectRoot, 'rcrdk-notes.md'), 'x')
	const { files } = buildManifest(projectRoot, '1.0.0')
	write(projectRoot, 'agent-kit.json', JSON.stringify({ version: '1', files: { '../rcrdk-notes.md': files['rcrdk-notes.md'] } }))

	assert.throws(() => install(kitRoot, projectRoot), /agent-kit\.json/)
	assert.equal(existsSync(join(projectRoot, 'rcrdk-notes.md')), true)
})

for (const link of ['.claude', '.claude/rules', '.claude/commands', `.claude/${RULE}`]) {
	test(`refuses a symlink at ${link}`, () => {
		const projectRoot = makeDirectory()
		const target = makeDirectory()
		mkdirSync(dirname(join(projectRoot, link)), { recursive: true })
		symlinkSync(target, join(projectRoot, link))

		assert.throws(() => install(makeKit(), projectRoot), (error) => error.message.includes(link))
		assert.deepEqual(readdirSync(target), [])
		assert.ok(lstatSync(join(projectRoot, link)).isSymbolicLink())
	})
}

test('refuses a missing directory', () => {
	assert.throws(() => install(makeKit(), join(tmpdir(), 'does-not-exist-rcrdk')), /not a directory/)
})

test('refuses the kit itself', () => {
	const kitRoot = makeKit()
	assert.throws(() => install(kitRoot, kitRoot), /kit itself/)
})

test('refuses a kit with problems', () => {
	const kitRoot = makeKit()
	write(kitRoot, RULE, '# No paths\n')
	assert.throws(() => install(kitRoot, makeDirectory()), /check-kit/)
})

test('never touches project files', () => {
	const kitRoot = makeKit()
	const projectRoot = makeDirectory()
	write(projectRoot, 'rules/project.md', 'mine')
	write(projectRoot, 'skills/abacatepay/SKILL.md', 'mine')
	install(kitRoot, projectRoot)

	assert.equal(read(projectRoot, 'rules/project.md'), 'mine')
	assert.equal(read(projectRoot, 'skills/abacatepay/SKILL.md'), 'mine')
})

const runCli = (...args) => spawnSync('node', [CLI_PATH, ...args], { encoding: 'utf8' })

test('dry run writes nothing', () => {
	const projectRoot = makeDirectory()
	const { status, stdout } = runCli(projectRoot, '--dry-run')

	assert.equal(status, 0)
	assert.match(stdout, /dry run/)
	assert.deepEqual(snapshot(projectRoot), [])
})

test('CLI rejects unknown options and a missing project', () => {
	assert.equal(runCli().status, 1)
	assert.equal(runCli('.', '--nope').status, 1)
	assert.equal(runCli('.', '--force').status, 1)
})
