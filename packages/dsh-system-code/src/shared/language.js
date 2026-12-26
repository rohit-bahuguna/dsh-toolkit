const EXTENSIONS = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  json: 'json',
  jsonc: 'json',
  css: 'css',
  scss: 'scss',
  less: 'less',
  html: 'html',
  htm: 'html',
  xml: 'xml',
  svg: 'xml',
  md: 'markdown',
  markdown: 'markdown',
  mdx: 'markdown',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  c: 'c',
  h: 'c',
  cc: 'cpp',
  cpp: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  sh: 'shell',
  bash: 'shell',
  zsh: 'shell',
  yml: 'yaml',
  yaml: 'yaml',
  sql: 'sql',
  php: 'php',
  ps1: 'powershell',
  lua: 'lua',
  pl: 'perl',
  r: 'r',
  swift: 'swift',
  kt: 'kotlin',
  kts: 'kotlin',
  scala: 'scala',
  graphql: 'graphql',
  gql: 'graphql',
  toml: 'ini',
  ini: 'ini',
  conf: 'ini',
  txt: 'plaintext',
  log: 'plaintext'
}

const NAMES = {
  dockerfile: 'dockerfile',
  makefile: 'plaintext',
  '.gitignore': 'plaintext',
  '.editorconfig': 'ini'
}

export const LANGUAGE_LABELS = Object.freeze({
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  json: 'JSON',
  css: 'CSS',
  scss: 'SCSS',
  less: 'Less',
  html: 'HTML',
  xml: 'XML',
  markdown: 'Markdown',
  python: 'Python',
  ruby: 'Ruby',
  go: 'Go',
  rust: 'Rust',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  shell: 'Shell',
  yaml: 'YAML',
  sql: 'SQL',
  php: 'PHP',
  powershell: 'PowerShell',
  lua: 'Lua',
  perl: 'Perl',
  r: 'R',
  swift: 'Swift',
  kotlin: 'Kotlin',
  scala: 'Scala',
  graphql: 'GraphQL',
  ini: 'INI',
  dockerfile: 'Dockerfile',
  plaintext: 'Plain Text'
})

/** Best-effort Monaco language id for a file path. */
export function languageForPath(filePath) {
  const normalized = String(filePath).replace(/\\/g, '/')
  const name = normalized.split('/').pop() ?? ''
  const lower = name.toLowerCase()
  if (NAMES[lower] !== undefined) return NAMES[lower]
  if (lower.startsWith('dockerfile.')) return 'dockerfile'
  const dot = lower.lastIndexOf('.')
  if (dot === -1) return 'plaintext'
  return EXTENSIONS[lower.slice(dot + 1)] ?? 'plaintext'
}

/** English display label for the language detected from a path. */
export function languageLabelForPath(filePath) {
  return LANGUAGE_LABELS[languageForPath(filePath)] ?? LANGUAGE_LABELS.plaintext
}
