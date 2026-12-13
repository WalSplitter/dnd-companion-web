/** Colour and geometry helpers shared by the token's picture (`tokenRender.ts`) and its frames (`tokenFrames.ts`). */

/** Fallback when a class has no colour of its own: the app's trim gold. */
export const DEFAULT_TOKEN_COLOR = '#c9a227'

type Rgb = [number, number, number]

export function hexToRgb(hex: string): Rgb {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim())
  if (!m) return hexToRgb(DEFAULT_TOKEN_COLOR)
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
}

const css = ([r, g, b]: Rgb, alpha = 1) => (alpha < 1 ? `rgb(${r} ${g} ${b} / ${alpha})` : `rgb(${r} ${g} ${b})`)

/** `hex` mixed towards white (`amount` > 0) or black (`amount` < 0), as `rgb()` — with `alpha`, translucent. */
export function shade(hex: string, amount: number, alpha = 1): string {
  const target = amount >= 0 ? 255 : 0
  const t = Math.min(1, Math.abs(amount))
  return css(hexToRgb(hex).map((c) => Math.round(c + (target - c) * t)) as Rgb, alpha)
}

/** `a` mixed with `b` (`t` = 0 → `a`, 1 → `b`), as `rgb()`. */
export function mix(a: string, b: string, t: number, alpha = 1): string {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return css(ca.map((c, i) => Math.round(c + (cb[i] - c) * t)) as Rgb, alpha)
}

/** `a` mixed with `b`, as `#rrggbb` — for helpers that take a hex colour. */
export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return `#${ca.map((c, i) => Math.round(c + (cb[i] - c) * t).toString(16).padStart(2, '0')).join('')}`
}

/**
 * Geometry of a token `size` pixels wide: the ring between `inner` and `outer`, and how far frames
 * that reach out (flames, rays, thorns) may go before the image's edge. Such a frame gets a smaller
 * ring, to leave its flames room; any other fills the image, but for its drop shadow. A `heavy`
 * (ornate class) frame gets a thicker ring.
 */
export function tokenGeometry(size: number, reachesOut = false, heavy = false) {
  const center = size / 2
  const outer = size * (reachesOut ? (heavy ? 0.41 : 0.4) : 0.47)
  const ring = size * (heavy ? (reachesOut ? 0.078 : 0.09) : reachesOut ? 0.058 : 0.065)
  return { center, outer, ring, inner: outer - ring, reach: size * 0.495 }
}

export type Geometry = ReturnType<typeof tokenGeometry>

export function disc(ctx: CanvasRenderingContext2D, center: number, radius: number) {
  ctx.beginPath()
  ctx.arc(center, center, radius, 0, Math.PI * 2)
}

export function ringPath(ctx: CanvasRenderingContext2D, center: number, outer: number, inner: number) {
  ctx.beginPath()
  ctx.arc(center, center, outer, 0, Math.PI * 2)
  ctx.arc(center, center, inner, 0, Math.PI * 2, true)
}

/** A repeatable "random" number in [0, 1) for `seed` — the same frame looks the same every time. */
export function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** The point at `radius` and `angle` around any point (`x`, `y`). */
export function around(x: number, y: number, radius: number, angle: number): [number, number] {
  return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
}

/** The point at `radius` and `angle` (0 = right, clockwise) around the token's centre. */
export function polar(center: number, radius: number, angle: number): [number, number] {
  return [center + Math.cos(angle) * radius, center + Math.sin(angle) * radius]
}

export const TAU = Math.PI * 2

/** Paints a frame's ring (and whatever reaches out of it) in `color`. */
export type Painter = (ctx: CanvasRenderingContext2D, g: Geometry, color: string, size: number) => void

// ---- Drawing helpers shared by the frames ----

/** Light from the top left: a metallic sweep across the ring. */
export function metal(ctx: CanvasRenderingContext2D, { center, outer }: Geometry, color: string, shine: number) {
  const gradient = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  gradient.addColorStop(0, shade(color, 0.3 + shine * 0.25))
  gradient.addColorStop(0.35, color)
  gradient.addColorStop(0.55, shade(color, -0.45))
  gradient.addColorStop(0.75, shade(color, shine * 0.25))
  gradient.addColorStop(1, shade(color, -0.55))
  return gradient
}

