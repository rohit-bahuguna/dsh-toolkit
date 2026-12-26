export function baseName(value) {
  const index = value.lastIndexOf('/')
  return index === -1 ? value : value.slice(index + 1)
}

export function dirName(value) {
  const index = value.lastIndexOf('/')
  return index === -1 ? '' : value.slice(0, index)
}

export function joinPath(...parts) {
  const values = []
  for (const part of parts) {
    if (part === undefined || part === null || part === '') continue
    const trimmed = String(part).replace(/^\/+|\/+$/g, '')
    if (trimmed.length > 0) values.push(trimmed)
  }
  return values.join('/')
}

export function isSameOrDescendant(path, parent) {
  if (parent === '' || parent === undefined || parent === null) return true
  return path === parent || path.startsWith(parent + '/')
}

export function replacePathPrefix(path, from, to) {
  return to + path.slice(from.length)
}

export function extensionOf(path) {
  const name = baseName(path)
  const index = name.lastIndexOf('.')
  return index <= 0 ? '' : name.slice(index).toLowerCase()
}
