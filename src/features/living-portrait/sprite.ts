/**
 * The cut-out character, brought to life: the portrait's figure (see `cutout/`) standing in the
 * scene, breathing, its lower half — cloak, robe — moving in the wind, and its own glowing parts
 * (a warlock's magic, runes, eyes — found by colour) pulsing and flaring with power. The picture is
 * drawn in horizontal strips, each shifted and stretched a little: a cheap mesh warp that works on
 * any 2D canvas.
 */
import { hexToRgb } from '../token-generator/tokenPaint'
import { makeCanvas } from './cutout/cutout'

type Ctx = CanvasRenderingContext2D

export interface Sprite {
  /** The character, background removed, cropped to them. */
  body: HTMLCanvasElement
  /** Its glowing pixels (and nearby magic outside the body), for the pulse. */
  glow: HTMLCanvasElement
  /** The glow, blurred at half size: the bloom around it. */
  bloom: HTMLCanvasElement
}

export interface SpritePose {
  t: number
  power: number
  cast: number
}

/** The box around the mask's opaque part (alpha > `threshold`), or `null` when it is empty. */
export function maskBounds(rgba: ArrayLike<number>, w: number, h: number, threshold = 40): { x: number; y: number; w: number; h: number } | null {
  let [x0, y0, x1, y1] = [w, h, -1, -1]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] <= threshold) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function hueOf(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max === min) return 0
  const d = max - min
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}

/**
 * Keeps the pixels that glow — bright, saturated, near the accent's hue (any bright, saturated
 * colour for a grey accent) — weighting their alpha by how much they do. In place.
 */
export function keepGlow(rgba: Uint8ClampedArray, accent: string): Uint8ClampedArray {
  const [ar, ag, ab] = hexToRgb(accent)
  const accentSat = (Math.max(ar, ag, ab) - Math.min(ar, ag, ab)) / Math.max(1, Math.max(ar, ag, ab))
  const accentHue = hueOf(ar, ag, ab)
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]]
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const v = max / 255
    const sat = max === 0 ? 0 : (max - min) / max
    let hueMatch = 1
    if (accentSat > 0.2) {
      const d = Math.abs(hueOf(r, g, b) - accentHue)
      hueMatch = 1 - smooth(22, 55, Math.min(d, 360 - d))
    }
    const weight = smooth(0.38, 0.8, v) * smooth(0.22, 0.55, sat) * hueMatch
    rgba[i + 3] = Math.round(rgba[i + 3] * weight)
  }
  return rgba
}

/** Builds the sprite from the picture and its mask (both at work size); `null` for an empty mask. */
export function buildSprite(image: CanvasImageSource, mask: HTMLCanvasElement, accent: string): Sprite | null {
  const { width: w, height: h } = mask
  const mctx = mask.getContext('2d', { willReadFrequently: true })
  if (!mctx) return null
  const box = maskBounds(mctx.getImageData(0, 0, w, h).data, w, h)
  if (!box) return null
  const pad = Math.round(Math.max(w, h) * 0.02)
  const x = Math.max(0, box.x - pad)
  const y = Math.max(0, box.y - pad)
  const cw = Math.min(w, box.x + box.w + pad) - x
  const ch = Math.min(h, box.y + box.h + pad) - y

  const body = makeCanvas(cw, ch)
  const bctx = body.getContext('2d')
  if (!bctx) return null
  bctx.drawImage(image, -x, -y, w, h)
  bctx.globalCompositeOperation = 'destination-in'
  // A slightly soft edge: brush strokes and the model's hard steps don't cut like scissors.
  bctx.filter = `blur(${Math.max(1, Math.round(Math.max(cw, ch) / 600))}px)`
  bctx.drawImage(mask, -x, -y)
  bctx.filter = 'none'

  // The glow: the picture's glowing pixels on and near the body (the mask, widened by a blur).
  const glow = makeCanvas(cw, ch)
  const gctx = glow.getContext('2d', { willReadFrequently: true })
  if (!gctx) return null
  gctx.drawImage(image, -x, -y, w, h)
  gctx.globalCompositeOperation = 'destination-in'
  gctx.filter = `blur(${Math.round(Math.max(cw, ch) * 0.03)}px)`
  gctx.drawImage(mask, -x, -y)
  gctx.drawImage(mask, -x, -y)
  gctx.filter = 'none'
  gctx.globalCompositeOperation = 'source-over'
  const pixels = gctx.getImageData(0, 0, cw, ch)
  keepGlow(pixels.data, accent)
  gctx.putImageData(pixels, 0, 0)

  const bloom = makeCanvas(Math.max(1, Math.round(cw / 2)), Math.max(1, Math.round(ch / 2)))
  const lctx = bloom.getContext('2d')
  if (lctx) {
    lctx.filter = `blur(${Math.max(2, Math.round(Math.max(cw, ch) * 0.012))}px)`
    lctx.drawImage(glow, 0, 0, bloom.width, bloom.height)
    lctx.drawImage(glow, 0, 0, bloom.width, bloom.height)
  }
  return { body, glow, bloom }
}