/** Dark edges on both sides of the ring, a fine highlight just inside the outer one. */
export function edges(ctx: CanvasRenderingContext2D, { center, outer, inner }: Geometry, size: number) {
  const line = Math.max(1, size * 0.004)
  ctx.lineWidth = line * 1.5
  ctx.strokeStyle = 'rgb(0 0 0 / 0.65)'
  disc(ctx, center, outer)
  ctx.stroke()
  disc(ctx, center, inner)
  ctx.stroke()
  ctx.lineWidth = line
  ctx.strokeStyle = 'rgb(255 255 255 / 0.3)'
  disc(ctx, center, outer - line * 1.5)
  ctx.stroke()
}

export function fillRing(ctx: CanvasRenderingContext2D, g: Geometry, style: string | CanvasGradient) {
  ringPath(ctx, g.center, g.outer, g.inner)
  ctx.fillStyle = style
  ctx.fill()
}

/** A slice of the ring from angle `a0` to `a1`. */
export function sector(ctx: CanvasRenderingContext2D, { center, outer, inner }: Geometry, a0: number, a1: number) {
  ctx.beginPath()
  ctx.arc(center, center, outer, a0, a1)
  ctx.arc(center, center, inner, a1, a0, true)
  ctx.closePath()
}

/** A four-pointed sparkle. */
export function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
}

/** A cubic curve drawn as a filled stroke that tapers from `width` to a point. */
export function taperedCurve(ctx: CanvasRenderingContext2D, [p0, p1, p2, p3]: [number, number][], width: number) {
  const left: [number, number][] = []
  const right: [number, number][] = []
  const steps = 28
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    const u = 1 - t
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0]
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
    const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
    const length = Math.hypot(dx, dy) || 1
    const w = (width / 2) * (1 - t) ** 1.2
    left.push([x - (dy / length) * w, y + (dx / length) * w])
    right.push([x + (dy / length) * w, y - (dx / length) * w])
  }
  ctx.beginPath()
  ctx.moveTo(...left[0])
  for (const p of left.slice(1)) ctx.lineTo(...p)
  for (const p of right.reverse()) ctx.lineTo(...p)
  ctx.closePath()
  ctx.fill()
}

/** Blackened steel, tinted by the colour, lit from the top left. */
export function darkSteel(ctx: CanvasRenderingContext2D, { center, outer }: Geometry, color: string) {
  const steel = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  steel.addColorStop(0, mix('#9aa0a8', color, 0.18))
  steel.addColorStop(0.3, mix('#4a4e55', color, 0.2))
  steel.addColorStop(0.55, mix('#1c1e22', color, 0.15))
  steel.addColorStop(0.8, mix('#6a7078', color, 0.18))
  steel.addColorStop(1, mix('#141518', color, 0.12))
  return steel
}

/**
 * A blade-like triangle from two base points to a tip, cut along its spine: the half facing the light
 * bright, the other dark — the look of a ground edge.
 */
export function facetedSpike(ctx: CanvasRenderingContext2D, baseL: [number, number], baseR: [number, number], tip: [number, number], light: string, dark: string) {
  const spine: [number, number] = [(baseL[0] + baseR[0]) / 2, (baseL[1] + baseR[1]) / 2]
  ctx.beginPath()
  ctx.moveTo(...baseL)
  ctx.lineTo(...tip)
  ctx.lineTo(...spine)
  ctx.closePath()
  ctx.fillStyle = light
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(...spine)
  ctx.lineTo(...tip)
  ctx.lineTo(...baseR)
  ctx.closePath()
  ctx.fillStyle = dark
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(...baseL)
  ctx.lineTo(...tip)
  ctx.lineTo(...baseR)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.6)'
  ctx.lineWidth = 1
  ctx.stroke()
}

/** Small domed rivets, `count` of them, around the middle of the ring. */
export function rivets(ctx: CanvasRenderingContext2D, { center, inner, ring }: Geometry, color: string, count: number, turn = 0) {
  for (let i = 0; i < count; i++) {
    const [x, y] = polar(center, inner + ring / 2, (i / count) * TAU + turn)
    const r = ring * 0.13
    const dome = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
    dome.addColorStop(0, '#eef0f3')
    dome.addColorStop(0.5, mix('#6a7078', color, 0.2))
    dome.addColorStop(1, '#111214')
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fillStyle = dome
    ctx.fill()
  }
}

/** A fine glowing line of the colour, inlaid along the ring. */
export function inlay(ctx: CanvasRenderingContext2D, { center, inner, ring }: Geometry, color: string, at: number) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.5
  ctx.lineWidth = Math.max(1, ring * 0.07)
  ctx.strokeStyle = shade(color, 0.25)
  disc(ctx, center, inner + ring * at)
  ctx.stroke()
  ctx.restore()
}
