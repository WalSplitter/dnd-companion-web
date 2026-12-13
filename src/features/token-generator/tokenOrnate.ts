/**
 * Building blocks of the ornate class frames: a ring in three bands — a bevelled outer rim, a
 * decorated panel and a bevelled inner rim — weathered by rust or patina, with cut gems in metal
 * settings and lozenge clasps at the four cardinal points.
 */
import { around, disc, hexToRgb, noise, polar, ringPath, shade, TAU, type Geometry } from './tokenPaint'

/** Metals the class frames are forged from, as `#rrggbb`. */
export const METAL = {
  gold: '#c9a227',
  bronze: '#a8703f',
  rust: '#7a4a32',
  silver: '#c3c9d2',
  blackIron: '#3d4047',
  brass: '#b8913a',
  copper: '#b87333',
  bone: '#d8cdb0',
  wood: '#6b4423',
} as const

/** The panel band between the rims: from `inner + ring·RIM` to `outer − ring·RIM`. */
export const RIM = 0.24

export function panelRadii({ inner, outer, ring }: Geometry): [number, number] {
  return [inner + ring * RIM, outer - ring * RIM]
}

/** A metallic sweep, lit from the top left, for any `#rrggbb` metal. */
export function metalSweep(ctx: CanvasRenderingContext2D, { center, outer }: Geometry, hex: string, shine = 1) {
  const gradient = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  gradient.addColorStop(0, shade(hex, 0.25 + shine * 0.3))
  gradient.addColorStop(0.3, hex)
  gradient.addColorStop(0.52, shade(hex, -0.5))
  gradient.addColorStop(0.72, shade(hex, shine * 0.2))
  gradient.addColorStop(1, shade(hex, -0.6))
  return gradient
}

/** The annulus between radii `r0` and `r1`, filled with `style`. */
export function band(ctx: CanvasRenderingContext2D, center: number, r0: number, r1: number, style: string | CanvasGradient) {
  ringPath(ctx, center, Math.max(r0, r1), Math.min(r0, r1))
  ctx.fillStyle = style
  ctx.fill()
}

/** A bevelled edge at radius `r`: lit on the top left, shadowed on the bottom right. */
export function bevel(ctx: CanvasRenderingContext2D, { center, outer }: Geometry, r: number, width: number, raised = true) {
  const light = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  const hi = 'rgb(255 255 255 / 0.55)'
  const lo = 'rgb(0 0 0 / 0.6)'
  light.addColorStop(0, raised ? hi : lo)
  light.addColorStop(0.5, 'rgb(0 0 0 / 0)')
  light.addColorStop(1, raised ? lo : hi)
  ctx.lineWidth = width
  ctx.strokeStyle = light
  disc(ctx, center, r)
  ctx.stroke()
}

/** Clips to the ring (or the band between `r0` and `r1`) for the duration of `paint`. */
export function clipped(ctx: CanvasRenderingContext2D, center: number, r0: number, r1: number, paint: () => void) {
  ctx.save()
  ringPath(ctx, center, Math.max(r0, r1), Math.min(r0, r1))
  ctx.clip()
  paint()
  ctx.restore()
}

/**
 * Wear on the metal: specks and blotches in `tones` (translucent colours), scattered over the ring,
 * and a few scratches. `amount` 0–1.
 */
export function weather(ctx: CanvasRenderingContext2D, g: Geometry, amount: number, tones: string[], seed = 0) {
  const { center, outer, inner, ring } = g
  clipped(ctx, center, inner, outer, () => {
    const specks = Math.round(420 * amount)
    for (let i = 0; i < specks; i++) {
      const k = i * 4 + seed * 1000
      const [x, y] = polar(center, inner + noise(k + 1) * ring, noise(k + 2) * TAU)
      ctx.beginPath()
      ctx.arc(x, y, ring * (0.015 + noise(k + 3) ** 3 * 0.11), 0, TAU)
      ctx.fillStyle = tones[i % tones.length]
      ctx.fill()
    }
    ctx.lineWidth = Math.max(0.6, ring * 0.012)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.12)'
    for (let i = 0; i < Math.round(40 * amount); i++) {
      const k = i * 5 + seed * 777 + 50_000
      const a = noise(k) * TAU
      const r = inner + noise(k + 1) * ring
      ctx.beginPath()
      ctx.moveTo(...polar(center, r, a))
      ctx.lineTo(...polar(center, r + (noise(k + 2) - 0.5) * ring * 0.3, a + (noise(k + 3) - 0.5) * 0.06))
      ctx.stroke()
    }
  })
}

