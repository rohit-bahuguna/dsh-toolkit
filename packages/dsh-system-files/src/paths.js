/**
 * Return the parent directory of an absolute or relative path.
 *
 * Handles POSIX and Windows separators so the Files plugin keeps working on
 * every host the Harness supports. A root path maps to itself.
 *
 * @param {string} path
 * @returns {string}
 */
export function parentDirectory(path) {
  const trimmed = path.replace(/[\\/]+$/, '')
  if (trimmed === '') return path.slice(0, 1) || '/'
  if (/^[A-Za-z]:$/.test(trimmed)) return trimmed + (path.includes('\\') ? '\\' : '/')
  const index = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  if (index < 0) return '.'
  if (index === 0) return trimmed[0] === '\\' ? '\\' : '/'
  const parent = trimmed.slice(0, index)
  if (/^[A-Za-z]:$/.test(parent)) return parent + trimmed[index]
  return parent
}
