/**
 * The colours of a portrait, so the scene behind it matches: its overall tone (`base`) and the
 * strongest colour in it (`accent`, e.g. the green glow of a warlock's magic).
 */
export interface Palette {
  base: string
  accent: string
  /** The darker tones' average: the clothes of a figure that stands in shadow. */
  cloth?: string
  /** Skin-coloured pixels' average, when there are enough of them. */
  skin?: string
}

/** Warm, moderately saturated, neither black nor blown out: probably skin. */
function looksLikeSkin(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const sat = max === 0 ? 0 : (max - min) / max
  return r >= 70 && r > g && g > b && r - b >= 20 && sat >= 0.12 && sat <= 0.62 && max <= 245
}

const average = (pixels: [number, number, number, number][]) => {
  const sum = pixels.reduce((acc, [r, g, b]) => [acc[0] + r, acc[1] + g, acc[2] + b], [0, 0, 0])
  return hex(sum[0] / pixels.length, sum[1] / pixels.length, sum[2] / pixels.length)
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

/** Saturation × brightness: how much a pixel "pops". */
function vividness(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  return max === 0 ? 0 : ((max - min) / max) * (max / 255)
}

/**
 * The palette of RGBA pixels: the average of the opaque ones, and the average of the most vivid
 * tenth of them. `fallback` when there is nothing opaque.
 */
export function paletteFromPixels(data: ArrayLike<number>, fallback: Palette): Palette {
  const pixels: [number, number, number, number][] = []
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    pixels.push([r, g, b, vividness(r, g, b)])
  }
  if (pixels.length === 0) return fallback
  const base = average(pixels)
  const luma = ([r, g, b]: [number, number, number, number]) => r * 0.3 + g * 0.59 + b * 0.11
  const cloth = average([...pixels].sort((a, b) => luma(a) - luma(b)).slice(0, Math.max(1, Math.round(pixels.length * 0.4))))
  const skinPixels = pixels.filter(([r, g, b]) => looksLikeSkin(r, g, b))
  const skin = skinPixels.length >= pixels.length * 0.03 ? average(skinPixels) : undefined
  const vivid = [...pixels].sort((a, b) => b[3] - a[3]).slice(0, Math.max(1, Math.round(pixels.length / 10)))
  // A greyscale picture has no accent of its own: keep the class colour then.
  const accent = vivid[0][3] < 0.18 ? fallback.accent : average(vivid)
  return { base, accent, cloth, ...(skin ? { skin } : {}) }
}

/** The palette of a loaded image, sampled small. `fallback` if it can't be read (a tainted canvas). */
export function paletteFromImage(image: HTMLImageElement, fallback: Palette): Palette {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 32
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return fallback
    ctx.drawImage(image, 0, 0, 32, 32)
    return paletteFromPixels(ctx.getImageData(0, 0, 32, 32).data, fallback)
  } catch {
    return fallback
  }
}
