import * as React from 'react'

const _jsx = React.createElement

const GLYPHS = Object.freeze({
  js: 'JS',
  jsx: 'JS',
  mjs: 'JS',
  cjs: 'JS',
  ts: 'TS',
  tsx: 'TS',
  json: '{}',
  md: 'MD',
  markdown: 'MD',
  css: '#',
  scss: '#',
  less: '#',
  html: '<>',
  htm: '<>',
  svg: 'SVG',
  png: 'IMG',
  jpg: 'IMG',
  jpeg: 'IMG',
  gif: 'IMG',
  webp: 'IMG',
  bmp: 'IMG',
  ico: 'IMG',
  pdf: 'PDF',
  py: 'PY',
  rb: 'RB',
  go: 'GO',
  rs: 'RS',
  java: 'JV',
  c: 'C',
  h: 'C',
  cpp: 'C+',
  cc: 'C+',
  hpp: 'C+',
  cs: 'C#',
  sh: '>_',
  bash: '>_',
  zsh: '>_',
  yml: 'YML',
  yaml: 'YML',
  xml: 'XML',
  sql: 'SQL',
  php: 'PHP',
  lua: 'LUA',
  swift: 'SW',
  kt: 'KT',
  r: 'R',
  toml: 'CFG',
  ini: 'CFG',
  conf: 'CFG',
  env: 'CFG',
  txt: 'TXT'
})

export function glyphForPath(path) {
  const name = path.slice(path.lastIndexOf('/') + 1)
  if (name.startsWith('.') && !name.slice(1).includes('.')) return 'CFG'
  const index = name.lastIndexOf('.')
  if (index <= -1) return 'FILE'
  return GLYPHS[name.slice(index + 1).toLowerCase()] ?? 'FILE'
}

/** Small extension glyph used as a local, dependency-free file icon. */
export function FileGlyph({ path }) {
  return (
    <span className="dsh-code-fileGlyph" aria-hidden="true">
      {glyphForPath(path)}
    </span>
  )
}
