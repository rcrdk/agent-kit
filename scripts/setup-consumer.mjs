#!/usr/bin/env node
/**
 * Bootstrap agent-kit in a consumer repository.
 *
 * Usage (from repo root, after agent-kit submodule exists or with --add-submodule):
 *   node .agents/agent-kit/scripts/setup-consumer.mjs
 *   node .agents/agent-kit/scripts/setup-consumer.mjs --skills
 *   node .agents/agent-kit/scripts/setup-consumer.mjs --add-submodule
 *
 * Options:
 *   --skills              Use .agents/skills layout for skill submodules
 *   --add-submodule       Run git submodule add when .agents/agent-kit is missing
 *   --update              Fetch latest agent-kit (origin/main) and re-init all submodules
 *   --submodule-url <url> Submodule URL (default: https://github.com/rcrdk/agent-kit.git)
 *                         HTTPS by default so fresh clones and CI work without SSH keys;
 *                         set a push URL locally with `git config submodule.<path>.url`
 *   --force-scripts       Overwrite scripts/setup-*.mjs from templates
 *   --dry-run             Print planned changes without writing
 *   --skip-run            Do not run submodule init / setup:agent-links at the end
 */

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const TEMPLATES_DIR = join(KIT_ROOT, 'templates')
const DEFAULT_SUBMODULE_URL = 'https://github.com/rcrdk/agent-kit.git'
const AGENT_KIT_PATH = '.agents/agent-kit'
const PACKAGE_MANAGERS = {
	pnpm: { lockfiles: ['pnpm-lock.yaml'], run: 'pnpm', addExact: 'pnpm add -E' },
	yarn: { lockfiles: ['yarn.lock'], run: 'yarn', addExact: 'yarn add --exact' },
	bun: { lockfiles: ['bun.lock', 'bun.lockb'], run: 'bun run', addExact: 'bun add --exact' },
	npm: { lockfiles: ['package-lock.json'], run: 'npm run', addExact: 'npm install --save-exact' },
}

const GITIGNORE_ENTRIES_BASE = [
	'# Agent symlinks and generated links (local only)',
	'.cursor/rules',
	'.cursor/skills',
	'.cursor/commands',
	'.cursor/agents',
	'.claude/rules',
	'.claude/commands',
	'.claude/skills',
	'.claude/agents',
	'CLAUDE.md',
	'.cursorrules',
	'agents/rules/*.mdc',
	'agents/commands/rcrdk-*.md',
	'agents/personas/*.md',
	'agents/commit-messages.cursorrules',
	'.claude/settings.local.json',
	'.cursor/mcp.json',
]

const GITIGNORE_ENTRIES_SKILLS_LAYOUT = ['.agents/skills/']

const GITIGNORE_ENTRIES_SKILLS_AGENTS = ['agents/skills/*', '!agents/skills/README.md']

const GITIGNORE_ENTRIES_CODEBASE_MEMORY = [
	'# Codebase Memory MCP (local index — see /rcrdk-index-codebase)',
	'.codebase-memory/',
]

const buildGitignoreEntries = (skills) => [
	...GITIGNORE_ENTRIES_BASE,
	...(skills ? GITIGNORE_ENTRIES_SKILLS_LAYOUT : GITIGNORE_ENTRIES_SKILLS_AGENTS),
	...GITIGNORE_ENTRIES_CODEBASE_MEMORY,
]

const buildPackageScripts = (run) => ({
	'setup:submodules': 'node scripts/setup-submodules.mjs',
	'setup:agent-links': 'node scripts/setup-agent-links.mjs',
	'setup:agents': `${run} setup:submodules && ${run} setup:agent-links`,
})

const COMMANDS_README = `# Commands (generated)

Slash command files here are **symlinks** from [agent-kit](https://github.com/rcrdk/agent-kit) (\`.agents/agent-kit/commands/\`).

Edit commands in agent-kit, not here. Run \`pnpm setup:agents\` after clone or submodule update.

See [agents/README.md](../README.md).
`

const parseArgs = (argv) => {
	const options = {
		skills: false,
		addSubmodule: false,
		update: false,
		submoduleUrl: DEFAULT_SUBMODULE_URL,
		forceScripts: false,
		dryRun: false,
		skipRun: false,
	}

	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index]

		if (arg === '--skills') {
			options.skills = true
			continue
		}

		if (arg === '--add-submodule') {
			options.addSubmodule = true
			continue
		}

		if (arg === '--update') {
			options.update = true
			continue
		}

		if (arg === '--submodule-url') {
			options.submoduleUrl = argv[index + 1] ?? DEFAULT_SUBMODULE_URL
			index += 1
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

	if (fromGit.status === 0 && fromGit.stdout.trim()) {
		return fromGit.stdout.trim()
	}

	return process.cwd()
}

