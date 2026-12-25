import { build } from 'esbuild'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const intermediate = join(root, '.client.body.cjs')

await build({
  entryPoints: [join(root, 'src/client.jsx')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  loader: { '.css': 'text' },
  external: ['react', 'react-dom'],
  outfile: intermediate,
  legalComments: 'none',
  logLevel: 'warning'
})

const body = await readFile(intermediate, 'utf8')
const wrapped = `window.__ModuleLoader__.load({
  id: "dsh-system-terminal",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
${body}
    return module.exports;
  },
});
`
await writeFile(join(root, 'client.js'), wrapped)
await rm(intermediate)
console.log('built packages/dsh-system-terminal/client.js (' + wrapped.length + ' bytes)')
