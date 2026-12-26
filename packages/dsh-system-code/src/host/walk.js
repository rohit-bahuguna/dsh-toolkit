import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isIgnoredDirectory } from '../shared/ignore.js'

/**
 * Walk regular files inside the workspace, skipping .git, ignored directories
 * and symlinks. The caller can abort through signal and inspect the passed
 * state object for the scan cap and whether scanning stopped early.
 */
export async function* walkFiles(guard, { signal, maxScan = Number.POSITIVE_INFINITY, state } = {}) {
  const scanState = state ?? {}
  scanState.scanned = 0
  scanState.truncated = false
  async function* walk(directory, relativeDirectory) {
    if (signal?.aborted) return
    let entries
    try {
      entries = await readdir(directory, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((left, right) =>
      left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' })
    )
    for (const entry of entries) {
      if (signal?.aborted) return
      if (entry.name === '.git') continue
      if (entry.isDirectory() && isIgnoredDirectory(entry.name)) continue
      if (entry.isSymbolicLink()) continue
      const childRelative = relativeDirectory === '' ? entry.name : relativeDirectory + '/' + entry.name
      const childPath = join(directory, entry.name)
      if (entry.isDirectory()) {
        yield* walk(childPath, childRelative)
        continue
      }
      if (!entry.isFile()) continue
      if (scanState.scanned >= maxScan) {
        scanState.truncated = true
        return
      }
      scanState.scanned += 1
      yield { relative: childRelative, realPath: childPath }
    }
  }
  yield* walk(guard.root, '')
}
