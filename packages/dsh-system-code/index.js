/**
 * Host half of the DSH Code workbench.
 *
 * The browser talks to this package through owner-only routes on DSH's shared
 * authenticated connection fetch channel. The plugin resolves a chat session's
 * workspace on the host and never accepts a workspace root from the browser.
 */
export { apply, inject } from './src/host/index.js'
