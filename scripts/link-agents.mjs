/**
 * Link agent-kit into a consumer repository and regenerate the files it owns.
 *
 * Consumers call this through a stub at scripts/setup-agent-links.mjs:
 *
 *   process.env.AGENT_KIT_SKILLS_LAYOUT = '1' // only for .agents/skills layout
 *   import '../.agents/agent-kit/scripts/link-agents.mjs'
 *
 * Owns: agents/rules, agents/commands, agents/personas, skill links,
 * .cursor + .claude symlinks, agents/commit-messages.cursorrules,
 * and the injected blocks in AGENTS.md.
 */

import { spawnSync } from 'node:child_process'
import {
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'

const useColor = process.stdout.isTTY && !process.env.NO_COLOR

const styles = {
	reset: useColor ? '\x1b[0m' : '',
	bold: useColor ? '\x1b[1m' : '',
	dim: useColor ? '\x1b[2m' : '',
	green: useColor ? '\x1b[32m' : '',
	blue: useColor ? '\x1b[34m' : '',
	yellow: useColor ? '\x1b[33m' : '',
	cyan: useColor ? '\x1b[36m' : '',
	red: useColor ? '\x1b[31m' : '',
}

const fmt = (style, text) => (useColor ? `${style}${text}${styles.reset}` : text)

const log = {
	skip: (message) => console.log(fmt(styles.dim, message)),
	title: () => console.log(`\n${fmt(styles.bold, 'Agent symlinks:')}`),
	subtitle: (message) => console.log(fmt(styles.dim, `\n  ${message}`)),
	linkOk: (link, target) =>
		console.log(
			`  ${fmt(styles.green, '✓')} ${fmt(styles.cyan, link)} ${fmt(styles.dim, '→')} ${fmt(styles.dim, target)}`,
		),
	linkCreated: (link, target) =>
		console.log(
			`  ${fmt(styles.blue, '+')} ${fmt(styles.cyan, link)} ${fmt(styles.dim, '→')} ${fmt(styles.dim, target)}`,
		),
	linkUpdated: (link, target) =>
		console.log(
			`  ${fmt(styles.yellow, '↻')} ${fmt(styles.cyan, link)} ${fmt(styles.dim, '→')} ${fmt(styles.dim, target)}`,
		),
	linkRemoved: (link) =>
		console.log(`  ${fmt(styles.yellow, '-')} ${fmt(styles.cyan, link)} ${fmt(styles.dim, '(removed stale link)')}`),
	fileOk: (file, source) =>
		console.log(
			`  ${fmt(styles.green, '✓')} ${fmt(styles.cyan, file)} ${fmt(styles.dim, '⇐')} ${fmt(styles.dim, source)}`,
		),
	fileUpdated: (file, source) =>
		console.log(
			`  ${fmt(styles.yellow, '↻')} ${fmt(styles.cyan, file)} ${fmt(styles.dim, '⇐')} ${fmt(styles.dim, source)}`,
		),
	staleRemoved: (count, label, path) =>
		console.log(
			`  ${fmt(styles.yellow, '!')} removed ${count} stale git index ${label} under ${fmt(styles.cyan, path)}`,
		),
	warn: (message) => console.log(`  ${fmt(styles.yellow, '!')} ${message}`),
	error: (message) => console.error(`\n${fmt(styles.red, '✗')} ${fmt(styles.bold, message)}\n`),
	done: ({ created, updated, ok }) => {
		const parts = [
			created > 0 && `${created} created`,
			updated > 0 && `${updated} updated`,
			ok > 0 && `${ok} up to date`,
		].filter(Boolean)

		const summary = parts.length > 0 ? fmt(styles.dim, ` (${parts.join(', ')})`) : ''

		console.log(`\n${fmt(styles.green, '✓')} ${fmt(styles.bold, 'Agent symlinks ready')}${summary}\n`)
	},
}

const isCi = ['1', 'true'].includes(String(process.env.CI ?? '').toLowerCase())

if (isCi) {
	log.skip('Skipping agent symlinks in CI.')
	process.exit(0)
}

/**
 * The consumer stub lives at <repo>/scripts/setup-agent-links.mjs, so its
 * parent directory is the repo root. Falls back to git, then cwd.
 */
const resolveRoot = () => {
	const entryScript = process.argv[1]

	if (entryScript) {
		const candidate = join(dirname(entryScript), '..')

		if (existsSync(join(candidate, 'package.json'))) return candidate
	}

	const fromGit = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' })

	if (fromGit.status === 0 && fromGit.stdout.trim()) return fromGit.stdout.trim()

	return process.cwd()
}

const ROOT = resolveRoot()
const USES_SKILLS_LAYOUT = ['1', 'true'].includes(String(process.env.AGENT_KIT_SKILLS_LAYOUT ?? '').toLowerCase())
const AGENT_KIT_PATH = '.agents/agent-kit'
const RULES_LINK_DIR = 'agents/rules'
const COMMANDS_LINK_DIR = 'agents/commands'
const PERSONAS_LINK_DIR = 'agents/personas'
const SKILLS_LINK_DIR = USES_SKILLS_LAYOUT ? '.agents/skills' : 'agents/skills'
const PROJECT_SKILLS_DIR = 'agents/skills'
const CURSORRULES_FILE = 'agents/commit-messages.cursorrules'
const AGENTS_MD_FILE = 'AGENTS.md'
const AGENTS_MD_BASE_FILE = 'agents-md/base.md'
const BASE_BEGIN_MARKER = '<!-- BEGIN:agent-kit-base -->'
const BASE_END_MARKER = '<!-- END:agent-kit-base -->'
const RULES_BEGIN_MARKER = '<!-- BEGIN:agent-kit-rules -->'
const RULES_END_MARKER = '<!-- END:agent-kit-rules -->'

const PACKAGE_MANAGERS = {
	pnpm: { lockfiles: ['pnpm-lock.yaml'], run: 'pnpm', addExact: 'pnpm add -E' },
	yarn: { lockfiles: ['yarn.lock'], run: 'yarn', addExact: 'yarn add --exact' },
	bun: { lockfiles: ['bun.lock', 'bun.lockb'], run: 'bun run', addExact: 'bun add --exact' },
	npm: { lockfiles: ['package-lock.json'], run: 'npm run', addExact: 'npm install --save-exact' },
}

const SKILLS_LINK_TARGET = USES_SKILLS_LAYOUT ? '../.agents/skills' : '../agents/skills'

const LINKS = [
	{ link: '.cursor/rules', target: '../agents/rules' },
	{ link: '.cursor/skills', target: SKILLS_LINK_TARGET },
	{ link: '.cursor/commands', target: '../agents/commands' },
	{ link: '.cursor/agents', target: '../agents/personas' },
	{ link: '.claude/rules', target: '../agents/rules' },
	{ link: '.claude/skills', target: SKILLS_LINK_TARGET },
	{ link: '.claude/commands', target: '../agents/commands' },
	{ link: '.claude/agents', target: '../agents/personas' },
	{ link: 'CLAUDE.md', target: 'AGENTS.md' },
	{ link: '.cursorrules', target: CURSORRULES_FILE },
	{ link: '.cursor/mcp.json', target: '../.mcp.json' },
]

const counts = { created: 0, updated: 0, ok: 0 }

const pathExists = (path) => {
	try {
		lstatSync(path)
		return true
	} catch {
		return false
	}
}

const setupLink = (relativeLink, relativeTarget) => {
	const linkPath = join(ROOT, relativeLink)
	const parentDir = dirname(linkPath)

	if (!existsSync(parentDir)) mkdirSync(parentDir, { recursive: true })

	if (pathExists(linkPath)) {
		const stats = lstatSync(linkPath)

		if (!stats.isSymbolicLink()) {
			throw new Error(`${relativeLink} exists and is not a symlink. Remove it manually and run again.`)
		}

		const currentTarget = readlinkSync(linkPath)
		if (currentTarget === relativeTarget) {
			counts.ok += 1
			log.linkOk(relativeLink, relativeTarget)
			return
		}

		rmSync(linkPath, { force: true })
		symlinkSync(relativeTarget, linkPath)
		counts.updated += 1
		log.linkUpdated(relativeLink, relativeTarget)
		return
	}

	symlinkSync(relativeTarget, linkPath)
	counts.created += 1
	log.linkCreated(relativeLink, relativeTarget)
}

const setupManagedLink = setupLink

const writeManagedFile = (relativePath, content, source) => {
	const filePath = join(ROOT, relativePath)
	const parentDir = dirname(filePath)

	if (!existsSync(parentDir)) mkdirSync(parentDir, { recursive: true })

	if (existsSync(filePath) && readFileSync(filePath, 'utf8') === content) {
		counts.ok += 1
		log.fileOk(relativePath, source)
		return
	}

	writeFileSync(filePath, content)
	counts.updated += 1
	log.fileUpdated(relativePath, source)
}

const hasSkillFile = (directoryPath) => existsSync(join(directoryPath, 'SKILL.md'))

const listSkillDirectories = (skillsDirectoryPath) => {
	if (!existsSync(skillsDirectoryPath)) return []

	return readdirSync(skillsDirectoryPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && hasSkillFile(join(skillsDirectoryPath, entry.name)))
		.map((entry) => entry.name)
}

const parseGitSubmodulePaths = () => {
	const gitmodulesPath = join(ROOT, '.gitmodules')
	if (!existsSync(gitmodulesPath)) return []

	const content = readFileSync(gitmodulesPath, 'utf8')

	return [...content.matchAll(/^\s*path\s*=\s*(.+)$/gm)].map((match) => match[1].trim())
}

const listAgentSourcePaths = () => {
	const fromGitmodules = parseGitSubmodulePaths()
	const fromGitmodulesSet = new Set(fromGitmodules)
	const agentsDirectoryPath = join(ROOT, '.agents')

	if (!existsSync(agentsDirectoryPath)) return fromGitmodules

	const localAgentPaths = readdirSync(agentsDirectoryPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && entry.name !== 'skills' && entry.name !== 'agent-kit')
		.map((entry) => `.agents/${entry.name}`)
		.filter((agentPath) => !fromGitmodulesSet.has(agentPath))

	return [...fromGitmodules, ...localAgentPaths].filter((agentPath) => agentPath !== AGENT_KIT_PATH)
}

const relativeFromSkillsLinkDir = (...segments) => ['..', ...segments.filter(Boolean)].join('/')

const resolveSubmoduleSkillSource = (submodulePath) => {
	const pathWithinAgents = submodulePath.replace(/^\.agents\//, '')
	const skillsDirectoryPath = join(ROOT, submodulePath, 'skills')

	if (existsSync(skillsDirectoryPath) && !lstatSync(skillsDirectoryPath).isSymbolicLink()) {
		return {
			linkPrefix: pathWithinAgents.split('/').at(-1),
			skillNames: listSkillDirectories(skillsDirectoryPath),
			targetFor: (skillName) => relativeFromSkillsLinkDir(pathWithinAgents, 'skills', skillName),
		}
	}

	const submoduleRootPath = join(ROOT, submodulePath)
	if (hasSkillFile(submoduleRootPath)) {
		const linkName = pathWithinAgents.split('/').at(-1)

		return {
			linkPrefix: linkName,
			skillNames: [linkName],
			targetFor: () => relativeFromSkillsLinkDir(pathWithinAgents),
		}
	}

	return null
}

const listAgentKitFiles = (directoryPath, extension) => {
	if (!existsSync(directoryPath)) return []

	return readdirSync(directoryPath, { withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith(extension))
		.map((entry) => entry.name)
}

const setupAgentKitLinks = ({ linkDir, kitFolder, fileExtension, itemLabel }) => {
	const linkDirectoryPath = join(ROOT, linkDir)
	const agentKitRootPath = join(ROOT, AGENT_KIT_PATH)
	const kitPath = join(agentKitRootPath, kitFolder)

	if (!existsSync(agentKitRootPath)) {
		log.warn(`agent-kit not found at ${AGENT_KIT_PATH} — run setup:submodules`)
		return
	}

	if (!existsSync(linkDirectoryPath)) mkdirSync(linkDirectoryPath, { recursive: true })

	const expectedLinks = new Map()

	const linkFile = (fileName) => {
		const relativeLink = `${linkDir}/${fileName}`
		const relativeTarget = `../../${AGENT_KIT_PATH}/${kitFolder}/${fileName}`

		expectedLinks.set(relativeLink, relativeTarget)
		setupManagedLink(relativeLink, relativeTarget)
	}

	const kitFiles = listAgentKitFiles(kitPath, fileExtension)

	if (kitFiles.length > 0) {
		log.subtitle(`agent-kit ${itemLabel} (${kitFiles.length})`)

		for (const fileName of kitFiles) linkFile(fileName)
	}

	for (const entry of readdirSync(linkDirectoryPath, { withFileTypes: true })) {
		if (entry.name === 'README.md') continue
		if (!entry.isSymbolicLink()) continue

		const relativeLink = `${linkDir}/${entry.name}`
		if (expectedLinks.has(relativeLink)) continue

		rmSync(join(linkDirectoryPath, entry.name))
		log.linkRemoved(relativeLink)
	}
}

const setupSkillLinks = () => {
	const skillsLinkDirectoryPath = join(ROOT, SKILLS_LINK_DIR)
	const agentKitSkillsPath = join(ROOT, AGENT_KIT_PATH, 'skills')

	if (!existsSync(join(ROOT, AGENT_KIT_PATH))) {
		log.warn(`agent-kit not found at ${AGENT_KIT_PATH} — run setup:submodules`)
		return
	}

	if (!existsSync(skillsLinkDirectoryPath)) mkdirSync(skillsLinkDirectoryPath, { recursive: true })

	const expectedLinks = new Map()
	const claimedNames = new Set()

	const reserveSkillName = (preferredName, fallbackPrefix) => {
		if (!claimedNames.has(preferredName)) {
			claimedNames.add(preferredName)
			return preferredName
		}

		const prefixedName = `${fallbackPrefix}-${preferredName}`
		claimedNames.add(prefixedName)
		return prefixedName
	}

	const linkSkill = (linkName, relativeTarget) => {
		const relativeLink = `${SKILLS_LINK_DIR}/${linkName}`

		expectedLinks.set(relativeLink, relativeTarget)
		setupManagedLink(relativeLink, relativeTarget)
	}

	const agentKitSkillNames = listSkillDirectories(agentKitSkillsPath)

	if (agentKitSkillNames.length > 0) {
		log.subtitle(`agent-kit skills (${agentKitSkillNames.length})`)

		for (const skillName of agentKitSkillNames) {
			const linkName = reserveSkillName(skillName, 'agent-kit')
			const relativeTarget = USES_SKILLS_LAYOUT
				? relativeFromSkillsLinkDir('agent-kit', 'skills', skillName)
				: `../../${AGENT_KIT_PATH}/skills/${skillName}`

			linkSkill(linkName, relativeTarget)
		}
	}

	if (USES_SKILLS_LAYOUT) {
		for (const agentSourcePath of listAgentSourcePaths()) {
			const source = resolveSubmoduleSkillSource(agentSourcePath)
			if (!source) continue

			if (source.skillNames.length === 0) {
				log.warn(`No skills found in ${agentSourcePath} — run setup:submodules if this is a submodule`)
				continue
			}

			log.subtitle(`${agentSourcePath} (${source.skillNames.length} skills)`)

			for (const skillName of source.skillNames) {
				linkSkill(reserveSkillName(skillName, source.linkPrefix), source.targetFor(skillName))
			}
		}

		const projectSkillNames = listSkillDirectories(join(ROOT, PROJECT_SKILLS_DIR))

		if (projectSkillNames.length > 0) {
			log.subtitle(`project skills (${projectSkillNames.length})`)

			for (const skillName of projectSkillNames) {
				linkSkill(
					reserveSkillName(skillName, 'project'),
					relativeFromSkillsLinkDir('..', PROJECT_SKILLS_DIR, skillName),
				)
			}
		}
	}

	for (const entry of readdirSync(skillsLinkDirectoryPath, { withFileTypes: true })) {
		if (entry.name === 'README.md') continue
		if (!entry.isSymbolicLink()) continue

		const relativeLink = `${SKILLS_LINK_DIR}/${entry.name}`
		if (expectedLinks.has(relativeLink)) continue

		rmSync(join(skillsLinkDirectoryPath, entry.name))
		log.linkRemoved(relativeLink)
	}
}

const readPackageJson = () => {
	const packageJsonPath = join(ROOT, 'package.json')
	if (!existsSync(packageJsonPath)) return {}

	try {
		return JSON.parse(readFileSync(packageJsonPath, 'utf8'))
	} catch {
		return {}
	}
}

const detectPackageManager = (packageJson) => {
	const declared = String(packageJson.packageManager ?? '').split('@').at(0)
	if (PACKAGE_MANAGERS[declared]) return declared

	const fromLockfile = Object.keys(PACKAGE_MANAGERS).find((name) =>
		PACKAGE_MANAGERS[name].lockfiles.some((lockfile) => existsSync(join(ROOT, lockfile))),
	)

	return fromLockfile ?? 'npm'
}

const detectTestRunner = (packageJson) => {
	const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies }

	if (dependencies.vitest) return 'Vitest'
	if (dependencies.jest) return 'Jest'

	return null
}

const buildBaseTokens = () => {
	const packageJson = readPackageJson()
	const packageManager = detectPackageManager(packageJson)
	const { run, addExact } = PACKAGE_MANAGERS[packageManager]
	const testRunner = detectTestRunner(packageJson)

	return { pm: packageManager, run, addExact, testRunner: testRunner ?? '', tests: Boolean(testRunner) }
}

// <!-- if:tests --> … <!-- /if:tests --> keeps the body only when the flag is on; if:!tests inverts it.
const CONDITIONAL_BLOCK = /[ \t]*<!-- if:(!?)([a-z-]+) -->\n([\s\S]*?)[ \t]*<!-- \/if:\1\2 -->\n/g

const renderConditionalBlocks = (content, tokens) =>
	content.replace(CONDITIONAL_BLOCK, (_match, negation, name, body) => {
		const isEnabled = Boolean(tokens[name])
		const keepBody = negation === '!' ? !isEnabled : isEnabled

		return keepBody ? body : ''
	})

const renderBaseTokens = (content, tokens) =>
	renderConditionalBlocks(content, tokens).replace(
		/\{\{(pm|run|addExact|testRunner)\}\}/g,
		(_match, token) => tokens[token],
	)

const stripFrontMatter = (content) => content.replace(/^---[\s\S]*?---\n?/, '')

const parseFrontMatter = (content) => {
	const match = content.match(/^---\n([\s\S]*?)\n---/)
	if (!match) return { description: '', alwaysApply: false, globs: [] }

	const block = match[1]
	const description = block.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? ''
	const alwaysApply = /^alwaysApply:\s*true\s*$/m.test(block)
	const inlineGlobs = block.match(/^globs:[^\S\n]*(\S[^\n]*)$/m)?.[1]?.trim()
	const listGlobs = [...block.matchAll(/^\s+-\s*(.+)$/gm)].map((entry) => entry[1].trim())

	const globs = inlineGlobs ? [inlineGlobs] : listGlobs

	return { description, alwaysApply, globs: globs.map((glob) => glob.replace(/^['"]|['"]$/g, '')) }
}

const readRuleMetadata = () => {
	const rulesPath = join(ROOT, AGENT_KIT_PATH, 'rules')

	return listAgentKitFiles(rulesPath, '.mdc')
		.sort()
		.map((fileName) => ({
			fileName,
			...parseFrontMatter(readFileSync(join(rulesPath, fileName), 'utf8')),
		}))
}

const replaceMarkedBlock = ({ content, beginMarker, endMarker, body, fileLabel }) => {
	const beginIndex = content.indexOf(beginMarker)
	const endIndex = content.indexOf(endMarker)

	if (beginIndex === -1 || endIndex === -1 || endIndex < beginIndex) {
		log.warn(`${fileLabel} has no ${beginMarker} block — skipped`)
		return null
	}

	return `${content.slice(0, beginIndex + beginMarker.length)}\n\n${body}\n\n${content.slice(endIndex)}`
}

const buildRulesBlock = (rules) => {
	const alwaysApply = rules.filter((rule) => rule.alwaysApply)
	const scoped = rules.filter((rule) => !rule.alwaysApply)

	const imports = alwaysApply.map((rule) => `@${RULES_LINK_DIR}/${rule.fileName}`).join('\n')

	const scopedLines = scoped
		.map((rule) => {
			const globs = rule.globs.length > 0 ? rule.globs.map((glob) => `\`${glob}\``).join(', ') : 'related files'
			const name = rule.fileName.replace(/\.mdc$/, '')

			return `- [${name}](${RULES_LINK_DIR}/${rule.fileName}) — ${globs}`
		})
		.join('\n')

	return `## Rules

Coding rules come from [agent-kit](https://github.com/rcrdk/agent-kit) and are symlinked into \`${RULES_LINK_DIR}/\`. Cursor loads them from \`.cursor/rules\`; the imports below load the always-on ones for Claude Code.

${imports}

Read these when touching matching files:

${scopedLines}`
}

const syncAgentsMd = () => {
	const basePath = join(ROOT, AGENT_KIT_PATH, AGENTS_MD_BASE_FILE)
	const agentsMdPath = join(ROOT, AGENTS_MD_FILE)
	const baseSource = `${AGENT_KIT_PATH}/${AGENTS_MD_BASE_FILE}`

	if (!existsSync(agentsMdPath)) {
		log.warn(`${AGENTS_MD_FILE} not found — skipped base and rules injection`)
		return
	}

	log.subtitle(`agent-kit ${AGENTS_MD_FILE} blocks`)

	const originalContent = readFileSync(agentsMdPath, 'utf8')
	let content = originalContent

	if (existsSync(basePath)) {
		const body = renderBaseTokens(readFileSync(basePath, 'utf8').trim(), buildBaseTokens())
		const next = replaceMarkedBlock({
			content,
			beginMarker: BASE_BEGIN_MARKER,
			endMarker: BASE_END_MARKER,
			body,
			fileLabel: AGENTS_MD_FILE,
		})

		if (next) content = next
	} else {
		log.warn(`${baseSource} not found — skipped base injection`)
	}

	const rules = readRuleMetadata()

	if (rules.length > 0) {
		const next = replaceMarkedBlock({
			content,
			beginMarker: RULES_BEGIN_MARKER,
			endMarker: RULES_END_MARKER,
			body: buildRulesBlock(rules),
			fileLabel: AGENTS_MD_FILE,
		})

		if (next) content = next
	}

	if (content === originalContent) {
		counts.ok += 1
		log.fileOk(AGENTS_MD_FILE, baseSource)
		return
	}

	writeFileSync(agentsMdPath, content)
	counts.updated += 1
	log.fileUpdated(AGENTS_MD_FILE, baseSource)
}

const syncCursorrules = () => {
	const rulePath = join(ROOT, AGENT_KIT_PATH, 'rules', 'commit-messages.mdc')

	if (!existsSync(rulePath)) {
		log.warn(`${AGENT_KIT_PATH}/rules/commit-messages.mdc not found — skipped ${CURSORRULES_FILE}`)
		return
	}

	const body = stripFrontMatter(readFileSync(rulePath, 'utf8')).trim()
	const content = `When Cursor auto-generates a Git commit message for this repository, follow these rules.\n\n${body}\n`

	log.subtitle('agent-kit commit messages')
	writeManagedFile(CURSORRULES_FILE, content, `${AGENT_KIT_PATH}/rules/commit-messages.mdc`)
}

const removeStaleGitIndexEntries = () => {
	const stalePaths = [
		'.cursor/rules',
		'.cursor/commands',
		'.cursor/skills',
		'.cursor/agents',
		'.claude/rules',
		'.claude/commands',
		'.claude/skills',
		'.claude/agents',
		'agents/rules',
		'agents/commands',
		'agents/skills',
		'agents/personas',
		'agents/commit-messages.cursorrules',
	]

	for (const stalePath of stalePaths) {
		const listResult = spawnSync('git', ['ls-files', stalePath], { cwd: ROOT, encoding: 'utf8' })

		if (listResult.status !== 0) continue

		const trackedFiles = listResult.stdout.trim().split('\n').filter(Boolean)
		if (trackedFiles.length === 0) continue

		// Only drop entries that are now generated symlinks — never real tracked files.
		const removableFiles = trackedFiles.filter((file) => {
			const filePath = join(ROOT, file)

			return !pathExists(filePath) || lstatSync(filePath).isSymbolicLink()
		})
		if (removableFiles.length === 0) continue

		for (const file of removableFiles) spawnSync('git', ['update-index', '--force-remove', file], { cwd: ROOT })

		const entryLabel = removableFiles.length === 1 ? 'entry' : 'entries'
		log.staleRemoved(removableFiles.length, entryLabel, stalePath)
	}
}

log.title()

try {
	syncCursorrules()

	for (const { link, target } of LINKS) setupLink(link, target)

	setupAgentKitLinks({
		linkDir: RULES_LINK_DIR,
		kitFolder: 'rules',
		fileExtension: '.mdc',
		itemLabel: 'rules',
	})
	setupAgentKitLinks({
		linkDir: COMMANDS_LINK_DIR,
		kitFolder: 'commands',
		fileExtension: '.md',
		itemLabel: 'commands',
	})
	setupAgentKitLinks({
		linkDir: PERSONAS_LINK_DIR,
		kitFolder: 'personas',
		fileExtension: '.md',
		itemLabel: 'personas',
	})
	setupSkillLinks()
	syncAgentsMd()

	removeStaleGitIndexEntries()

	log.done(counts)
} catch (error) {
	const message = error instanceof Error ? error.message : 'Failed to set up agent symlinks.'
	log.error(message)
	process.exit(1)
}
