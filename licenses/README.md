# Licenses that don't come with an npm package

The `thirdPartyLicenses` plugin in `vite.config.ts` adds these to `third-party-licenses.txt`/`.json`:

- `onnxruntime/` — ONNX Runtime Web (`onnxruntime-web`, MIT), which the living portrait's cut-out
  worker bundles. The npm package ships no LICENSE file, and Vite's license collection doesn't see
  worker bundles. `ThirdPartyNotices.txt` covers the libraries compiled into its WebAssembly, among
  them Eigen under the MPL-2.0 (source: https://gitlab.com/libeigen/eigen). Both files are from the
  ONNX Runtime repository at the tag of the installed version — update them with the package.
- `birefnet/` — the BiRefNet model (MIT), which isn't shipped but downloaded in the browser on the
  first cut-out (see `src/features/living-portrait/cutout/segmentMath.ts`).
