#!/usr/bin/env node
/**
 * Install agent-kit into a project, or update it, without losing local edits.
 *
 *   node scripts/install.mjs <project> [--dry-run] [--force <path>]... [--keep <path>]...
 *
 *   --dry-run        Show what would change without writing
 *   --force <path>   Take the kit's version of one file. The path is relative to .claude/
 *   --keep <path>    Settle a conflict with the project's version, until the kit changes that file again
 *
 * Exits 1 on an error, or when a file changed both in the project and in the kit.
 */

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { checkKit } from './check-kit.mjs'
import { hashFile, isKitOwned, MANIFEST_FILE } from './lib/manifest.mjs'

const SETTINGS_FILE = 'settings.json'
const HOOK_MARKER = 'rcrdk-'

/** Folders the old layout linked to agents/. Checked even when the kit has no file there. */
const OLD_LINKS = ['commands', 'agents', 'rules', 'skills']

const LABELS = {
	add: 'Add',
	update: 'Update',
	remove: 'Remove (no longer in the kit)',
	keep: 'Kept, edited locally',
	deleted: 'Left deleted',
	orphan: 'Kept, edited locally and no longer in the kit',
	conflict: 'CONFLICT, changed locally and in the kit',
}

const readJson = (path, fallback) => {
	if (!existsSync(path)) return fallback

	try {
		return JSON.parse(readFileSync(path, 'utf8'))
	} catch (error) {
		throw new Error(`${path} is not valid JSON (${error.message}). Fix it and run again. Nothing was written.`)
	}
}

const assertProject = (kitRoot, projectRoot) => {
	if (!existsSync(projectRoot) || !statSync(projectRoot).isDirectory()) {
		throw new Error(`${projectRoot} is not a directory.`)
	}
	if (realpathSync(projectRoot) === realpathSync(kitRoot)) {
		throw new Error('This is the kit itself. Pass the path of another project.')
	}
}

const assertKit = (kitRoot) => {
	const problems = checkKit(kitRoot)
	if (problems.length > 0) {
		throw new Error(`The kit has problems; run check-kit.mjs in it first:\n  ${problems.join('\n  ')}`)
	}
}

const isSymlink = (path) => lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() ?? false

const withParents = (path) => path.split('/').map((_segment, index, segments) => segments.slice(0, index + 1).join('/'))

const assertNoSymlinks = (projectRoot, paths) => {
	const targets = [...paths, ...OLD_LINKS, MANIFEST_FILE, SETTINGS_FILE].map((path) => `.claude/${path}`)
	const candidates = [...new Set(targets.flatMap(withParents))]
	const links = candidates.filter((path) => isSymlink(join(projectRoot, path)))

	if (links.length === 0) return

	throw new Error(
		[
			'These paths are symlinks. Writing through them would change the files they point to:',
			...links.map((link) => `  ${link}`),
			'',
			'If they come from the old agent-kit layout:',
			'  1. Move files that exist only in this project out of agents/',
			'  2. Remove the links from the project root:',
			...links.map((link) => `       rm '${link}'`),
			'  3. Run the installer again',
			'',
			'Nothing was written.',
		].join('\n'),
	)
}

const readProjectManifest = (projectRoot) => {
	const files = readJson(join(projectRoot, '.claude', MANIFEST_FILE), {}).files ?? {}
	const unsafe = Object.keys(files).find((path) => !isKitOwned(path) || path.split('/').includes('..'))

	if (unsafe) throw new Error(`.claude/${MANIFEST_FILE} lists a path that is not a kit file: ${unsafe}`)

	return files
}

/** Decides what happens to one file from its three hashes, and which hash to remember. */
const decide = ({ kit, base, project, isForced, isKept }) => {
	if (project === kit) return { hash: kit }
	if (isKept) return { type: project ? 'keep' : 'deleted', hash: kit }
	if (isForced) return { type: project ? 'update' : 'add', hash: kit }
	if (!kit) return project && { type: project === base ? 'remove' : 'orphan' }
	if (!project) return base ? { type: 'deleted', hash: base } : { type: 'add', hash: kit }
	if (project === base) return { type: 'update', hash: kit }

	return { type: kit === base ? 'keep' : 'conflict', hash: base }
}

const mergeUnique = (existing = [], added = []) => [...existing, ...added.filter((entry) => !existing.includes(entry))]

const mergeHooks = (existing = [], added = []) => {
	const hasKitHook = existing.some((entry) => JSON.stringify(entry).includes(HOOK_MARKER))
	return hasKitHook ? existing : [...existing, ...added]
}

const mergeEach = (existing = {}, added = {}, merge) => ({
	...existing,
	...Object.fromEntries(Object.entries(added).map(([key, value]) => [key, merge(existing[key], value)])),
})

/** Leaves out hook entries whose script the project deleted, so settings never point to a missing file. */
const withoutDeletedHooks = (hooks = {}, deletedPaths) =>
	Object.fromEntries(
		Object.entries(hooks)
			.map(([event, entries]) => [
				event,
				entries.filter((entry) => !deletedPaths.some((path) => JSON.stringify(entry).includes(path))),
			])
			.filter(([, entries]) => entries.length > 0),
	)

const mergeSettings = (project, kit, deletedPaths) => {
	const kitHooks = withoutDeletedHooks(kit.hooks, deletedPaths)
	const hasHooks = project.hooks || Object.keys(kitHooks).length > 0

	return {
		...project,
		permissions: mergeEach(project.permissions, kit.permissions, mergeUnique),
		...(hasHooks && { hooks: mergeEach(project.hooks, kitHooks, mergeHooks) }),
	}
}

