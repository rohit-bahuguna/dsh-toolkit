const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico'])

export function previewKindForPath(path) {
  const index = path.lastIndexOf('.')
  if (index <= path.lastIndexOf('/')) return null
  const extension = path.slice(index).toLowerCase()
  if (extension === '.md' || extension === '.markdown') return 'markdown'
  if (IMAGE_EXTENSIONS.has(extension)) return 'image'
  if (extension === '.pdf') return 'pdf'
  return null
}

export function isOfficePath(path) {
  const index = path.lastIndexOf('.')
  if (index <= path.lastIndexOf('/')) return false
  return ['.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.odt', '.ods', '.odp'].includes(
    path.slice(index).toLowerCase()
  )
}
