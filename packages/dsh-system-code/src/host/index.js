import { API_METHODS, API_PREFIX, STREAM_PREFIX } from '../shared/protocol.js'
import { apiEndpoint } from './wire.js'
import { createWorkspaceInfoHandler } from './workspace.js'
import { createFilesHandlers } from './files.js'
import { createSearchHandlers } from './search.js'
import { createGitHandlers } from './git.js'
import { createPreviewHandlers } from './previews.js'
import { createAssetHandlers } from './assets.js'
import { createEventsHandler } from './events.js'

/**
 * Host routes for DSH Code.
 *
 * JSON APIs use DSH's owner-only connection fetch registry below /api. Asset,
 * preview, download, upload and SSE routes use the public webServer registry
 * because they need prefixes or streaming request bodies; every one of them
 * authenticates with ctx.connection.admit and requires the owner Peer.
 */
export const inject = ['connection']

export function apply(ctx) {
  const handlers = {
    [API_METHODS.workspaceInfo]: createWorkspaceInfoHandler(ctx),
    ...createFilesHandlers(ctx),
    ...createSearchHandlers(ctx),
    ...createGitHandlers(ctx)
  }

  for (const [method, handler] of Object.entries(handlers)) {
    const path = API_PREFIX + '/' + method
    ctx.effect(
      () =>
        ctx.connection.fetch.register({
          path,
          methods: ['POST'],
          requestBody: 'streaming',
          fetch: apiEndpoint(ctx, handler)
        }),
      'dsh-code: ' + path
    )
  }

  const events = createEventsHandler(ctx)
  ctx.effect(() => () => events.close(), 'dsh-code: close workspace event watchers')

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (webCtx) => {
      const previews = createPreviewHandlers(ctx)
      const assets = createAssetHandlers(ctx)
      const register = (kind, path, handler) => {
        webCtx.effect(() => webCtx.webServer.register({ kind, path, handler }), 'dsh-code: ' + path)
      }
      register('prefix', STREAM_PREFIX + '/monaco', assets.monaco)
      register('prefix', STREAM_PREFIX + '/pdfjs', assets.pdfjs)
      register('exact', STREAM_PREFIX + '/preview/file', previews.previewFile)
      register('exact', STREAM_PREFIX + '/download', previews.download)
      register('exact', STREAM_PREFIX + '/upload', previews.upload)
      register('exact', STREAM_PREFIX + '/events', events)
    })
  }
}
