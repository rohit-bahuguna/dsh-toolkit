import { STREAM_PREFIX } from '../shared/protocol.js'

export function previewFileUrl(sessionId, path, version) {
  let url =
    STREAM_PREFIX + '/preview/file?sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path)
  if (version !== undefined && version !== null && version !== '') {
    url += '&v=' + encodeURIComponent(version)
  }
  return url
}

export function pdfViewerUrl(sessionId, path, version) {
  let url =
    STREAM_PREFIX +
    '/pdfjs/viewer.html?sessionId=' +
    encodeURIComponent(sessionId) +
    '&path=' +
    encodeURIComponent(path)
  if (version !== undefined && version !== null && version !== '') {
    url += '&v=' + encodeURIComponent(version)
  }
  return url
}

export function downloadUrl(sessionId, path) {
  return STREAM_PREFIX + '/download?sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path)
}

export function uploadUrl(sessionId, path, overwrite) {
  return (
    STREAM_PREFIX +
    '/upload?sessionId=' +
    encodeURIComponent(sessionId) +
    '&path=' +
    encodeURIComponent(path) +
    (overwrite === true ? '&overwrite=1' : '')
  )
}

export function workspaceEventsUrl(sessionId) {
  return STREAM_PREFIX + '/events?sessionId=' + encodeURIComponent(sessionId)
}
