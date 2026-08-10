#!/usr/bin/env node
/**
 * Install agent-kit into a consumer repository by copying its content in.
 *
 * Consumers do not reference agent-kit at runtime: rules, personas, commands and
 * skills are copied into <consumer>/agents/ as committed files, and the consumer
 * gets its own scripts/setup-agent-links.mjs that only manages symlinks and
 * generated files. There is no submodule and nothing is fetched on install.
 *
 * Usage — run from the consumer repo, pointing at an agent-kit checkout:
 *   node /path/to/agent-kit/scripts/setup-consumer.mjs
 *   node /path/to/agent-kit/scripts/setup-consumer.mjs --dry-run
 *
 * Options:
 *   --no-vendor      Wire scripts and config only; leave agents/ content untouched
 *   --force-scripts  Overwrite scripts/setup-agent-links.mjs from the template
 *   --dry-run        Print planned changes without writing
 *   --skip-run       Do not run setup:agent-links at the end
 */

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const TEMPLATES_DIR = join(KIT_ROOT, 'templates')

const PACKAGE_MANAGERS = {
	pnpm: { lockfiles: ['pnpm-lock.yaml'], run: 'pnpm', addExact: 'pnpm add -E' },
	yarn: { lockfiles: ['yarn.lock'], run: 'yarn', addExact: 'yarn add --exact' },
	bun: { lockfiles: ['bun.lock', 'bun.lockb'], run: 'bun run', addExact: 'bun add --exact' },
	npm: { lockfiles: ['package-lock.json'], run: 'npm run', addExact: 'npm install --save-exact' },
}

/**
 * Only generated views are ignored. Everything under agents/ is committed —
 * it is the consumer's own copy, not a checkout of something else.
 */
const GITIGNORE_ENTRIES = [
	'# Agent symlinks and generated files (created by setup:agent-links)',
	'.cursor/rules',
	'.cursor/skills',
	'.cursor/commands',
	'.cursor/agents',
	'.claude/rules',
	'.claude/commands',
	'.claude/skills',
	'.claude/agents',
	'.claude/settings.local.json',
	'CLAUDE.md',
	'.cursorrules',
	'agents/commit-messages.cursorrules',
	'# Codebase Memory MCP (local index — see /rcrdk-index-codebase)',
	'.codebase-memory/',
]

/** Folders copied verbatim from agent-kit into <consumer>/agents/. */
const VENDORED = [
	{ from: 'rules', to: 'agents/rules', match: (name) => name.endsWith('.mdc') },
	{ from: 'personas', to: 'agents/personas', match: (name) => name.endsWith('.md') },
	{ from: 'commands', to: 'agents/commands', match: (name) => name.endsWith('.md') },
]

const buildPackageScripts = () => ({ 'setup:agent-links': 'node scripts/setup-agent-links.mjs' })

const parseArgs = (argv) => {
	const options = { vendor: true, forceScripts: false, dryRun: false, skipRun: false }

	for (const arg of argv) {
		if (arg === '--no-vendor') {
			options.vendor = false
			continue
		}

		if (arg === '--force-scripts') {
			options.forceScripts = true
			continue
		}

		if (arg === '--dry-run') {
			options.dryRun = true
			continue
		}

		if (arg === '--skip-run') {
			options.skipRun = true
			continue
		}

		if (arg === '--help' || arg === '-h') {
			console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)?.[1] ?? '')
			process.exit(0)
		}

		throw new Error(`Unknown argument: ${arg}`)
	}

	return options
}

const resolveConsumerRoot = () => {
	const fromGit = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' })

	if (fromGit.status === 0 && fromGit.stdout.trim()) return fromGit.stdout.trim()

	return process.cwd()
}

const readTemplate = (fileName) => readFileSync(join(TEMPLATES_DIR, fileName), 'utf8')

const readPackageJson = (consumerRoot) => {
	const packageJsonPath = join(consumerRoot, 'package.json')
	if (!existsSync(packageJsonPath)) return {}

	try {
		return JSON.parse(readFileSync(packageJsonPath, 'utf8'))
	} catch {
		return {}
	}
}

