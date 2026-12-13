/**
 * The living portrait's cut-out: the character separated from the portrait's background, as a mask
 * the size of the (scaled) picture — white where the character is. Made once by the model in
 * `segmentWorker.ts`, touched up by hand in the cut-out dialog, and kept in IndexedDB per picture
 * (by a fingerprint of its pixels, since portrait URLs are object URLs that change every visit).
 */
import { MODEL_CACHE, MODEL_CACHE_PREFIX, MODEL_SIZE } from './segmentMath'
import type { SegmentMessage } from './segmentWorker'

/** Longest side of the picture the mask and the animation work with. */
export const WORK_SIZE = 1280

export type CutoutProgress = { phase: 'download'; loaded: number; total: number } | { phase: 'prepare' | 'run' | 'fallback' }

export function workSize(image: { naturalWidth: number; naturalHeight: number }): { w: number; h: number } {
  const scale = Math.min(1, WORK_SIZE / Math.max(image.naturalWidth, image.naturalHeight, 1))
  return { w: Math.max(1, Math.round(image.naturalWidth * scale)), h: Math.max(1, Math.round(image.naturalHeight * scale)) }
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

/** FNV-1a over a 16 × 16 grey thumbnail and the size: the same picture gets the same key. */
export function fingerprintPixels(grey: ArrayLike<number>, w: number, h: number): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < grey.length; i++) {
    hash ^= grey[i] >> 3
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `${w}x${h}-${hash.toString(36)}`
}

export function fingerprint(image: HTMLImageElement): string | null {
  try {
    const canvas = makeCanvas(16, 16)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(image, 0, 0, 16, 16)
    const data = ctx.getImageData(0, 0, 16, 16).data
    const grey = new Uint8Array(256)
    for (let i = 0; i < 256; i++) grey[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10
    return fingerprintPixels(grey, image.naturalWidth, image.naturalHeight)
  } catch {
    return null // a tainted (cross-origin) picture can't be read — nor cut out
  }
}

// ── The model, in its worker ─────────────────────────────────────────────────

/** A part of the picture, as fractions of its width and height. */
export interface Crop {
  x: number
  y: number
  w: number
  h: number
}

export const FULL_CROP: Crop = { x: 0, y: 0, w: 1, h: 1 }

/** A crop kept inside the picture and at least a few percent in size. */
export function clampCrop(c: Crop): Crop {
  const w = Math.min(1, Math.max(0.05, c.w))
  const h = Math.min(1, Math.max(0.05, c.h))
  return { x: Math.min(1 - w, Math.max(0, c.x)), y: Math.min(1 - h, Math.max(0, c.y)), w, h }
}

/**
 * Runs the model on the `crop` of `image` (the model wants one main subject: in a collage, the panel
 * with the character) and returns the mask at work size, empty outside the crop. The worker (and
 * model) stay loaded for the next run.
 */
export async function cutOut(image: HTMLImageElement, crop: Crop, onProgress: (p: CutoutProgress) => void): Promise<HTMLCanvasElement> {
  const c = clampCrop(crop)
  const [nw, nh] = [image.naturalWidth, image.naturalHeight]
  const bitmap = await createImageBitmap(image, Math.round(c.x * nw), Math.round(c.y * nh), Math.max(1, Math.round(c.w * nw)), Math.max(1, Math.round(c.h * nh)))
  // A worker per run, ended right after: the model's memory (up to ~2 GB on the CPU path) is
  // given back at once. The model file itself stays cached; see `deleteModel`.
  const worker = new Worker(new URL('./segmentWorker.ts', import.meta.url), { type: 'module' })
  const mask = await new Promise<Uint8Array>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<SegmentMessage>) => {
      const m = event.data
      if (m.type === 'progress') onProgress(m.phase === 'download' ? { phase: 'download', loaded: m.loaded, total: m.total } : { phase: m.phase })
      else if (m.type === 'done') resolve(m.mask)
      else reject(new Error(m.message))
    }
    worker.onerror = (event) => reject(new Error(event.message || 'Worker failed'))
    worker.postMessage({ bitmap }, [bitmap])
  }).finally(() => worker.terminate())
  const square = makeCanvas(MODEL_SIZE, MODEL_SIZE)
  const sctx = square.getContext('2d')
  if (!sctx) throw new Error('No 2D canvas')
  const pixels = sctx.createImageData(MODEL_SIZE, MODEL_SIZE)
  for (let i = 0; i < mask.length; i++) {
    pixels.data[i * 4] = pixels.data[i * 4 + 1] = pixels.data[i * 4 + 2] = 255
    pixels.data[i * 4 + 3] = mask[i]
  }
  sctx.putImageData(pixels, 0, 0)
  const { w: ww, h: wh } = workSize(image)
  const out = makeCanvas(ww, wh)
  out.getContext('2d')?.drawImage(square, c.x * ww, c.y * wh, c.w * ww, c.h * wh)
  return out
}

// ── Storage ──────────────────────────────────────────────────────────────────

const DB_NAME = 'portrait-cutouts'
const STORE = 'masks'

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

let db: Promise<IDBDatabase> | null = null
function openDb(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return db
}

export async function loadMask(key: string): Promise<Blob | undefined> {
  try {
    const d = await openDb()
    return await request<Blob | undefined>(d.transaction(STORE, 'readonly').objectStore(STORE).get(key))
  } catch {
    return undefined
  }
}

export async function saveMask(key: string, mask: HTMLCanvasElement): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => mask.toBlob(resolve, 'image/png'))
  if (!blob) return
  const d = await openDb()
  await request(d.transaction(STORE, 'readwrite').objectStore(STORE).put(blob, key))
}

export async function deleteMask(key: string): Promise<void> {
  const d = await openDb()
  await request(d.transaction(STORE, 'readwrite').objectStore(STORE).delete(key))
}

/** A stored mask as a canvas of work size. */
export async function maskCanvas(blob: Blob, size: { w: number; h: number }): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob)
  const canvas = makeCanvas(size.w, size.h)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, size.w, size.h)
  bitmap.close()
  return canvas
}

// ── The model file ───────────────────────────────────────────────────────────

/** Whether the model is kept in this browser (so the next cut-out needs no download). */
export async function modelCached(): Promise<boolean> {
  try {
    return typeof caches !== 'undefined' && (await caches.has(MODEL_CACHE)) && (await (await caches.open(MODEL_CACHE)).keys()).length > 0
  } catch {
    return false
  }
}

/** Removes the model (every version) from this browser; a later cut-out downloads it again. */
export async function deleteModel(): Promise<void> {
  if (typeof caches === 'undefined') return
  const keys = await caches.keys()
  await Promise.all(keys.filter((key) => key.startsWith(MODEL_CACHE_PREFIX)).map((key) => caches.delete(key)))
}
