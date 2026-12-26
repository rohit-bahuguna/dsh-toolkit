/** Normalize every line ending to LF. */
export function normalizeEol(text) {
  return String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n')
}

/**
 * Detect the dominant EOL style and whether both styles occur.
 * Mixed files keep the style of their first line ending.
 */
export function detectEol(text) {
  const crlf = (text.match(/\r\n/g) ?? []).length
  const withoutCrlf = text.replace(/\r\n/g, '')
  const loneLf = (withoutCrlf.match(/\n/g) ?? []).length
  if (crlf > 0 && loneLf > 0) {
    const first = text.search(/\r\n|\n/)
    return { eol: text.startsWith('\r\n', first) ? 'crlf' : 'lf', mixed: true }
  }
  return { eol: crlf > 0 ? 'crlf' : 'lf', mixed: false }
}

/** Apply one EOL style after normalizing the input. */
export function applyEol(text, eol) {
  const normalized = normalizeEol(text)
  return eol === 'crlf' ? normalized.replace(/\n/g, '\r\n') : normalized
}

/**
 * Approximate added/removed line counts using one-row LCS.
 * Returns undefined when either side exceeds maxLines.
 */
export function countLineChanges(oldText, newText, { maxLines = 2000 } = {}) {
  const oldLines = normalizeEol(oldText).split('\n')
  const newLines = normalizeEol(newText).split('\n')
  if (oldLines.length > maxLines || newLines.length > maxLines) return undefined
  if (oldLines.length === 0 || newLines.length === 0) {
    return { added: newLines.length, removed: oldLines.length }
  }
  const columns = newLines.length + 1
  let previous = new Uint32Array(columns)
  let current = new Uint32Array(columns)
  for (let i = 1; i <= oldLines.length; i += 1) {
    current.fill(0)
    for (let j = 1; j <= newLines.length; j += 1) {
      current[j] = oldLines[i - 1] === newLines[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1])
    }
    const swap = previous
    previous = current
    current = swap
  }
  const lcs = previous[newLines.length]
  return { added: newLines.length - lcs, removed: oldLines.length - lcs }
}