const readTemplate = (fileName) => readFileSync(join(TEMPLATES_DIR, fileName), 'utf8')

const renderSetupAgentLinks = (skills) =>
	readTemplate(skills ? 'setup-agent-links.with-skills.mjs' : 'setup-agent-links.mjs')

const detectPackageManager = (consumerRoot) => {
	const packageJsonPath = join(consumerRoot, 'package.json')
	const packageJson = existsSync(packageJsonPath) ? JSON.parse(readFileSync(packageJsonPath, 'utf8')) : {}
	const declared = String(packageJson.packageManager ?? '').split('@').at(0)

	if (PACKAGE_MANAGERS[declared]) return declared

	const fromLockfile = Object.keys(PACKAGE_MANAGERS).find((name) =>
		PACKAGE_MANAGERS[name].lockfiles.some((lockfile) => existsSync(join(consumerRoot, lockfile))),
	)

	return fromLockfile ?? 'npm'
}

const detectTestRunner = (consumerRoot) => {
	const packageJsonPath = join(consumerRoot, 'package.json')
	if (!existsSync(packageJsonPath)) return "the project's test runner"

	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
	const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies }

	if (dependencies.vitest) return 'Vitest'
	if (dependencies.jest) return 'Jest'

	return "the project's test runner"
}

