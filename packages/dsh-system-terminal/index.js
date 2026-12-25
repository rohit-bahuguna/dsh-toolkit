/**
 * Host half of the system terminal bundle.
 *
 * The terminal page itself uses the built-in terminal controller over the
 * authenticated Remote gateway. The folder picker's create and upload actions
 * use owner-only routes registered on the shared connection fetch channel.
 */
export { apply, inject } from './src/host.js'
