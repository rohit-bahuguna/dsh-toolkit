/**
 * Parser for `git status --porcelain=v2 --branch -z --untracked-files=all`.
 *
 * The -z form is NUL-delimited: header tokens, ordinary records, conflict
 * records and paths may contain spaces, newlines and non-ASCII characters.
 * Rename/copy records (2 ...) are followed by one extra original-path token.
 */
function takeFields(token, fieldCount) {
  const fields = []
  let rest = token
  for (let index = 0; index < fieldCount; index += 1) {
    const space = rest.indexOf(' ')
    if (space === -1) return null
    fields.push(rest.slice(0, space))
    rest = rest.slice(space + 1)
  }
  return { fields, path: rest }
}

function fileName(xy) {
  return {
    indexStatus: xy[0] === '.' ? null : xy[0],
    worktreeStatus: xy[1] === '.' ? null : xy[1]
  }
}

export function parseGitStatus(output) {
  const text = Buffer.isBuffer(output) ? output.toString('utf8') : String(output)
  const tokens = text.split('\0')
  const branch = {
    oid: null,
    name: null,
    detached: false,
    unborn: false,
    upstream: null,
    ahead: 0,
    behind: 0
  }
  const files = []
  let index = 0
  while (index < tokens.length) {
    const token = tokens[index]
    index += 1
    if (token === '') continue
    if (token.startsWith('# ')) {
      const parts = token.slice(2).split(' ')
      const key = parts[0]
      const value = parts.slice(1).join(' ')
      if (key === 'branch.oid') {
        if (value === '(initial)') {
          branch.unborn = true
          branch.oid = null
        } else {
          branch.oid = value
        }
      } else if (key === 'branch.head') {
        if (value === '(detached)') {
          branch.detached = true
          branch.name = null
        } else {
          branch.name = value
        }
      } else if (key === 'branch.upstream') {
        branch.upstream = value
      } else if (key === 'branch.ab') {
        const ahead = parts.find((part) => part.startsWith('+'))
        const behind = parts.find((part) => part.startsWith('-'))
        branch.ahead = ahead === undefined ? 0 : Number.parseInt(ahead.slice(1), 10) || 0
        branch.behind = behind === undefined ? 0 : Number.parseInt(behind.slice(1), 10) || 0
      }
      continue
    }
    if (token.startsWith('1 ')) {
      const parsed = takeFields(token.slice(2), 7)
      if (parsed === null) continue
      const { indexStatus, worktreeStatus } = fileName(parsed.fields[0])
      files.push({
        path: parsed.path,
        origPath: null,
        indexStatus,
        worktreeStatus,
        untracked: false,
        conflict: false
      })
      continue
    }
    if (token.startsWith('2 ')) {
      const parsed = takeFields(token.slice(2), 8)
      if (parsed === null) continue
      const origPath = tokens[index] ?? null
      index += 1
      const { indexStatus, worktreeStatus } = fileName(parsed.fields[0])
      files.push({
        path: parsed.path,
        origPath,
        indexStatus,
        worktreeStatus,
        untracked: false,
        conflict: false
      })
      continue
    }
    if (token.startsWith('u ')) {
      const parsed = takeFields(token.slice(2), 9)
      if (parsed === null) continue
      const { indexStatus, worktreeStatus } = fileName(parsed.fields[0])
      files.push({
        path: parsed.path,
        origPath: null,
        indexStatus,
        worktreeStatus,
        untracked: false,
        conflict: true
      })
      continue
    }
    if (token.startsWith('? ')) {
      files.push({
        path: token.slice(2),
        origPath: null,
        indexStatus: null,
        worktreeStatus: '?',
        untracked: true,
        conflict: false
      })
      continue
    }
    if (token.startsWith('! ')) continue
  }
  return { branch, files }
}

/** The groups shown in Source Control. A file may be in staged and unstaged. */
export function groupGitFiles(files) {
  return {
    conflicts: files.filter((file) => file.conflict),
    staged: files.filter((file) => !file.conflict && !file.untracked && file.indexStatus !== null),
    unstaged: files.filter((file) => !file.conflict && !file.untracked && file.worktreeStatus !== null),
    untracked: files.filter((file) => file.untracked)
  }
}