export interface Strip {
  /** Source row and height, as fractions of the sprite. */
  v0: number
  v1: number
  x: number
  y: number
  w: number
  h: number
}

/**
 * Where each strip of the sprite goes on a `w` × `h` stage at this moment. Standing at the bottom,
 * as tall as fits; breathing stretches the upper body a little, wind and power move the lower part.
 */
export function spriteStrips(spriteW: number, spriteH: number, w: number, h: number, pose: SpritePose): Strip[] {
  const scale = Math.min((h * 0.93) / spriteH, (w * 0.98) / spriteW)
  const dw = spriteW * scale
  const dh = spriteH * scale
  const bottom = h * 0.99
  const cx = w / 2
  const { t, power, cast } = pose
  const breath = Math.sin(t * 1.25) * (0.006 + power * 0.004)
  const wind = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.9 + 1) * 0.25 + power * 0.35
  const n = Math.max(40, Math.min(140, Math.round(dh / 4)))
  const strips: Strip[] = []
  // The move: the figure swells and shudders a little.
  const swell = 1 + cast * 0.025
  const shake = Math.sin(t * 47) * cast * dw * 0.003
  for (let k = 0; k < n; k++) {
    const v0 = k / n
    const v1 = (k + 1) / n
    const v = (v0 + v1) / 2
    const scaleY = (1 + breath * (1 - v)) * swell
    const top = bottom - (1 - v0) * dh * scaleY
    const next = bottom - (1 - v1) * dh * scaleY
    const chest = 1 + breath * 0.8 * Math.exp(-((v - 0.32) ** 2) / 0.02)
    const sway = (wind * 0.011 + Math.sin(t * 2.1 + v * 7) * 0.004 * (1 + power)) * dw * smooth(0.35, 0.92, v)
    const sw = dw * chest * swell
    strips.push({ v0, v1, x: cx - sw / 2 + sway + shake * (1 - v), y: top, w: sw, h: next - top })
  }
  return strips
}

/**
 * Draws each strip with one source row more above and below than it covers: smoothing at a strip's
 * edge then blends with its real neighbours rather than with nothing, so no seam lines show.
 */
function drawStrips(ctx: Ctx, source: HTMLCanvasElement, strips: readonly Strip[]) {
  const sw = source.width
  const sh = source.height
  for (const s of strips) {
    const sy = s.v0 * sh
    const rows = Math.max(1e-3, (s.v1 - s.v0) * sh)
    const k = s.h / rows
    const top = Math.max(0, sy - 1)
    const bottom = Math.min(sh, sy + rows + 1)
    ctx.drawImage(source, 0, top, sw, bottom - top, s.x, s.y - (sy - top) * k, s.w, (bottom - top) * k)
  }
}

/** The body for this moment (for the rim light to work on). */
export function drawSpriteBody(ctx: Ctx, sprite: Sprite, w: number, h: number, pose: SpritePose) {
  const strips = spriteStrips(sprite.body.width, sprite.body.height, w, h, pose)
  // Its shadow on the ground.
  const last = strips[strips.length - 1]
  const g = ctx.createRadialGradient(w / 2, last.y + last.h, 0, w / 2, last.y + last.h, last.w * 0.5)
  g.addColorStop(0, 'rgb(0 0 0 / 0.5)')
  g.addColorStop(1, 'rgb(0 0 0 / 0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(w / 2, last.y + last.h, last.w * 0.5, h * 0.035, 0, 0, Math.PI * 2)
  ctx.fill()
  drawStrips(ctx, sprite.body, strips)
}

/** The glow over the body: pulsing at rest, strong while gathering power, flaring in the move. */
export function drawSpriteGlow(ctx: Ctx, sprite: Sprite, w: number, h: number, pose: SpritePose) {
  const strips = spriteStrips(sprite.body.width, sprite.body.height, w, h, pose)
  const { t, power, cast } = pose
  const pulse = 0.3 + Math.sin(t * 2.3) * 0.15 + Math.sin(t * 5.7 + 1) * 0.07 + power * 0.45 + cast * 0.8
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.max(0, Math.min(1, pulse))
  drawStrips(ctx, sprite.bloom, strips)
  ctx.globalAlpha = Math.max(0, Math.min(1, pulse * 0.7))
  drawStrips(ctx, sprite.glow, strips)
  ctx.restore()
}
