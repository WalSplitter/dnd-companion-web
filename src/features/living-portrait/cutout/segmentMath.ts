/**
 * The arithmetic around the cut-out model (see `segmentWorker.ts`), kept apart so it can be tested
 * without a model: which file to load, the input it expects, and turning its output into a mask.
 */

/**
 * BiRefNet lite exported for a 512 × 512 input (MIT, like BiRefNet; huggingface.co/shozebDev/
 * birefnet-lite-512-onnx): a quarter of the 1024 export's memory, so it fits WebAssembly's 4 GB on
 * the CPU and WebGPU's default limits on the graphics card. Half-precision weights, float32 in and
 * out; the same file for both. Pinned to one revision and checked against its hash.
 */
export const MODEL_SIZE = 512

/** Cache Storage name for the model. Not `dnd-companion-…`: the service worker clears those. */
export const MODEL_CACHE = 'portrait-cutout-models-v2'
export const MODEL_CACHE_PREFIX = 'portrait-cutout-models-'

export const MODEL = {
  url: 'https://huggingface.co/shozebDev/birefnet-lite-512-onnx/resolve/a1ef059c89d8982b4b5f801915024d8e2d55ea87/onnx/model_fp16.onnx',
  bytes: 98_451_949,
  sha256: 'cdcc278ab17011c8507c83f368935527a7cde826dec4dff7f3dc6e18474f4a81',
}

/** Hex of a SHA-256 digest. */
export function hex(digest: ArrayBuffer): string {
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

/** RGBA pixels → the model's planar, ImageNet-normalized float input (CHW). */
export function normalizePixels(rgba: ArrayLike<number>): Float32Array {
  const n = Math.floor(rgba.length / 4)
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[c * n + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c]
  }
  return out
}

/** The model's logits → a byte mask (sigmoid × 255). */
export function sigmoidMask(logits: ArrayLike<number>, length: number): Uint8Array {
  const mask = new Uint8Array(length)
  for (let i = 0; i < length; i++) mask[i] = Math.round(255 / (1 + Math.exp(-logits[i])))
  return mask
}

/**
 * Whether the model's logits can be trusted: no NaN (half precision overflowing on a graphics card)
 * and at least a little of the picture taken as the character.
 */
export function usableLogits(logits: ArrayLike<number>): boolean {
  let found = 0
  for (let i = 0; i < logits.length; i++) {
    const v = logits[i]
    if (Number.isNaN(v)) return false
    if (v > 0) found++
  }
  return found > logits.length * 0.002
}

/** Share of a mask's pixels (RGBA, alpha channel) that belong to the character. */
export function maskCoverage(rgba: ArrayLike<number>): number {
  let on = 0
  const n = Math.floor(rgba.length / 4)
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] > 127) on++
  return n ? on / n : 0
}