const detectPackageManager = (consumerRoot) => {
	const packageJson = readPackageJson(consumerRoot)
	const declared = String(packageJson.packageManager ?? '').split('@').at(0)

	if (PACKAGE_MANAGERS[declared]) return declared

	const fromLockfile = Object.keys(PACKAGE_MANAGERS).find((name) =>
		PACKAGE_MANAGERS[name].lockfiles.some((lockfile) => existsSync(join(consumerRoot, lockfile))),
	)

	return fromLockfile ?? 'npm'
}

const detectTestRunner = (consumerRoot) => {
	const packageJson = readPackageJson(consumerRoot)
	const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies }

	if (dependencies.vitest) return 'Vitest'
	if (dependencies.jest) return 'Jest'

	return null
}

const buildTokens = (consumerRoot) => {
	const packageManager = detectPackageManager(consumerRoot)
	const testRunner = detectTestRunner(consumerRoot)

	return {
		pm: packageManager,
		run: PACKAGE_MANAGERS[packageManager].run,
		addExact: PACKAGE_MANAGERS[packageManager].addExact,
		testRunner: testRunner ?? "the project's test runner",
		tests: Boolean(testRunner),
	}
}

// <!-- if:tests --> … <!-- /if:tests --> keeps the body only when the flag is on; if:!tests inverts it.
const CONDITIONAL_BLOCK = /[ \t]*<!-- if:(!?)([a-z-]+) -->\n([\s\S]*?)[ \t]*<!-- \/if:\1\2 -->\n/g

const renderConditionalBlocks = (content, tokens) =>
	content.replace(CONDITIONAL_BLOCK, (_match, negation, name, body) => {
		const isEnabled = Boolean(tokens[name])
		const keepBody = negation === '!' ? !isEnabled : isEnabled

		return keepBody ? body : ''
	})

const renderTokens = (content, consumerRoot) => {
	const tokens = buildTokens(consumerRoot)

	return renderConditionalBlocks(content, tokens).replace(
		/\{\{(pm|run|addExact|testRunner)\}\}/g,
		(_match, token) => tokens[token],
	)
}

/**
 * The shared AGENTS.md body is injected once, at install time. After that it is
 * the consumer's prose — nothing regenerates it, so a project can adapt it.
 */
const renderAgentsMd = (consumerRoot) => {
	const basePath = join(KIT_ROOT, 'agents-md/base.md')
	const base = existsSync(basePath) ? readFileSync(basePath, 'utf8').trim() : ''
	const template = readTemplate('AGENTS.md').replace('<!-- INSERT:agent-kit-base -->', base)

	return renderTokens(template.replaceAll('__PROJECT_TITLE__', basename(consumerRoot)), consumerRoot)
}

const ensureDirectory = (directoryPath, dryRun) => {
	if (existsSync(directoryPath)) return

	if (dryRun) {
		console.log(`  [dry-run] mkdir ${directoryPath}`)
		return
	}

	mkdirSync(directoryPath, { recursive: true })
}

const writeFileIfNeeded = ({ path, content, dryRun, force = false }) => {
	if (existsSync(path) && !force) {
		const existing = readFileSync(path, 'utf8')

		if (existing === content) {
			console.log(`  ✓ ${path} (unchanged)`)
			return false
		}

		console.log(`  ↷ ${path} (exists — skip; edit manually or pass --force-scripts)`)
		return false
	}

	if (dryRun) {
		console.log(`  [dry-run] write ${path}`)
		return true
	}

	ensureDirectory(dirname(path), dryRun)
	writeFileSync(path, content, 'utf8')
	console.log(`  + ${path}`)
	return true
}

const listKitFiles = (kitFolder, match) => {
	const sourcePath = join(KIT_ROOT, kitFolder)
	if (!existsSync(sourcePath)) return []

	return readdirSync(sourcePath, { withFileTypes: true })
		.filter((entry) => entry.isFile() && match(entry.name))
		.map((entry) => entry.name)
		.sort()
}

const listKitSkills = () => {
	const skillsPath = join(KIT_ROOT, 'skills')
	if (!existsSync(skillsPath)) return []

	return readdirSync(skillsPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && existsSync(join(skillsPath, entry.name, 'SKILL.md')))
		.map((entry) => entry.name)
		.sort()
}

