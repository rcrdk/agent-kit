/**
 * Validate agent-kit rules, commands, and the AGENTS.md base.
 *
 *   node scripts/check-rules.mjs
 *
 * Fails when a rule is malformed, links to a missing file, or hardcodes a
 * package manager, test runner, or single project layout outside the
 * both-layouts sections.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const RULES_DIR = join(KIT_ROOT, 'rules')
const COMMANDS_DIR = join(KIT_ROOT, 'commands')
const PERSONAS_DIR = join(KIT_ROOT, 'personas')

const TOOL_PATTERNS = [
	{ pattern: /\bpnpm\b/, label: 'pnpm' },
	{ pattern: /\byarn\b/, label: 'yarn' },
	{ pattern: /\bnpm (install|run|uninstall)\b/, label: 'npm command' },
	{ pattern: /\bbun (add|run)\b/, label: 'bun command' },
]

const RUNNER_PATTERNS = [{ pattern: /\bvi\.(fn|mock|spyOn|useFakeTimers|setSystemTime)\b/, label: 'Vitest API' }]

/** Files allowed to name tools directly — they exist to explain the choice. */
const TOOL_ALLOWLIST = new Set(['package-installation.mdc', 'test-runner.mdc', 'cursor-rules.mdc'])
const RUNNER_ALLOWLIST = new Set(['test-runner.mdc'])

/** Commands that must name package managers to explain detection. */
const COMMAND_TOOL_ALLOWLIST = new Set(['rcrdk-setup-dx.md', 'rcrdk-setup-agent-kit.md'])

const problems = []

const listFiles = (directoryPath, extension) =>
	existsSync(directoryPath)
		? readdirSync(directoryPath, { withFileTypes: true })
				.filter((entry) => entry.isFile() && entry.name.endsWith(extension))
				.map((entry) => entry.name)
				.sort()
		: []

const report = (file, message) => problems.push(`${file}: ${message}`)

const parseFrontMatter = (content) => {
	const match = content.match(/^---\n([\s\S]*?)\n---/)
	if (!match) return null

	const block = match[1]

	return {
		name: block.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? '',
		description: block.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? '',
		hasAlwaysApply: /^alwaysApply:\s*(true|false)\s*$/m.test(block),
		alwaysApply: /^alwaysApply:\s*true\s*$/m.test(block),
		globs: [...block.matchAll(/^\s+-\s*(.+)$/gm)].map((entry) => entry[1].trim()),
	}
}

const checkLinks = (fileName, content, directoryPath) => {
	for (const [, target] of content.matchAll(/\]\(([^)#]+\.mdc)(?:#[^)]*)?\)/g)) {
		if (target.startsWith('http')) continue

		if (!existsSync(join(directoryPath, target))) report(fileName, `dead rule link → ${target}`)
	}
}

const checkTooling = (fileName, content, { toolAllowlist, runnerAllowlist }) => {
	const codeStripped = content.replace(/```[\s\S]*?```/g, '')

	if (!toolAllowlist.has(fileName)) {
		for (const { pattern, label } of TOOL_PATTERNS) {
			if (pattern.test(codeStripped)) report(fileName, `hardcodes ${label} — detect the package manager instead`)
		}
	}

	if (!runnerAllowlist.has(fileName)) {
		for (const { pattern, label } of RUNNER_PATTERNS) {
			if (pattern.test(codeStripped)) report(fileName, `hardcodes ${label} outside a code block`)
		}
	}
}

for (const fileName of listFiles(RULES_DIR, '.mdc')) {
	const content = readFileSync(join(RULES_DIR, fileName), 'utf8')
	const frontMatter = parseFrontMatter(content)

	if (!frontMatter) {
		report(fileName, 'missing YAML front matter')
		continue
	}

	if (!frontMatter.description) report(fileName, 'front matter has no description')
	if (!frontMatter.hasAlwaysApply) report(fileName, 'front matter has no alwaysApply')
	if (!frontMatter.alwaysApply && frontMatter.globs.length === 0) {
		report(fileName, 'alwaysApply is false but no globs are set — the rule would never activate')
	}
	if (!/^#\s+\S/m.test(content)) report(fileName, 'body has no "# Title" heading')

	checkLinks(fileName, content, RULES_DIR)
	checkTooling(fileName, content, { toolAllowlist: TOOL_ALLOWLIST, runnerAllowlist: RUNNER_ALLOWLIST })
}

for (const fileName of listFiles(COMMANDS_DIR, '.md')) {
	const content = readFileSync(join(COMMANDS_DIR, fileName), 'utf8')
	const frontMatter = parseFrontMatter(content)

	if (!frontMatter) {
		report(fileName, 'missing YAML front matter')
		continue
	}

	if (!frontMatter.description) report(fileName, 'front matter has no description')

	checkLinks(fileName, content, COMMANDS_DIR)
	checkTooling(fileName, content, { toolAllowlist: COMMAND_TOOL_ALLOWLIST, runnerAllowlist: new Set() })
}

for (const fileName of listFiles(PERSONAS_DIR, '.md')) {
	const content = readFileSync(join(PERSONAS_DIR, fileName), 'utf8')
	const frontMatter = parseFrontMatter(content)
	const expectedName = fileName.replace(/\.md$/, '')

	if (!frontMatter) {
		report(`personas/${fileName}`, 'missing YAML front matter')
		continue
	}

	if (!frontMatter.name) report(`personas/${fileName}`, 'front matter has no name (required for Cursor + Claude agents)')
	else if (frontMatter.name !== expectedName) {
		report(`personas/${fileName}`, `name "${frontMatter.name}" should match filename "${expectedName}"`)
	}
	if (!frontMatter.description) report(`personas/${fileName}`, 'front matter has no description')
	if (frontMatter.hasAlwaysApply) {
		report(`personas/${fileName}`, 'personas are agent files — omit alwaysApply (use name + description only)')
	}
	if (!/^#\s+\S/m.test(content)) report(`personas/${fileName}`, 'body has no "# Title" heading')

	checkLinks(`personas/${fileName}`, content, PERSONAS_DIR)
	checkTooling(`personas/${fileName}`, content, { toolAllowlist: new Set(), runnerAllowlist: new Set() })
}

const basePath = join(KIT_ROOT, 'agents-md', 'base.md')

if (existsSync(basePath)) {
	const base = readFileSync(basePath, 'utf8')
	const unknownTokens = [...base.matchAll(/\{\{(\w+)\}\}/g)]
		.map((match) => match[1])
		.filter((token) => !['pm', 'run', 'addExact', 'testRunner'].includes(token))

	for (const token of new Set(unknownTokens)) report('agents-md/base.md', `unknown token {{${token}}}`)

	if (/\bpnpm\b/.test(base.replace(/\{\{[^}]+\}\}/g, ''))) {
		report('agents-md/base.md', 'hardcodes pnpm — use {{run}} / {{addExact}}')
	}
}

if (problems.length > 0) {
	console.error(`\n✗ ${problems.length} problem${problems.length === 1 ? '' : 's'} found\n`)
	for (const problem of problems) console.error(`  - ${problem}`)
	console.error('')
	process.exit(1)
}

console.log('\n✓ rules, commands, personas, and AGENTS.md base look consistent\n')