const renderTokens = (content, consumerRoot) => {
	const packageManager = detectPackageManager(consumerRoot)

	const tokens = {
		pm: packageManager,
		run: PACKAGE_MANAGERS[packageManager].run,
		addExact: PACKAGE_MANAGERS[packageManager].addExact,
		testRunner: detectTestRunner(consumerRoot),
	}

	return content.replace(/\{\{(pm|run|addExact|testRunner)\}\}/g, (_match, token) => tokens[token])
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

		console.log(`  ↷ ${path} (exists — skip; use --force-scripts or edit manually)`)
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

const mergeGitignore = (consumerRoot, dryRun, entries = GITIGNORE_ENTRIES) => {
	const gitignorePath = join(consumerRoot, '.gitignore')
	const existing = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : ''
	const missing = entries.filter((entry) => !existing.includes(entry))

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

const mergePackageJsonScripts = (consumerRoot, dryRun, run) => {
	const packageJsonPath = join(consumerRoot, 'package.json')

	if (!existsSync(packageJsonPath)) {
		console.log('  ! package.json not found — add setup:* scripts manually')
		return
	}

	const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
	packageJson.scripts ??= {}

	let changed = false

	for (const [scriptName, scriptCommand] of Object.entries(buildPackageScripts(run))) {
		if (packageJson.scripts[scriptName] === scriptCommand) continue
		if (packageJson.scripts[scriptName] && packageJson.scripts[scriptName] !== scriptCommand) {
			console.log(`  ! package.json scripts.${scriptName} exists with different value — skipped`)
			continue
		}

		packageJson.scripts[scriptName] = scriptCommand
		changed = true
	}

	if (!changed) {
		console.log('  ✓ package.json scripts (setup:* present)')
		return
	}

	if (dryRun) {
		console.log('  [dry-run] update package.json setup:* scripts')
		return
	}

	writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, '\t')}\n`, 'utf8')
	console.log('  + package.json (setup:* scripts added)')
}

const ensureSubmodule = (consumerRoot, submoduleUrl, addSubmodule, dryRun) => {
	const submodulePath = join(consumerRoot, AGENT_KIT_PATH)

	if (existsSync(submodulePath)) {
		console.log(`  ✓ ${AGENT_KIT_PATH} (present)`)
		return
	}

	if (!addSubmodule) {
		throw new Error(
			`${AGENT_KIT_PATH} not found. Run with --add-submodule or:\n  git submodule add ${submoduleUrl} ${AGENT_KIT_PATH}`,
		)
	}

	if (dryRun) {
		console.log(`  [dry-run] git submodule add ${submoduleUrl} ${AGENT_KIT_PATH}`)
		return
	}

	ensureDirectory(join(consumerRoot, '.agents'), dryRun)

	const result = spawnSync('git', ['submodule', 'add', submoduleUrl, AGENT_KIT_PATH], {
		cwd: consumerRoot,
		stdio: 'inherit',
	})

	if (result.status !== 0) {
		throw new Error('git submodule add failed')
	}

	console.log(`  + ${AGENT_KIT_PATH} submodule added`)
}

const updateAgentKitSubmodule = (consumerRoot, dryRun) => {
	const submodulePath = join(consumerRoot, AGENT_KIT_PATH)

	if (!existsSync(submodulePath)) {
		console.log(`  ! ${AGENT_KIT_PATH} not found — skip update (use --add-submodule on fresh install)`)
		return
	}

	const initResult = spawnSync('git', ['submodule', 'update', '--init', AGENT_KIT_PATH], {
		cwd: consumerRoot,
		stdio: 'inherit',
	})

	if (initResult.status !== 0) {
		throw new Error('git submodule update --init failed for agent-kit')
	}

	if (dryRun) {
		console.log(`  [dry-run] fetch origin/main in ${AGENT_KIT_PATH} and checkout`)
		return
	}

	const fetchResult = spawnSync('git', ['fetch', 'origin', 'main'], {
		cwd: submodulePath,
		stdio: 'inherit',
	})

	if (fetchResult.status !== 0) {
		throw new Error('git fetch origin main failed in agent-kit submodule')
	}

	const checkoutResult = spawnSync('git', ['checkout', 'FETCH_HEAD'], {
		cwd: submodulePath,
		stdio: 'inherit',
	})

	if (checkoutResult.status !== 0) {
		throw new Error('git checkout FETCH_HEAD failed in agent-kit submodule')
	}

	const shaResult = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
		cwd: submodulePath,
		encoding: 'utf8',
	})

	const sha = shaResult.stdout?.trim() ?? 'unknown'
	console.log(`  ↻ ${AGENT_KIT_PATH} updated to origin/main (${sha})`)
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

	console.log(`\nagent-kit consumer setup`)
	const packageManager = detectPackageManager(consumerRoot)

	console.log(`  root:    ${consumerRoot}`)
	console.log(`  manager: ${packageManager}`)
	console.log(`  skills:  ${options.skills ? 'yes (.agents/skills)' : 'no (agents/skills)'}`)
	if (options.update) console.log('  update:  yes (fetch agent-kit + re-init submodules)')
	if (options.dryRun) console.log('  mode:    dry-run\n')
	else console.log('')

	ensureSubmodule(consumerRoot, options.submoduleUrl, options.addSubmodule, options.dryRun)

	if (options.update) {
		updateAgentKitSubmodule(consumerRoot, options.dryRun)
	}

	const gitignoreEntries = buildGitignoreEntries(options.skills)
	mergeGitignore(consumerRoot, options.dryRun, gitignoreEntries)

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/rules/README.md'),
		content: readTemplate('agents-rules-README.md'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/commands/README.md'),
		content: COMMANDS_README,
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/skills/README.md'),
		content: readTemplate('agents-skills-README.md'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/personas/README.md'),
		content: readTemplate('agents-personas-README.md'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'scripts/setup-submodules.mjs'),
		content: readTemplate('setup-submodules.mjs'),
		dryRun: options.dryRun,
		force: options.forceScripts,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'scripts/setup-agent-links.mjs'),
		content: renderSetupAgentLinks(options.skills),
		dryRun: options.dryRun,
		force: true,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/README.md'),
		content: readTemplate('agents-README.md'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'agents/commands.md'),
		content: renderTokens(readTemplate('agents-commands.md'), consumerRoot),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, 'AGENTS.md'),
		content: readTemplate('AGENTS.md').replaceAll('__PROJECT_TITLE__', basename(consumerRoot)),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, '.mcp.json'),
		content: readTemplate('mcp.json'),
		dryRun: options.dryRun,
	})

	writeFileIfNeeded({
		path: join(consumerRoot, '.claude/settings.json'),
		content: readTemplate('claude-settings.json'),
		dryRun: options.dryRun,
	})

	mergePackageJsonScripts(consumerRoot, options.dryRun, PACKAGE_MANAGERS[packageManager].run)

	if (options.skipRun) {
		console.log('\nSkipped submodule init and setup:agent-links (--skip-run)\n')
		return
	}

	console.log('\nRunning setup:submodules …')
	const submodulesStatus = runCommand('node', ['scripts/setup-submodules.mjs'], consumerRoot, options.dryRun)
	if (submodulesStatus !== 0) process.exit(submodulesStatus)

	console.log('\nRunning setup:agent-links …')
	const linksStatus = runCommand('node', ['scripts/setup-agent-links.mjs'], consumerRoot, options.dryRun)
	if (linksStatus !== 0) process.exit(linksStatus)

	console.log('\n✓ agent-kit consumer setup complete')
	console.log('  Next: reload Cursor, run /rcrdk-index-codebase if using Codebase Memory MCP')
	console.log('  Edit rules in agent-kit rules/ — every rule applies to every project\n')
}

try {
	main()
} catch (error) {
	const message = error instanceof Error ? error.message : 'setup-consumer failed'
	console.error(`\n✗ ${message}\n`)
	process.exit(1)
}
