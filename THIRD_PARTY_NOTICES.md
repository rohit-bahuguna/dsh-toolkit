# Third-party notices

DSH Toolkit is released under the MIT License. The following third-party code
is included in, or derived into, the distributed plugin bundles.

## xterm.js

Bundled into `dsh-system-terminal`'s `client.js` and (for the reusable bottom
terminal panel) `dsh-system-code`'s `client.js`:

- `@xterm/xterm` 6.0.0 — MIT License, Copyright (c) 2017-2019 The xterm.js authors, Copyright (c) 2014-2016 SourceLair Private Company, Copyright (c) 2012-2013 Christopher Jeffrey
- `@xterm/addon-fit` 0.11.0 — MIT License, Copyright (c) 2019 The xterm.js authors

The MIT permission text is the same as the root [LICENSE](./LICENSE).

## DSH Code bundled assets and libraries

Bundled into `dsh-system-code`'s `client.js`:

- `monaco-editor` 0.52.2 — MIT License, Copyright (c) 2016 - present Microsoft Corporation
- `pdfjs-dist` 4.10.38 (PDF.js) — Apache License 2.0, Copyright 2012 Mozilla Foundation
- `marked` 18.4.4 — MIT License, Copyright (c) Christopher Jeffrey and marked contributors
- `dompurify` 3.5.2 — Mozilla Public License 2.0 OR Apache License 2.0, Copyright Dr.-Ing. Mario Heiderich, Cure53 and DOMPurify contributors

The MIT permission text for Monaco Editor and marked is the same as the root
[LICENSE](./LICENSE). PDF.js and the Apache-2.0 option of DOMPurify are
distributed under the Apache License 2.0
(https://www.apache.org/licenses/LICENSE-2.0); the MPL-2.0 option of DOMPurify
is distributed under the Mozilla Public License 2.0
(https://www.mozilla.org/MPL/2.0/). The complete license files ship inside the
respective npm dependency packages used to build these bundles.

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
