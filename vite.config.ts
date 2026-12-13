import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }
import { ringFiles } from './src/owlbear/rings.ts'

const OWLBEAR_MANIFEST = 'owlbear-manifest.json'

/**
 * The manifest that adds the app to Owlbear Rodeo as an extension (Owlbear: Extensions → Add custom
 * extension → `<app url>/owlbear-manifest.json`). Generated rather than kept in `public/`, so its
 * paths carry the base the app is served under — locally `/`, on GitHub Pages `/<repo>/`.
 */
function owlbearManifest(): Plugin {
  let base = '/'
  const source = () =>
    JSON.stringify(
      {
        name: 'D&D Companion',
        version: pkg.version,
        manifest_version: 1,
        author: 'WalSplitter',
        description: 'Your character sheets from your Obsidian vault, right next to the map.',
        icon: `${base}favicon.svg`,
        action: {
          title: 'D&D Companion',
          // Owlbear's toolbar wants a light, single-colour glyph on a transparent background.
          icon: `${base}owlbear-icon.svg`,
          // Only the remote for the companion, which opens as a popover of its own (see `src/owlbear/panel.ts`).
          popover: `${base}owlbear-action.html`,
          width: 240,
          height: 150,
        },
        // Runs unseen for everyone in the room, also while the companion is closed: keeps combat
        // trackers such as Clash and the companion's live values in step (see `src/owlbear/background.ts`).
        background_url: `${base}owlbear-background.html`,
      },
      null,
      2,
    )
  return {
    name: 'owlbear-manifest',
    configResolved(config) {
      base = config.base
    },
    configureServer(server) {
      server.middlewares.use(`${base}${OWLBEAR_MANIFEST}`, (_req, res) => {
        // Owlbear fetches the manifest from its own origin.
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.setHeader('Content-Type', 'application/json')
        res.end(source())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: OWLBEAR_MANIFEST, source: source() })
    },
  }
}

const RINGS_DIR = 'owlbear-rings'

/**
 * The condition rings drawn on tokens in Owlbear Rodeo (see `src/owlbear/rings.ts`), generated from
 * the same list the app uses rather than kept as files — served under `<base>owlbear-rings/`.
 */
function owlbearRings(): Plugin {
  let base = '/'
  return {
    name: 'owlbear-rings',
    configResolved(config) {
      base = config.base
    },
    configureServer(server) {
      const files = ringFiles()
      server.middlewares.use(`${base}${RINGS_DIR}/`, (req, res, next) => {
        const svg = files[decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0])]
        if (!svg) return next()
        // Owlbear draws them with WebGL, which needs CORS.
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(svg)
      })
    },
    generateBundle() {
      for (const [file, svg] of Object.entries(ringFiles())) this.emitFile({ type: 'asset', fileName: `${RINGS_DIR}/${file}`, source: svg })
    },
  }
}

const LICENSES_JSON = '.vite/licenses.json'
const LICENSES = 'third-party-licenses'

interface LicenseEntry {
  name: string
  version: string
  identifier?: string
  text?: string
}

/** A package's license as Vite's `build.license` records it: SPDX id and the text of its LICENSE file. */
function packageLicense(name: string): LicenseEntry {
  const dir = join('node_modules', name)
  const { version, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f))
  return { name, version, identifier: license, text: file ? readFileSync(join(dir, file), 'utf8').trim() : undefined }
}

