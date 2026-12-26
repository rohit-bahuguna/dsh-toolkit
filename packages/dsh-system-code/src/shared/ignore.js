/** Fixed default ignore list; hidden files other than .git stay visible. */
export const IGNORED_DIRECTORIES = Object.freeze(['node_modules', 'dist', 'build', '.next', 'coverage', '.cache'])

const IGNORED_SET = new Set(IGNORED_DIRECTORIES)

/** Directory names hidden from the tree, search, quick open and watchers. */
export function isIgnoredDirectory(name) {
  return name === '.git' || IGNORED_SET.has(name)
}

/** True when a workspace-relative path targets Git internals. */
export function isGitPath(relativePath) {
  return relativePath.split('/').includes('.git')
}

export { IGNORED_SET }
