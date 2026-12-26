import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { previewKindForPath } from './preview-types.js'
import { previewFileUrl } from './urls.js'

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ESCAPES[character])
}

function escapeAttribute(value) {
  return escapeHtml(value)
}

function localWorkspacePath(markdownPath, href) {
  if (typeof href !== 'string' || href.length === 0) return null
  if (href.startsWith('#') || href.startsWith('//')) return null
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(href)) return null
  let url
  try {
    const base =
      'https://workspace.invalid/' +
      markdownPath
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/')
    url = new URL(href, base)
  } catch {
    return null
  }
  if (url.origin !== 'https://workspace.invalid') return null
  let path
  try {
    path = decodeURIComponent(url.pathname.slice(1))
  } catch {
    path = url.pathname.slice(1)
  }
  if (path.length === 0 || path.includes('\\') || path.includes(String.fromCharCode(0))) return null
  return path
}

function externalHref(href) {
  if (typeof href !== 'string') return false
  if (href.startsWith('//')) return false
  if (href.startsWith('#')) return false
  return /^(https?:|mailto:)/i.test(href)
}

/**
 * Render Markdown read-only. Raw HTML is escaped, external images never load,
 * relative images use the authenticated local preview route, and DOMPurify
 * sanitizes the final HTML as a second layer.
 */
export function renderMarkdownHtml({ sessionId, markdownPath, content }) {
  const renderer = new marked.Renderer()
  renderer.html = (token) => escapeHtml(token.text ?? token.raw ?? '')
  renderer.image = function (token) {
    const alt = token.text ?? ''
    const title = token.title ? ' title="' + escapeAttribute(token.title) + '"' : ''
    const local = localWorkspacePath(markdownPath, token.href)
    if (local !== null && previewKindForPath(local) === 'image') {
      const source = previewFileUrl(sessionId, local)
      return (
        '<img src="' + escapeAttribute(source) + '" alt="' + escapeAttribute(alt) + '"' + title + ' loading="lazy">'
      )
    }
    return '<span class="dsh-code-md-blockedImage">' + escapeHtml(alt || token.href || '') + '</span>'
  }
  renderer.link = function (token) {
    const label = this.parser.parseInline(token.tokens)
    const href = token.href ?? ''
    if (externalHref(href)) {
      return '<a href="' + escapeAttribute(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
    }
    if (href.startsWith('#')) {
      return '<a href="' + escapeAttribute(href) + '">' + label + '</a>'
    }
    const local = localWorkspacePath(markdownPath, href)
    if (local !== null) {
      return '<a href="#" data-dsh-code-workspace="' + escapeAttribute(local) + '">' + label + '</a>'
    }
    return label
  }
  const html = marked.parse(content, {
    async: false,
    gfm: true,
    breaks: false,
    renderer
  })
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'loading', 'data-dsh-code-workspace'],
    FORBID_TAGS: [
      'style',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'option',
      'iframe',
      'object',
      'embed',
      'link',
      'meta',
      'base'
    ],
    FORBID_ATTR: ['style']
  })
}