/** Rust: orange-brown blotches and dark pits. */
export const RUST = ['rgb(150 70 30 / 0.35)', 'rgb(40 20 10 / 0.35)', 'rgb(190 110 50 / 0.22)']
/** Verdigris: green patina and dark pits. */
export const PATINA = ['rgb(70 140 110 / 0.28)', 'rgb(20 25 20 / 0.35)', 'rgb(120 170 140 / 0.18)']
/** Grime: just darkening. */
export const GRIME = ['rgb(0 0 0 / 0.25)', 'rgb(30 20 10 / 0.2)']

/**
 * The common body of a class frame: the whole ring in `metalHex`, the panel band in `panel`, both
 * rims bevelled, then weathered.
 */
export function ornateBase(
  ctx: CanvasRenderingContext2D,
  g: Geometry,
  { metalHex, panel, wear = 0.5, tones = GRIME }: { metalHex: string; panel: string | CanvasGradient; wear?: number; tones?: string[] },
) {
  const { center, outer, inner, ring } = g
  const [p0, p1] = panelRadii(g)
  band(ctx, center, inner, outer, metalSweep(ctx, g, metalHex))
  band(ctx, center, p0, p1, panel)
  // Rims: raised on the outside of each, a sunken groove where the panel meets them.
  bevel(ctx, g, outer - ring * 0.06, ring * 0.1)
  bevel(ctx, g, inner + ring * 0.06, ring * 0.1)
  bevel(ctx, g, p1 + ring * 0.02, ring * 0.05, false)
  bevel(ctx, g, p0 - ring * 0.02, ring * 0.05, false)
  if (wear > 0) weather(ctx, g, wear, tones)
}

/** A cut gem of `color` in a metal setting, at (`x`, `y`), `r` across its stone. */
export function gem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, settingHex: string = METAL.gold) {
  ctx.save()
  // Setting: a little metal collar.
  const collar = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
  collar.addColorStop(0, shade(settingHex, 0.5))
  collar.addColorStop(0.5, settingHex)
  collar.addColorStop(1, shade(settingHex, -0.6))
  ctx.shadowColor = 'rgb(0 0 0 / 0.6)'
  ctx.shadowBlur = r * 0.5
  ctx.beginPath()
  ctx.arc(x, y, r * 1.32, 0, TAU)
  ctx.fillStyle = collar
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = Math.max(1, r * 0.1)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.55)'
  ctx.stroke()

  // Stone: an octagon with a radial glow and cut facets.
  const corners = Array.from({ length: 8 }, (_, i) => around(x, y, r, (i / 8) * TAU + Math.PI / 8))
  const [cx, cy] = [x, y]
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05)
  body.addColorStop(0, shade(color, 0.6))
  body.addColorStop(0.45, color)
  body.addColorStop(1, shade(color, -0.65))
  ctx.shadowColor = color
  ctx.shadowBlur = r * 0.9
  ctx.beginPath()
  corners.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
  ctx.closePath()
  ctx.fillStyle = body
  ctx.fill()
  ctx.shadowBlur = 0
  // Facets: lines from a smaller "table" to the corners, alternate facets lightened.
  const table = corners.map(([px, py]) => [cx + (px - cx) * 0.5, cy + (py - cy) * 0.5] as [number, number])
  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8
    ctx.beginPath()
    ctx.moveTo(...corners[i])
    ctx.lineTo(...corners[next])
    ctx.lineTo(...table[next])
    ctx.lineTo(...table[i])
    ctx.closePath()
    ctx.fillStyle = i % 2 ? 'rgb(255 255 255 / 0.12)' : 'rgb(0 0 0 / 0.16)'
    ctx.fill()
  }
  ctx.beginPath()
  table.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
  ctx.closePath()
  ctx.fillStyle = shade(color, 0.25, 0.45)
  ctx.fill()
  ctx.lineWidth = Math.max(0.5, r * 0.06)
  ctx.strokeStyle = shade(color, -0.6, 0.8)
  ctx.beginPath()
  corners.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
  ctx.closePath()
  ctx.stroke()
  // Glint.
  ctx.fillStyle = 'rgb(255 255 255 / 0.85)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.32, y - r * 0.36, r * 0.2, r * 0.11, -0.6, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/**
 * A lozenge clasp across the ring at `angle`: a bevelled metal plate that juts a little past both
 * rims, with a gem (or, without `gemColor`, a big rivet) in its middle.
 */
