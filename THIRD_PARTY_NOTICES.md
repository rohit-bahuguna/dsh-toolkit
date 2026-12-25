# Third-party notices

DSH Toolkit is released under the MIT License. The following third-party code
is included in, or derived into, the distributed plugin bundles.

## xterm.js

Bundled into `dsh-system-terminal`'s `client.js`:

- `@xterm/xterm` 6.0.0 — MIT License, Copyright (c) 2017-2019 The xterm.js authors, Copyright (c) 2014-2016 SourceLair Private Company, Copyright (c) 2012-2013 Christopher Jeffrey
- `@xterm/addon-fit` 0.11.0 — MIT License, Copyright (c) 2019 The xterm.js authors

The full MIT permission text is the same as the root [LICENSE](./LICENSE).

## DeepSeek Harness terminal theme

`packages/dsh-system-terminal/src/theme.js` is adapted from the built-in
`@deepseek-ai/dsh-client-ui-sidebar-terminal` terminal theme in the DeepSeek
Harness project: Copyright (c) 2026 DeepSeek, MIT License.

The DeepSeek and DeepSeek Harness names and logos belong to DeepSeek. This
project is an independent community project and is not affiliated with or
endorsed by DeepSeek.

## Build tooling

`esbuild` is used only at build time and is not included in the published
plugin bundles. It is distributed under the MIT License.
