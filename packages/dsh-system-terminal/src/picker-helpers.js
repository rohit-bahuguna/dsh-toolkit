/**
 * Pure helpers for the Terminal folder picker's file actions.
 */

/** Return null when value is a valid single item name, or 'required'/'invalid'. */
export function entryNameProblem(value) {
  if (typeof value !== 'string' || value.length === 0) return 'required'
  // Confirming the absence of control characters is the purpose of this test.
  // eslint-disable-next-line no-control-regex
  if (value === '.' || value === '..' || /[\\/]/.test(value) || /[\u0000-\u001f\u007f]/.test(value)) {
    return 'invalid'
  }
  if (new TextEncoder().encode(value).length > 255) return 'invalid'
  return null
}

/**
 * Split a browser folder-upload relative path into its top folder and the
 * path inside that folder. Returns null for malformed or missing paths.
 */
export function folderUploadPart(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0) return null
  const parts = relativePath.split('/')
  if (parts.length < 2) return null
  for (const part of parts) {
    if (entryNameProblem(part) !== null) return null
  }
  return { folder: parts[0], relative: parts.slice(1).join('/') }
}

/** Name candidate for a duplicate-free item; index 0 keeps the requested name. */
export function numberedName(name, index) {
  return index === 0 ? name : `${name} (${index})`
}