/**
 * Copies agent-kit content over the consumer's own copies. Files the consumer
 * added itself are left alone — only names agent-kit ships are overwritten.
 */
const vendorContent = (consumerRoot, dryRun) => {
	console.log('\nCopying agent-kit content')

	for (const { from, to, match } of VENDORED) {
		const fileNames = listKitFiles(from, match)

		if (fileNames.length === 0) {
			console.log(`  ! ${from}/ is empty in agent-kit — skipped`)
			continue
		}

		if (dryRun) {
			console.log(`  [dry-run] copy ${fileNames.length} files → ${to}/`)
			continue
		}

		ensureDirectory(join(consumerRoot, to), dryRun)

		for (const fileName of fileNames) {
			cpSync(join(KIT_ROOT, from, fileName), join(consumerRoot, to, fileName))
		}

		console.log(`  + ${to}/ (${fileNames.length} files)`)
	}

	const skillNames = listKitSkills()

	if (skillNames.length === 0) return

	if (dryRun) {
		console.log(`  [dry-run] copy ${skillNames.length} skills → agents/skills/`)
		return
	}

	ensureDirectory(join(consumerRoot, 'agents/skills'), dryRun)

	for (const skillName of skillNames) {
		cpSync(join(KIT_ROOT, 'skills', skillName), join(consumerRoot, 'agents/skills', skillName), { recursive: true })
	}

	console.log(`  + agents/skills/ (${skillNames.length} skills)`)
}

const mergeGitignore = (consumerRoot, dryRun) => {
	const gitignorePath = join(consumerRoot, '.gitignore')
	const existing = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : ''
	const isComment = (entry) => entry.startsWith('#')
	const candidates = GITIGNORE_ENTRIES.filter((entry) => !existing.includes(entry))
	const hasRealEntry = candidates.some((entry) => !isComment(entry))

	// A project that reworded the section headers still has the patterns — do not
	// append orphan comments just because the wording drifted.
	const missing = hasRealEntry ? candidates : []

	if (missing.length === 0) {
		console.log('  ✓ .gitignore (agent entries present)')
		return
	}

	const block = `\n${missing.join('\n')}\n`
	const next = existing.endsWith('\n') ? `${existing}${block.trimEnd()}\n` : `${existing}\n${block.trimEnd()}\n`

	if (dryRun) {
		console.log('  [dry-run] append to .gitignore:', missing.join(', '))
		return
	}

	writeFileSync(gitignorePath, next, 'utf8')
	console.log(`  + .gitignore (${missing.length} entries added)`)
}

/**
 * agents/ holds verbatim copies of agent-kit files. Formatting them in the
 * consumer would make every later copy-in diff every file.
 */
const mergePrettierignore = (consumerRoot, dryRun) => {
	const prettierignorePath = join(consumerRoot, '.prettierignore')
	if (!existsSync(prettierignorePath)) return

	const existing = readFileSync(prettierignorePath, 'utf8')
	if (existing.includes('/agents/rules')) {
		console.log('  ✓ .prettierignore (agent entries present)')
		return
	}

	const block = [
		'# Copied verbatim from agent-kit. Formatting them here would make every future',
		'# copy-in produce a diff in every file, hiding the changes that matter.',
		'/agents/rules',
		'/agents/personas',
		'/agents/commands',
		'/agents/skills',
	].join('\n')

	if (dryRun) {
		console.log('  [dry-run] append agents/ entries to .prettierignore')
		return
	}

	const separator = existing.endsWith('\n') ? '\n' : '\n\n'
	writeFileSync(prettierignorePath, `${existing}${separator}${block}\n`, 'utf8')
	console.log('  + .prettierignore (agents/ entries added)')
}

