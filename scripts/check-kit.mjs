#!/usr/bin/env node
/**
 * Validate the kit's conventions.
 *
 *   node scripts/check-kit.mjs           Report problems; exit 1 when there are any
 *   node scripts/check-kit.mjs --write   Refresh the hashes in .claude/agent-kit.json first
 */

import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { buildManifest, MANIFEST_FILE, WORKTREES_FOLDER } from './lib/manifest.mjs'

const CORE_RULE = '.claude/rules/rcrdk/core.md'
const MAX_CORE_BYTES = 8192
const MAX_DESCRIPTION_LENGTH = 300
const DEFAULT_VERSION = '1.0.0'
const SKIPPED_PATHS = new Set([
	'.git',
	'node_modules',
	'docs/superpowers',
	'.codebase-memory',
	'.superpowers',
	`.claude/${WORKTREES_FOLDER}`,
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

const checkSkill = (path, content) => {
	const directory = basename(dirname(path))
	const frontMatter = parseFrontMatter(content)

	return [
		!directory.startsWith('rcrdk-') && 'skill directory must start with rcrdk-',
		frontMatter.name !== directory && `name "${frontMatter.name}" must match directory "${directory}"`,
		...checkDescription(frontMatter),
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

const checkManifest = (root) => {
	const manifestPath = join(root, '.claude', MANIFEST_FILE)
	if (!existsSync(manifestPath)) return [`${MANIFEST_FILE}: missing — run check-kit.mjs --write`]

	const recorded = JSON.parse(readFileSync(manifestPath, 'utf8')).files
	const current = buildManifest(join(root, '.claude'), '').files
	const paths = [...new Set([...Object.keys(recorded), ...Object.keys(current)])]

	return paths
		.filter((path) => recorded[path] !== current[path])
		.map((path) => `${MANIFEST_FILE}: stale hash for ${path} — run check-kit.mjs --write`)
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

	return [...structureProblems, ...contentProblems, ...checkManifest(root)]
}

const writeManifest = (root) => {
	const path = join(root, '.claude', MANIFEST_FILE)
	const version = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).version : DEFAULT_VERSION

	writeFileSync(path, `${JSON.stringify(buildManifest(join(root, '.claude'), version), null, '\t')}\n`)
}

const main = () => {
	const root = join(dirname(fileURLToPath(import.meta.url)), '..')

	if (process.argv.includes('--write')) writeManifest(root)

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