export const planInstall = ({ kitRoot, projectRoot, force = [], keep = [] }) => {
	assertProject(kitRoot, projectRoot)
	assertKit(kitRoot)

	const kitManifest = readJson(join(kitRoot, '.claude', MANIFEST_FILE))
	const unknown = [...force, ...keep].find((path) => !kitManifest.files[path])
	if (unknown) throw new Error(`${unknown}: the kit has no such file. Paths are relative to .claude/`)

	const ambiguous = force.find((path) => keep.includes(path))
	if (ambiguous) throw new Error(`${ambiguous}: use --force or --keep, not both.`)

	assertNoSymlinks(projectRoot, Object.keys(kitManifest.files))
	const baseFiles = readProjectManifest(projectRoot)
	const paths = [...new Set([...Object.keys(kitManifest.files), ...Object.keys(baseFiles)])].sort()
	assertNoSymlinks(projectRoot, paths)

	const decisions = paths.map((path) => {
		const projectPath = join(projectRoot, '.claude', path)
		const decision = decide({
			kit: kitManifest.files[path],
			base: baseFiles[path],
			project: existsSync(projectPath) ? hashFile(projectPath) : undefined,
			isForced: force.includes(path),
			isKept: keep.includes(path),
		})

		return { path, ...decision }
	})

	const projectSettings = readJson(join(projectRoot, '.claude', SETTINGS_FILE), {})
	const kitSettings = readJson(join(kitRoot, '.claude', SETTINGS_FILE), {})
	const deletedPaths = decisions.filter(({ type }) => type === 'deleted').map(({ path }) => path)
	const settings = mergeSettings(projectSettings, kitSettings, deletedPaths)

	return {
		actions: decisions.filter(({ type }) => type).map(({ type, path }) => ({ type, path })),
		manifest: {
			version: kitManifest.version,
			files: Object.fromEntries(decisions.filter(({ hash }) => hash).map(({ path, hash }) => [path, hash])),
		},
		settings,
		hasNewSettings: JSON.stringify(settings) !== JSON.stringify(projectSettings),
	}
}

const removeEmptyParents = (claudeDir, path) => {
	const parent = dirname(path)
	if (parent === '.' || readdirSync(join(claudeDir, parent)).length > 0) return

	rmdirSync(join(claudeDir, parent))
	removeEmptyParents(claudeDir, parent)
}

const writeJsonIfChanged = (path, value) => {
	const isSame = existsSync(path) && JSON.stringify(readJson(path)) === JSON.stringify(value)
	if (!isSame) writeFileSync(path, `${JSON.stringify(value, null, '\t')}\n`)
}

export const applyInstall = ({ actions, manifest, settings }, { kitRoot, projectRoot }) => {
	const claudeDir = join(projectRoot, '.claude')
	mkdirSync(claudeDir, { recursive: true })

	for (const { type, path } of actions) {
		if (type === 'add' || type === 'update') {
			mkdirSync(dirname(join(claudeDir, path)), { recursive: true })
			copyFileSync(join(kitRoot, '.claude', path), join(claudeDir, path))
		}

		if (type === 'remove') {
			rmSync(join(claudeDir, path))
			removeEmptyParents(claudeDir, path)
		}
	}

	writeJsonIfChanged(join(claudeDir, SETTINGS_FILE), settings)
	writeJsonIfChanged(join(claudeDir, MANIFEST_FILE), manifest)
}

const parseArgs = (argv) => {
	const options = { project: '', isDryRun: false, force: [], keep: [] }
	const args = [...argv]

	while (args.length > 0) {
		const arg = args.shift()

		if (arg === '--dry-run') options.isDryRun = true
		else if (arg === '--force' || arg === '--keep') {
			const path = args.shift()
			if (!path || path.startsWith('--')) throw new Error(`${arg} needs a path relative to .claude/`)
			options[arg.slice(2)].push(path)
		} else if (arg.startsWith('-') || options.project) throw new Error(`Unknown argument: ${arg}`)
		else options.project = arg
	}

	if (!options.project) throw new Error('Usage: node scripts/install.mjs <project> [--dry-run] [--force <path>]... [--keep <path>]...')

	return options
}

const printReport = ({ actions, manifest, hasNewSettings }, isDryRun) => {
	console.log(`agent-kit ${manifest.version}${isDryRun ? ' (dry run, nothing was written)' : ''}`)

	for (const [type, label] of Object.entries(LABELS)) {
		const paths = actions.filter((action) => action.type === type).map((action) => action.path)
		if (paths.length > 0) console.log(`\n${label} (${paths.length})\n${paths.map((path) => `  ${path}`).join('\n')}`)
	}

	if (hasNewSettings) console.log('\nsettings.json: missing kit permissions and hooks are added; nothing is removed')
	if (actions.length === 0 && !hasNewSettings) console.log('\nAlready up to date.')
}

const main = () => {
	const { project, isDryRun, force, keep } = parseArgs(process.argv.slice(2))
	const kitRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
	const projectRoot = resolve(project)
	const plan = planInstall({ kitRoot, projectRoot, force, keep })

	if (!isDryRun) applyInstall(plan, { kitRoot, projectRoot })
	printReport(plan, isDryRun)

	const hasConflict = plan.actions.some(({ type }) => type === 'conflict')
	if (!hasConflict) return

	console.log('\nCompare each conflict with the kit. Then run again with --keep <path> for your version, merged or not, or --force <path> for the kit version.')
	process.exitCode = 1
}

const isEntryPoint = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)

if (isEntryPoint) {
	try {
		main()
	} catch (error) {
		console.error(`✗ ${error.message}`)
		process.exitCode = 1
	}
}