export function clasp(ctx: CanvasRenderingContext2D, g: Geometry, angle: number, metalHex: string, gemColor?: string, scale = 1) {
  const { center, inner, ring } = g
  const mid = inner + ring / 2
  const reach = ring * 0.85 * scale
  const width = ring * 0.62 * scale
  const out = polar(center, mid + reach, angle)
  const inn = polar(center, mid - reach, angle)
  const [mx, my] = polar(center, mid, angle)
  const side = (s: number): [number, number] => [mx + Math.cos(angle + Math.PI / 2) * width * s, my + Math.sin(angle + Math.PI / 2) * width * s]
  const plate = ctx.createLinearGradient(mx - width, my - width, mx + width, my + width)
  plate.addColorStop(0, shade(metalHex, 0.55))
  plate.addColorStop(0.45, metalHex)
  plate.addColorStop(1, shade(metalHex, -0.6))
  ctx.save()
  ctx.shadowColor = 'rgb(0 0 0 / 0.65)'
  ctx.shadowBlur = ring * 0.25
  ctx.shadowOffsetY = ring * 0.06
  ctx.beginPath()
  ctx.moveTo(...out)
  ctx.lineTo(...side(1))
  ctx.lineTo(...inn)
  ctx.lineTo(...side(-1))
  ctx.closePath()
  ctx.fillStyle = plate
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.lineWidth = Math.max(1, ring * 0.04)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.7)'
  ctx.stroke()
  // An inset line inside the plate.
  ctx.beginPath()
  const inset = (p: [number, number]): [number, number] => [mx + (p[0] - mx) * 0.72, my + (p[1] - my) * 0.72]
  ctx.moveTo(...inset(out))
  ctx.lineTo(...inset(side(1)))
  ctx.lineTo(...inset(inn))
  ctx.lineTo(...inset(side(-1)))
  ctx.closePath()
  ctx.strokeStyle = shade(metalHex, 0.45, 0.6)
  ctx.stroke()
  ctx.restore()
  if (gemColor) gem(ctx, mx, my, ring * 0.27 * scale, gemColor, metalHex)
  else boss(ctx, mx, my, ring * 0.2 * scale, metalHex)
}

/** A domed metal boss (a big rivet head). */
export function boss(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, metalHex: string) {
  const dome = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
  dome.addColorStop(0, shade(metalHex, 0.75))
  dome.addColorStop(0.5, metalHex)
  dome.addColorStop(1, shade(metalHex, -0.7))
  ctx.save()
  ctx.shadowColor = 'rgb(0 0 0 / 0.6)'
  ctx.shadowBlur = r * 0.5
  ctx.shadowOffsetY = r * 0.2
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fillStyle = dome
  ctx.fill()
  ctx.restore()
}

/** Clasps at the four cardinal points (top first), each with a gem of `gemColor` (or a boss). */
export function cardinalClasps(ctx: CanvasRenderingContext2D, g: Geometry, metalHex: string, gemColor?: string, skip: number[] = []) {
  for (let i = 0; i < 4; i++) if (!skip.includes(i)) clasp(ctx, g, -Math.PI / 2 + (i * Math.PI) / 2, metalHex, gemColor)
}

/** Small gems between the clasps, on the diagonals. */
export function diagonalGems(ctx: CanvasRenderingContext2D, g: Geometry, gemColor: string, settingHex: string, scale = 1) {
  const { center, inner, ring } = g
  for (let i = 0; i < 4; i++) gem(ctx, ...polar(center, inner + ring / 2, Math.PI / 4 + (i * Math.PI) / 2), ring * 0.17 * scale, gemColor, settingHex)
}

/** The point at `t` along a cubic curve. */
export function bezierPoint([p0, p1, p2, p3]: [number, number][], t: number): [number, number] {
  const u = 1 - t
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}

/** Clips to everything outside radius `r` — for things standing behind the portrait (swords, a bow). */
export function outside(ctx: CanvasRenderingContext2D, center: number, r: number, size: number, paint: () => void) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, size, size)
  ctx.arc(center, center, r, 0, TAU, true)
  ctx.clip()
  paint()
  ctx.restore()
}

/** `hex` as a translucent `rgb()`. */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgb(${r} ${g} ${b} / ${a})`
}

