/// <reference lib="webworker" />
/**
 * Cuts the character out of a portrait — in the browser, in this worker so the page stays smooth.
 * The model is BiRefNet lite (MIT, https://github.com/ZhengPeng7/BiRefNet; see `MODEL`), run by ONNX
 * Runtime Web: on the graphics card (WebGPU) where the browser offers it, else — or when the card
 * fails or returns nothing usable — on the CPU (WebAssembly, a few seconds). Each run makes its own
 * session and releases it, and the page ends the worker afterwards: no memory stays taken. It is downloaded once, on the first cut-out,
 * checked against its hash and kept in the browser's Cache Storage. The picture never leaves the
 * device.
 *
 * In: `{ bitmap }` (any size; stretched to the model's 512 × 512). Out: progress messages, then
 * `{ type: 'done', mask }` — 512 × 512 bytes, 0 = background … 255 = character.
 */
import * as ort from 'onnxruntime-web/webgpu'
import { hex, MODEL, MODEL_CACHE, MODEL_CACHE_PREFIX, MODEL_SIZE, normalizePixels, sigmoidMask, usableLogits } from './segmentMath'

declare const self: DedicatedWorkerGlobalScope

type Device = 'webgpu' | 'wasm'
export type SegmentRequest = { bitmap: ImageBitmap }
export type SegmentMessage =
  | { type: 'progress'; phase: 'download'; loaded: number; total: number }
  | { type: 'progress'; phase: 'prepare' | 'run' | 'fallback' }
  | { type: 'done'; mask: Uint8Array; device: Device }
  | { type: 'error'; message: string }

const post = (message: SegmentMessage, transfer: Transferable[] = []) => self.postMessage(message, transfer)

/** Limits worth raising above WebGPU's defaults when the card allows (ONNX Runtime keeps the defaults). */
const RAISED_LIMITS = [
  'maxStorageBuffersPerShaderStage',
  'maxStorageBufferBindingSize',
  'maxBufferSize',
  'maxComputeWorkgroupStorageSize',
  'maxComputeInvocationsPerWorkgroup',
  'maxComputeWorkgroupSizeX',
  'maxComputeWorkgroupSizeY',
  'maxComputeWorkgroupSizeZ',
  'maxComputeWorkgroupsPerDimension',
]

/** A GPU device with the card's own limits, or `null` without WebGPU or half-precision shaders. */
async function gpuDevice(): Promise<GPUDevice | null> {
  try {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter || !adapter.features.has('shader-f16')) return null
    const limits = adapter.limits as unknown as Record<string, number>
    const requiredLimits: Record<string, number> = {}
    for (const name of RAISED_LIMITS) if (typeof limits[name] === 'number') requiredLimits[name] = limits[name]
    return await adapter.requestDevice({ requiredFeatures: ['shader-f16'], requiredLimits })
  } catch {
    return null
  }
}

/** The model's bytes: from the cache, or downloaded (with progress), checked and then cached. */
async function modelBytes(): Promise<Uint8Array> {
  if ('caches' in self) {
    // Earlier models (an older version of this feature) are dead weight.
    const old = (await caches.keys().catch(() => [])).filter((key) => key.startsWith(MODEL_CACHE_PREFIX) && key !== MODEL_CACHE)
    await Promise.all(old.map((key) => caches.delete(key).catch(() => false)))
  }
  const cache = 'caches' in self ? await caches.open(MODEL_CACHE).catch(() => undefined) : undefined
  const hit = await cache?.match(MODEL.url)
  if (hit) return new Uint8Array(await hit.arrayBuffer())
  const response = await fetch(MODEL.url)
  if (!response.ok || !response.body) throw new Error(`Model download failed (${response.status})`)
  const total = Number(response.headers.get('content-length')) || MODEL.bytes
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let loaded = 0
  let reported = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.length
    if (loaded - reported > 1_000_000) {
      reported = loaded
      post({ type: 'progress', phase: 'download', loaded, total })
    }
  }
  const bytes = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== MODEL.sha256) throw new Error('The model file is damaged or has changed (hash mismatch).')
  await cache?.put(MODEL.url, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => undefined)
  return bytes
}

let model: Promise<Uint8Array> | null = null

/** Runs the model once on `device` (`null`: the CPU) and frees the session again. */
async function infer(input: Float32Array, gpu: GPUDevice | null): Promise<Float32Array> {
  model ??= modelBytes()
  model.catch(() => {
    model = null
  })
  const bytes = await model
  post({ type: 'progress', phase: 'prepare' })
  // Single-threaded: GitHub Pages can't send the headers threads need.
  ort.env.wasm.numThreads = 1
  const providers = gpu ? [{ name: 'webgpu', device: gpu } as unknown as ort.InferenceSession.ExecutionProviderConfig] : ['wasm']
  const session = await ort.InferenceSession.create(bytes, { executionProviders: providers, graphOptimizationLevel: 'all' })
  try {
    post({ type: 'progress', phase: 'run' })
    const outputs = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, MODEL_SIZE, MODEL_SIZE]) })
    return Float32Array.from(outputs[session.outputNames[0]].data as Float32Array)
  } finally {
    await session.release().catch(() => undefined)
  }
}

async function segment(bitmap: ImageBitmap) {
  const canvas = new OffscreenCanvas(MODEL_SIZE, MODEL_SIZE)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No 2D canvas in this browser')
  ctx.drawImage(bitmap, 0, 0, MODEL_SIZE, MODEL_SIZE)
  bitmap.close()
  const input = normalizePixels(ctx.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE).data)

  let logits: Float32Array | null = null
  let device: Device = 'wasm'
  const gpu = await gpuDevice()
  if (gpu) {
    try {
      logits = await infer(input, gpu)
      device = 'webgpu'
    } catch {
      logits = null // a limit, a driver, its memory
    }
    gpu.destroy()
    // Half precision on some cards overflows into NaN, or the result comes back empty: the CPU
    // computes the same model reliably — once more there.
    if (!logits || !usableLogits(logits)) {
      post({ type: 'progress', phase: 'fallback' })
      logits = null
    }
  }
  if (!logits) {
    logits = await infer(input, null)
    device = 'wasm'
  }
  const mask = sigmoidMask(logits, MODEL_SIZE * MODEL_SIZE)
  post({ type: 'done', mask, device }, [mask.buffer])
}

self.onmessage = (event: MessageEvent<SegmentRequest>) => {
  segment(event.data.bitmap).catch((error: unknown) => post({ type: 'error', message: error instanceof Error ? error.message : String(error) }))
}
