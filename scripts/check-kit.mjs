#!/usr/bin/env node
/**
 * Validate the kit's conventions. Reports problems and exits 1 when there are any.
 *
 *   node scripts/check-kit.mjs
 */

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CORE_RULE = '.claude/rules/rcrdk/core.md'
const MAX_CORE_BYTES = 8192
const MAX_DESCRIPTION_LENGTH = 300
const AGENT_TOOLS = new Set(['Read', 'Grep', 'Glob'])
const SETTINGS = '.claude/settings.json'
const README = 'README.md'
const SKILLS_DOC = 'docs/skills.md'
const RULES_DOC = 'docs/rules.md'
const SKIPPED_PATHS = new Set([
	'.git',
	'node_modules',
	'.codebase-memory',
	'.superpowers',
	'.claude/worktrees',
])

const TOOL_PATTERNS = [
	{ pattern: /\bpnpm\b/, label: 'pnpm' },
	{ pattern: /\byarn\b/, label: 'yarn' },
	{ pattern: /\bnpm (install|run|uninstall)\b/, label: 'npm command' },
	{ pattern: /\bbun (add|run)\b/, label: 'bun command' },
	{ pattern: /\bvi\.(fn|mock|spyOn|useFakeTimers|setSystemTime)\b/, label: 'Vitest API' },
]

/** Files that name tools because they explain how to detect them. */
const TOOL_ALLOWLIST = new Set([
	'.claude/rules/rcrdk/core.md',
	'.claude/rules/rcrdk/package-installation.md',
	'.claude/rules/rcrdk/test-mocks.md',
	'.claude/rules/rcrdk/test-runner.md',
	'.claude/rules/rcrdk/writing-rules.md',
	'.claude/skills/rcrdk-setup-dev-tools/SKILL.md',
	'.claude/skills/rcrdk-setup-project/SKILL.md',
])

const walk = (root, prefix = '') =>
	readdirSync(join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
		const path = prefix ? `${prefix}/${entry.name}` : entry.name

		if (SKIPPED_PATHS.has(path)) return []
		if (entry.isDirectory()) return walk(root, path)

		return [{ path, isSymlink: entry.isSymbolicLink() }]
	})