/** Packages that stylesheets under `src/` pull in with `@import` (Tailwind, the fonts) — Vite only follows JS imports when it collects licenses. */
function cssImportedPackages(): string[] {
  const names = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) => [...readFileSync(join('src', file), 'utf8').matchAll(/@import\s+['"]((?:@[^/'"]+\/)?[^./'"][^/'"]*)/g)].map((m) => m[1]))
  return [...new Set(names)]
}

/** For the dev server, which bundles nothing: every runtime dependency, direct or not, minus type packages. */
function runtimePackages(): string[] {
  const seen = new Set<string>()
  const visit = (name: string) => {
    if (seen.has(name) || name.startsWith('@types/') || !existsSync(join('node_modules', name, 'package.json'))) return
    seen.add(name)
    const { dependencies = {} } = JSON.parse(readFileSync(join('node_modules', name, 'package.json'), 'utf8'))
    for (const dep of Object.keys(dependencies)) visit(dep)
  }
  for (const name of Object.keys(pkg.dependencies)) visit(name)
  return [...seen]
}

const read = (...path: string[]) => readFileSync(join('licenses', ...path), 'utf8').trim()

/**
 * Licenses from `licenses/` (see its README): ONNX Runtime Web, which only the portrait cut-out's
 * worker bundles (with onnxruntime-common built in) — Vite's collection doesn't see worker bundles,
 * and the packages have no LICENSE file — with the notices of the libraries compiled into its WebAssembly (Eigen under the MPL-2.0
 * among them); and the BiRefNet model, downloaded in the browser rather than shipped.
 */
function extraLicenses(): LicenseEntry[] {
  const ort = JSON.parse(readFileSync(join('node_modules', 'onnxruntime-web', 'package.json'), 'utf8'))
  return [
    {
      name: 'onnxruntime-web',
      version: ort.version,
      identifier: ort.license,
      text: `${read('onnxruntime', 'LICENSE')}

Third-party software compiled into ONNX Runtime's WebAssembly, with its licenses (ThirdPartyNotices.txt
of ONNX Runtime ${ort.version}). Eigen is covered by the Mozilla Public License 2.0; its source code is
available at https://gitlab.com/libeigen/eigen.

${read('onnxruntime', 'ThirdPartyNotices.txt')}`,
    },
    // Bundled into onnxruntime-web's build: same repository, same license.
    { name: 'onnxruntime-common', version: ort.version, identifier: 'MIT', text: read('onnxruntime', 'LICENSE') },
    {
      name: 'BiRefNet lite (AI model)',
      version: 'loaded on demand',
      identifier: 'MIT',
      text: `Not part of the app: downloaded in the browser on the first portrait cut-out — BiRefNet_lite
(https://github.com/ZhengPeng7/BiRefNet), as a 512×512 ONNX export.

${read('birefnet', 'LICENSE')}`,
    },
  ]
}

/** Adds what stylesheets import and `extraLicenses`, and sorts by name. */
function completeLicenses(entries: LicenseEntry[]): LicenseEntry[] {
  for (const name of cssImportedPackages()) if (!entries.some((entry) => entry.name === name)) entries.push(packageLicense(name))
  for (const extra of extraLicenses()) {
    const at = entries.findIndex((entry) => entry.name === extra.name)
    if (at >= 0) entries[at] = extra
    else entries.push(extra)
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name))
}

function licensesText(entries: LicenseEntry[]): string {
  const rule = '-'.repeat(72)
  const sections = entries.map(({ name, version, identifier, text }) => `${rule}\n${name} ${version}${identifier ? ` (${identifier})` : ''}\n${rule}\n\n${text ?? 'No license file.'}\n`)
  return `Third-party software in ${pkg.name} ${pkg.version}

The app bundles the following packages. Their copyright notices and licenses:

${sections.join('\n')}`
}

/**
 * `<base>third-party-licenses.json` (for the app's licenses dialog) and `.txt`: the copyright notices
 * and licenses of every package the build ships, which their licenses (MIT, BSD, OFL) ask to go
 * along with every copy — the minified bundle keeps none of them. Vite collects the JS side
 * (`build.license`); the packages only stylesheets import are added here. The dev server serves
 * every runtime dependency instead, so the dialog works there too.
 */
function thirdPartyLicenses(): Plugin {
  let base = '/'
  return {
    name: 'third-party-licenses',
    configResolved(config) {
      base = config.base
    },
    configureServer(server) {
      // Ahead of the SPA fallback, which would answer with index.html
      server.middlewares.use((req, res, next) => {
        const ext = (req.url ?? '').split('?')[0].match(new RegExp(`^${base}${LICENSES}\\.(json|txt)$`))?.[1]
        if (!ext) return next()
        const entries = completeLicenses(runtimePackages().map(packageLicense))
        res.setHeader('Content-Type', ext === 'json' ? 'application/json' : 'text/plain; charset=utf-8')
        res.end(ext === 'json' ? JSON.stringify(entries) : licensesText(entries))
      })
    },
    generateBundle: {
      // After Vite's license plugin wrote its JSON, before the service worker lists the files
      order: 'post',
      handler(_options, bundle) {
        const asset = bundle[LICENSES_JSON]
        if (asset?.type !== 'asset') this.error(`${LICENSES_JSON} is missing — is build.license set?`)
        delete bundle[LICENSES_JSON]
        const entries = completeLicenses(JSON.parse(typeof asset.source === 'string' ? asset.source : new TextDecoder().decode(asset.source)))
        this.emitFile({ type: 'asset', fileName: `${LICENSES}.json`, source: JSON.stringify(entries) })
        this.emitFile({ type: 'asset', fileName: `${LICENSES}.txt`, source: licensesText(entries) })
      },
    },
  }
}

/**
 * A Content-Security-Policy for the app page, as a `<meta>` (GitHub Pages can't send headers). It
 * keeps scripts to the app's own files — if some vault content ever slipped past the renderer as
 * markup, it couldn't run code or send the GitHub token anywhere but GitHub. Build only: the dev
 * server injects inline scripts (React Refresh). Styles allow inline `style` attributes, which React
 * sets; images may come from anywhere, since portraits are often external URLs. The living
 * portrait's cut-out compiles WebAssembly (ONNX Runtime) and downloads its model from Hugging Face.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.github.com https://*.githubusercontent.com https://huggingface.co https://*.huggingface.co https://*.hf.co",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { filename }) {
        // Owlbear Rodeo's small pages carry inline scripts and only run inside Owlbear
        if (!filename.endsWith('index.html')) return html
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`)
      },
    },
  }
}

/**
 * The app's service worker (`src/pwa/sw.js`), emitted as `<base>sw.js` with the list of files to
 * cache for offline use: everything the build produced plus `public/` — minus what only Owlbear
 * Rodeo loads (it needs a connection anyway) — and a version hash over their contents, so every
 * build that changes a file installs as a new worker.
 */
function serviceWorker(): Plugin {
  let publicDir = ''
  const publicFiles = (): [string, Buffer][] =>
    publicDir
      ? readdirSync(publicDir, { recursive: true, encoding: 'utf8' })
          .filter((file) => statSync(join(publicDir, file)).isFile())
          .map((file) => [relative(publicDir, join(publicDir, file)).replace(/\\/g, '/'), readFileSync(join(publicDir, file))])
      : []
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir
    },
    generateBundle: {
      // After the other plugins emitted their files, so the list is complete.
      order: 'post',
      handler(_options, bundle) {
        const files = new Map<string, string | Uint8Array>(publicFiles())
        for (const [name, item] of Object.entries(bundle)) files.set(name, item.type === 'chunk' ? item.code : item.source)
        // Not the portrait cut-out's model runtime either (WebAssembly, ~30 MB): only loaded on demand.
        const precache = [...files.keys()].filter((name) => !/(^|\/)owlbear|\.map$|\.wasm$|segmentWorker|(^|\/)desktop\.ini$/i.test(name)).sort()
        const hash = createHash('sha256')
        for (const name of precache) hash.update(name).update('\0').update(files.get(name)!)
        const source = readFileSync(new URL('./src/pwa/sw.js', import.meta.url), 'utf8')
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `const PRECACHE = ${JSON.stringify(precache)}
const VERSION = '${hash.digest('hex').slice(0, 12)}'
${source}`,
        })
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), owlbearManifest(), owlbearRings(), thirdPartyLicenses(), contentSecurityPolicy(), serviceWorker()],
  // GitHub Pages serves the app under /<repo>/; the deploy workflow sets BASE_PATH, local builds stay at /
  base: process.env.BASE_PATH ?? '/',
  // The portrait cut-out's worker imports ONNX Runtime, which finds its .wasm via import.meta.url:
  // an ES-module worker, and no pre-bundling (that would move the module away from its .wasm).
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  server: {
    // Owlbear Rodeo loads the toolbar icon as a CSS mask, which needs CORS — Vite only allows
    // localhost origins by default. (GitHub Pages allows every origin.)
    cors: { origin: [/^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/, 'https://www.owlbear.rodeo'] },
  },
  build: {
    // Raw data for `third-party-licenses.json`/`.txt` (see thirdPartyLicenses above)
    license: { fileName: LICENSES_JSON },
    rollupOptions: {
      // The app, and Owlbear Rodeo's pages: the toolbar button's popover, the minimized companion's
      // button and the background page
      input: ['index.html', 'owlbear-action.html', 'owlbear-mini.html', 'owlbear-background.html'],
      output: {
        // Third-party code changes rarely, so keep it in its own cacheable chunk
        manualChunks(id) {
          // Only loaded inside Owlbear Rodeo, so the SDK and its dependencies stay out of the chunk every
          // visitor downloads — and out of the toolbar button's small page, which needs nothing else
          if (/node_modules\/(@owlbear-rodeo|events|immer|js-base64|uuid)\//.test(id)) return 'owlbear'
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
  test: {
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Logic tests (.ts) run in plain Node; only component tests (.tsx) pay for a jsdom environment,
    // which cost over 80% of the run time when every file got one. A .ts test that needs browser
    // APIs opts in with a `// @vitest-environment jsdom` comment.
    projects: [
      { extends: true, test: { name: 'unit', environment: 'node', include: ['src/**/*.test.ts'] } },
      { extends: true, test: { name: 'dom', environment: 'jsdom', include: ['src/**/*.test.tsx'] } },
    ],
  },
})
