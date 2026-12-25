# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private vulnerability reporting for this repository:

**Security → Report a vulnerability** at https://github.com/rohit-bahuguna/dsh-toolkit/security/advisories/new

Include affected package and version, DSH version, the impact and, if possible, a minimal reproduction. We aim to acknowledge reports within a few days and will coordinate disclosure with you.

## Trust model

DSH Toolkit plugins run inside a DeepSeek Harness profile with the permissions of the OS user that launched DSH.

- **DSH System Files** exposes an owner-only file API and a browser panel. By design it can read, write, upload, download, rename and delete anything the DSH user can reach on the host filesystem. It does not restrict paths to a workspace.
- **DSH System Terminal** opens a real interactive shell as the DSH user. It uses the built-in DSH terminal controller and is owner-only. The shell inherits that user's tools and privileges, including sudo or Docker when the account has them. Its folder picker can also list, create and upload files and folders anywhere that user can reach through owner-only routes on DSH's authenticated connection fetch channel.
- Neither package adds an unauthenticated listener, proxies requests to third parties, sends telemetry, or stores credentials. The Files routes and the Terminal file-action routes are registered on the authenticated owner-only connection fetch channel. The terminal uses the authenticated browser-to-host Remote connection.
- Plugin bundles are built from the source in this repository; published tarballs contain the built `client.js` artifacts so no build script runs on install.

### Recommendations

- Install only on a Harness instance you control and keep its access (for example Cloudflare Access or a private network) protected.
- Treat access to the Web profile as equivalent to shell access on the host when these plugins are installed.
- Do not expose a profile with these plugins to untrusted users. For a lower-privilege shell, adjust the OS account or the Harness sandbox/permission policy instead of relying on the plugin.
- Review new versions before updating; release notes are in [CHANGELOG.md](CHANGELOG.md).

## Supported versions

Security fixes are made on the latest published minor line. DSH itself is evolving; see the compatibility metadata in each package manifest (`engines.dsh`).