const mergePackageJsonScripts = (consumerRoot, dryRun) => {
	const packageJsonPath = join(consumerRoot, 'package.json')

	if (!existsSync(packageJsonPath)) {
		console.log('  ! package.json not found — add setup:agent-links manually')
		return
	}

	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
	packageJson.scripts ??= {}

	let changed = false

	for (const [scriptName, scriptCommand] of Object.entries(buildPackageScripts())) {
		if (packageJson.scripts[scriptName] === scriptCommand) continue

		if (packageJson.scripts[scriptName]) {
			console.log(`  ! package.json scripts.${scriptName} exists with different value — skipped`)
			continue
		}

		packageJson.scripts[scriptName] = scriptCommand
		changed = true
	}

	if (!changed) {
		console.log('  ✓ package.json scripts (setup:agent-links present)')
		return
	}

	if (dryRun) {
		console.log('  [dry-run] update package.json setup:agent-links script')
		return
	}

	writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, '\t')}\n`, 'utf8')
	console.log('  + package.json (setup:agent-links added)')
}

const runCommand = (command, args, cwd, dryRun) => {
	const label = [command, ...args].join(' ')

	if (dryRun) {
		console.log(`  [dry-run] ${label}`)
		return 0
	}

	const result = spawnSync(command, args, { cwd, stdio: 'inherit' })
	return result.status ?? 1
}

const main = () => {
	const options = parseArgs(process.argv.slice(2))
	const consumerRoot = resolveConsumerRoot()

	if (consumerRoot === KIT_ROOT) {
		throw new Error('Run this from the consumer repository, not from agent-kit itself.')
	}

	const packageManager = detectPackageManager(consumerRoot)

	console.log('\nagent-kit consumer setup')
	console.log(`  kit:     ${KIT_ROOT}`)
	console.log(`  root:    ${consumerRoot}`)
	console.log(`  manager: ${packageManager}`)
	console.log(`  vendor:  ${options.vendor ? 'yes (copy agents/ content)' : 'no (--no-vendor)'}`)
	console.log(options.dryRun ? '  mode:    dry-run\n' : '')

	if (options.vendor) vendorContent(consumerRoot, options.dryRun)

	console.log('\nWiring config')

	mergeGitignore(consumerRoot, options.dryRun)
	mergePrettierignore(consumerRoot, options.dryRun)

	const stubs = [
		['agents/README.md', 'agents-README.md'],
		['agents/rules/README.md', 'agents-rules-README.md'],
		['agents/commands/README.md', 'agents-commands-README.md'],
		['agents/personas/README.md', 'agents-personas-README.md'],
		['agents/skills/README.md', 'agents-skills-README.md'],
	]

	for (const [target, template] of stubs) {
		writeFileIfNeeded({
			path: join(consumerRoot, target),
			content: readTemplate(template),
			dryRun: options.dryRun,
		})
	}

	writeFileIfNeeded({
		path: join(consumerRoot, 'scripts/setup-agent-links.mjs'),
		content: readTemplate('setup-agent-links.mjs'),
		dryRun: options.dryRun,
		force: options.forceScripts,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/commands.md'),
		content: renderTokens(readTemplate('agents-commands.md'), consumerRoot),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'AGENTS.md'),
		content: renderAgentsMd(consumerRoot),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, '.mcp.json'),
		content: readTemplate('mcp.json'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, '.cursor/mcp.json'),
		content: readTemplate('mcp.json'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, '.claude/settings.json'),
		content: readTemplate('claude-settings.json'),
		dryRun: options.dryRun,
	})

	mergePackageJsonScripts(consumerRoot, options.dryRun)

	if (options.skipRun) {
		console.log('\nSkipped setup:agent-links (--skip-run)\n')
		return
	}

	console.log('\nRunning setup:agent-links …')
	const linksStatus = runCommand('node', ['scripts/setup-agent-links.mjs'], consumerRoot, options.dryRun)
	if (linksStatus !== 0) process.exit(linksStatus)

	console.log('\n✓ agent-kit consumer setup complete')
	console.log('  Next: reload Cursor, run /rcrdk-index-codebase if using Codebase Memory MCP')
	console.log('  agents/ is now this project\'s own — commit it, and mirror reusable edits upstream\n')
}

try {
	main()
} catch (error) {
	const message = error instanceof Error ? error.message : 'setup-consumer failed'
	console.error(`\n✗ ${message}\n`)
	process.exit(1)
}
