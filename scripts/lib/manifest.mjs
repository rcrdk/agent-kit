import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const MANIFEST_FILE = 'agent-kit.json'

/** Claude Code puts whole checkouts here. */
export const WORKTREES_FOLDER = 'worktrees'

const listFiles = (directoryPath, prefix = '') =>
	readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
		const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name

		return entry.isDirectory() ? listFiles(join(directoryPath, entry.name), relativePath) : [relativePath]
	})

export const isKitOwned = (relativePath) => relativePath.split('/').some((segment) => segment.startsWith('rcrdk'))

/** Kit-owned files are the ones with an `rcrdk` path segment. Everything else belongs to the project. */
export const listKitFiles = (claudeDir) =>
	existsSync(claudeDir)
		? listFiles(claudeDir)
				.filter((path) => isKitOwned(path) && !path.startsWith(`${WORKTREES_FOLDER}/`) && !path.endsWith('.DS_Store'))
				.sort()
		: []

export const hashFile = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')

export const buildManifest = (claudeDir, version) => ({
	version,
	files: Object.fromEntries(listKitFiles(claudeDir).map((path) => [path, hashFile(join(claudeDir, path))])),
})