const parseFrontMatter = (content) => {
	const block = content.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
	const field = (name) => block.match(new RegExp(`^${name}:[^\\S\\n]*(.*)$`, 'm'))?.[1]?.trim() ?? ''

	return {
		name: field('name'),
		rawDescription: field('description'),
		description: field('description').replace(/^(['"])([\s\S]*)\1$/, '$2'),
		isDisabled: field('disable-model-invocation') === 'true',
		hasPaths: /^paths:\n\s+-\s*\S/m.test(block),
	}
}

const stripCode = (content) => content.replace(/```[\s\S]*?```/g, '')

const isTemplate = (path) => path.includes('/templates/')

const checkDescription = ({ description, rawDescription }) => {
	const isQuoted = /^['"]/.test(rawDescription)

	return [
		!description && 'has no description',
		description.length > MAX_DESCRIPTION_LENGTH && `description is over ${MAX_DESCRIPTION_LENGTH} characters`,
		description.startsWith('Activated with') && 'description starts with "Activated with"',
		!description.includes('Use when') && 'description does not say "Use when"',
		!isQuoted && /: | #/.test(rawDescription) && 'description must be in quotes because it contains ": " or " #"',
	].filter(Boolean)
}

/** An allowed tool skips the permission prompt while the skill runs, so Bash must name its commands. */
const allowsAnyCommand = (content) => {
	const block = content.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
	const allowedTools = block.match(/^allowed-tools:.*(?:\n\s+-.*)*/m)?.[0] ?? ''
	return /\bBash(?!\()|\bBash\(:?\*\)/.test(allowedTools)
}

const checkSkill = (path, content) => {
	const directory = basename(dirname(path))
	const frontMatter = parseFrontMatter(content)

	return [
		!directory.startsWith('rcrdk-') && 'skill directory must start with rcrdk-',
		frontMatter.name !== directory && `name "${frontMatter.name}" must match directory "${directory}"`,
		...checkDescription(frontMatter),
		allowsAnyCommand(content) && 'allowed-tools has Bash without a command, such as Bash(git status:*)',
	].filter(Boolean)
}

const checkRule = (path, content) => {
	if (path !== CORE_RULE) return parseFrontMatter(content).hasPaths ? [] : ['rule has no paths']

	const size = Buffer.byteLength(content)
	return size > MAX_CORE_BYTES ? [`is ${size} bytes; the limit is ${MAX_CORE_BYTES}`] : []
}

const checkLinks = (root, path, text) =>
	[...text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)]
		.map((match) => match[1])
		.filter((target) => !/^[a-z]+:/i.test(target) && !existsSync(join(root, dirname(path), target)))
		.map((target) => `dead link → ${target}`)

const checkSkillReferences = ({ path, text, skills }) => {
	const own = basename(dirname(path))
	const problems = []

	for (const line of text.split('\n')) {
		for (const match of line.matchAll(/(?<![\w./*])\/(rcrdk-[a-z-]*[a-z])(?![\w/.-]*\/|\.md)/g)) {
			const name = match[1]
			const skill = skills.get(name)
			const before = line.slice(0, match.index)
			const isRun = /\b(run|invoke|follow)\b/i.test(before) && !/\b(suggest|the user|do not|never)\b/i.test(before)

			if (!skill) problems.push(`unknown skill /${name}`)
			else if (path.startsWith('.claude/') && skill.isDisabled && isRun && name !== own) {
				problems.push(`runs /${name}, which only the user can start`)
			}
		}
	}

	return problems
}

const checkKitText = (path, content) => {
	const plugin = content.match(/\b(superpowers|caveman):/)?.[0]
	const isToolChecked = !TOOL_ALLOWLIST.has(path)
	const tools = isToolChecked ? TOOL_PATTERNS.filter(({ pattern }) => pattern.test(stripCode(content))) : []

	return [
		plugin && `references ${plugin} — kit files must not depend on plugins`,
		...tools.map(({ label }) => `hardcodes ${label} — detect it from the project instead`),
	].filter(Boolean)
}

/** Agents review with fresh eyes, so they must not be able to change anything. */
const checkAgent = (content, skills) => {
	const block = content.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
	const tools = block.match(/^tools:[^\S\n]*(.+)$/m)?.[1].split(',').map((tool) => tool.trim()) ?? []
	const preloaded = [...(block.match(/^skills:\n((?:\s+-.*\n?)+)/m)?.[1] ?? '').matchAll(/-\s*(\S+)/g)]

	return [
		tools.length === 0 && 'has no tools list, so it would get every tool',
		...tools.filter((tool) => !AGENT_TOOLS.has(tool)).map((tool) => `tool ${tool} is not read-only`),
		...preloaded.filter(([, name]) => !skills.has(name)).map(([, name]) => `unknown skill ${name}`),
	].filter(Boolean)
}

const checkJson = (content) => {
	try {
		JSON.parse(content)
		return []
	} catch (error) {
		return [`is not valid JSON (${error.message})`]
	}
}

const checkHooks = (root, content) =>
	[...content.matchAll(/\$\{CLAUDE_PROJECT_DIR\}\/([^"\s]+)/g)]
		.map((match) => match[1])
		.filter((target) => !existsSync(join(root, target)))
		.map((target) => `hook file does not exist → ${target}`)

/** Paths in the "Template path(s)" column, the second one, of a templates README. */
const checkTemplateTable = (root, path, content) =>
	content
		.split('\n')
		.filter((line) => /^\| `/.test(line))
		.flatMap((line) => [...(line.split('|')[2] ?? '').matchAll(/`([^`]+)`/g)].map((match) => match[1]))
		.filter((target) => !existsSync(join(root, dirname(path), target)))
		.map((target) => `template does not exist → ${target}`)

/** The README states the totals. The lists are in the docs. */
const checkReadme = ({ content, skills, rules }) => {
	const totals = [
		['skills', skills.size],
		['rules', rules.length],
	]

	return totals.flatMap(([label, total]) => {
		const stated = content.match(new RegExp(`\\[(\\d+) ${label}\\]`))?.[1]
		return stated && Number(stated) !== total ? [`says ${stated} ${label}, but there are ${total}`] : []
	})
}

const checkSkillsDoc = (content, skills) => {
	const listedSkills = new Map(
		[...content.matchAll(/^\| `\/(rcrdk-[a-z-]+)`( 👤)? \|/gm)].map((match) => [match[1], Boolean(match[2])]),
	)

	return [...skills].flatMap(([name, { isDisabled }]) => {
		if (!listedSkills.has(name)) return [`skill ${name} is not in the tables`]
		return listedSkills.get(name) === isDisabled ? [] : [`👤 mark of ${name} does not match its front matter`]
	})
}

const checkRulesDoc = (content, rules) => {
	const listedRules = new Set(
		[...content.matchAll(/^\| \[`[^`]+`\]\(\.\.\/\.claude\/rules\/rcrdk\/([a-z-]+)\.md\)/gm)].map((match) => match[1]),
	)

	return [
		...rules.filter((name) => !listedRules.has(name)).map((name) => `rule ${name} is not in the tables`),
		...[...content.matchAll(/· (\d+) rules<\/summary>([\s\S]*?)<\/details>/g)].flatMap(([, stated, table]) => {
			const total = table.match(/^\| \[`/gm)?.length ?? 0
			return Number(stated) === total ? [] : [`a group says ${stated} rules, but lists ${total}`]
		}),
	]
}

export const checkKit = (root) => {
	const entries = walk(root)
	const files = entries.filter((entry) => !entry.isSymlink).map((entry) => entry.path)
	const read = (path) => readFileSync(join(root, path), 'utf8')
	const skillPaths = files.filter((path) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(path))
	const skills = new Map(skillPaths.map((path) => [basename(dirname(path)), parseFrontMatter(read(path))]))

	const structureProblems = entries.flatMap(({ path, isSymlink }) =>
		[isSymlink && `${path}: symlink`, path.endsWith('.mdc') && `${path}: .mdc files are not loaded by Claude`].filter(
			Boolean,
		),
	)

	const contentProblems = files
		.filter((path) => path.endsWith('.md') && !isTemplate(path))
		.flatMap((path) => {
			const content = read(path)
			const text = stripCode(content)
			const isLicenses = path.endsWith('/rcrdk-licenses.md')

			return [
				...(skillPaths.includes(path) ? checkSkill(path, content) : []),
				...(path.startsWith('.claude/rules/rcrdk/') ? checkRule(path, content) : []),
				...(path.startsWith('.claude/') && !isLicenses ? checkKitText(path, content) : []),
				...checkLinks(root, path, text),
				...checkSkillReferences({ path, text, skills }),
			].map((problem) => `${path}: ${problem}`)
		})

	const rules = files
		.filter((path) => /^\.claude\/rules\/rcrdk\/[^/]+\.md$/.test(path))
		.map((path) => basename(path, '.md'))

	const configProblems = files.flatMap((path) => {
		const isJson = path.startsWith('.claude/') && path.endsWith('.json')
		const isAgent = /^\.claude\/agents\/[^/]+\.md$/.test(path)
		const isTemplateTable = path.endsWith('/templates/README.md')

		return [
			...(isJson ? checkJson(read(path)) : []),
			...(path === SETTINGS ? checkHooks(root, read(path)) : []),
			...(isAgent ? checkAgent(read(path), skills) : []),
			...(isTemplateTable ? checkTemplateTable(root, path, read(path)) : []),
			...(path === README ? checkReadme({ content: read(path), skills, rules }) : []),
			...(path === SKILLS_DOC ? checkSkillsDoc(read(path), skills) : []),
			...(path === RULES_DOC ? checkRulesDoc(read(path), rules) : []),
		].map((problem) => `${path}: ${problem}`)
	})

	const missingProblems = [SETTINGS, README, SKILLS_DOC, RULES_DOC]
		.filter((path) => !files.includes(path))
		.map((path) => `${path}: is missing`)

	return [...structureProblems, ...contentProblems, ...configProblems, ...missingProblems]
}

const main = () => {
	const root = join(dirname(fileURLToPath(import.meta.url)), '..')
	const problems = checkKit(root)

	if (problems.length === 0) {
		console.log('✓ kit is consistent')
		return
	}

	console.error(`✗ ${problems.length} problem(s)\n${problems.map((problem) => `  - ${problem}`).join('\n')}`)
	process.exitCode = 1
}

const isEntryPoint = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)

if (isEntryPoint) main()
