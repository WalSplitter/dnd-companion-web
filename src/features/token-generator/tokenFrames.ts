/**
 * The token's frames: each paints the ring between `inner` and `outer` (see `tokenGeometry`), in the
 * chosen colour, over the already drawn picture. Some reach out past the ring — flames, rays, thorns,
 * frost shards and shadow tendrils — up to `reach`, just inside the image's edge.
 */
import { CLASS_FRAME_STYLES, CLASS_PAINTERS, CLASS_REACHING } from './tokenClassFrames'
import { darkSteel, disc, edges, facetedSpike, fillRing, inlay, metal, mix, mixHex, noise, polar, ringPath, rivets, sector, shade, sparkle, taperedCurve, TAU, tokenGeometry, type Geometry, type Painter } from './tokenPaint'

/** The frames for anyone: plain to heavy metal. */
export const GENERAL_FRAME_STYLES = [
  'gilded',
  'runes',
  'simple',
  'iron',
  'spikes',
  'blades',
  'chains',
  'scales',
  'skulls',
  'horns',
  'obsidian',
  'arcane',
  'thorns',
  'flames',
  'frost',
  'radiant',
  'eldritch',
] as const

export const FRAME_STYLES = [...GENERAL_FRAME_STYLES, ...CLASS_FRAME_STYLES] as const
export type FrameStyle = (typeof FRAME_STYLES)[number]

/** Frames with decoration past the ring — they get a smaller ring (see `tokenGeometry`). */
const REACHING: ReadonlySet<FrameStyle> = new Set<FrameStyle>(['spikes', 'blades', 'horns', 'thorns', 'flames', 'frost', 'radiant', 'eldritch', ...CLASS_REACHING])
export const reachesOut = (frame: FrameStyle) => REACHING.has(frame)

const CLASS_FRAMES: ReadonlySet<FrameStyle> = new Set<FrameStyle>(CLASS_FRAME_STYLES)

/** The ring's geometry for `frame`: smaller with something reaching out, thicker for the ornate class frames. */
export const frameGeometry = (size: number, frame: FrameStyle) => tokenGeometry(size, reachesOut(frame), CLASS_FRAMES.has(frame))

export function isFrameStyle(value: unknown): value is FrameStyle {
  return typeof value === 'string' && (FRAME_STYLES as readonly string[]).includes(value)
}



export function drawFrame(ctx: CanvasRenderingContext2D, g: Geometry, size: number, frame: FrameStyle, color: string) {
  ctx.save()
  PAINTERS[frame](ctx, g, color, size)
  ctx.restore()
  ctx.save()
  edges(ctx, g, size)
  ctx.restore()
}

const gilded: Painter = (ctx, g, color) => {
  fillRing(ctx, g, metal(ctx, g, color, 1))
  // A raised bead along the middle of the ring.
  ctx.lineWidth = g.ring * 0.18
  ctx.strokeStyle = shade(color, 0.45, 0.55)
  disc(ctx, g.center, g.inner + g.ring * 0.5)
  ctx.stroke()
}

const simple: Painter = (ctx, g, color) => fillRing(ctx, g, color)

/** Glowing glyphs on a dark ring: alternating diamonds and strokes. */
const runes: Painter = (ctx, g, color) => {
  fillRing(ctx, g, shade(color, -0.6))
  ctx.globalAlpha = 0.35
  fillRing(ctx, g, metal(ctx, g, color, 0))
  ctx.globalAlpha = 1
  const { center, ring } = g
  const radius = g.inner + ring / 2
  const glyph = ring * 0.32
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.5
  ctx.strokeStyle = ctx.fillStyle = shade(color, 0.55)
  ctx.lineWidth = Math.max(1, ring * 0.09)
  ctx.lineCap = 'round'
  const count = 24
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU - Math.PI / 2
    ctx.save()
    ctx.translate(...polar(center, radius, angle))
    ctx.rotate(angle + Math.PI / 2)
    ctx.beginPath()
    if (i % 3 === 0) {
      ctx.moveTo(0, -glyph)
      ctx.lineTo(glyph * 0.6, 0)
      ctx.lineTo(0, glyph)
      ctx.lineTo(-glyph * 0.6, 0)
      ctx.closePath()
      ctx.fill()
    } else {
      const lean = i % 3 === 1 ? 1 : -1
      ctx.moveTo(-glyph * 0.35 * lean, -glyph)
      ctx.lineTo(glyph * 0.35 * lean, glyph)
      ctx.moveTo(-glyph * 0.5, 0)
      ctx.lineTo(glyph * 0.5, -glyph * 0.3 * lean)
      ctx.stroke()
    }
    ctx.restore()
  }
}

/** Forged steel, tinted by the colour, with plate seams and domed rivets. */
const iron: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring } = g
  const steel = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  steel.addColorStop(0, mix('#dfe3e8', color, 0.15))
  steel.addColorStop(0.3, mix('#8a9099', color, 0.22))
  steel.addColorStop(0.55, mix('#40444b', color, 0.2))
  steel.addColorStop(0.78, mix('#b0b6bf', color, 0.15))
  steel.addColorStop(1, mix('#33363c', color, 0.2))
  fillRing(ctx, g, steel)
  // Bevel: lit on the outside, shadowed on the inside.
  ctx.lineWidth = ring * 0.14
  ctx.strokeStyle = 'rgb(255 255 255 / 0.18)'
  disc(ctx, center, outer - ring * 0.12)
  ctx.stroke()
  ctx.strokeStyle = 'rgb(0 0 0 / 0.35)'
  disc(ctx, center, inner + ring * 0.12)
  ctx.stroke()

  const count = 10
  const mid = inner + ring / 2
  for (let i = 0; i < count; i++) {
    const seam = ((i + 0.5) / count) * TAU
    ctx.beginPath()
    ctx.moveTo(...polar(center, inner, seam))
    ctx.lineTo(...polar(center, outer, seam))
    ctx.lineWidth = Math.max(1, ring * 0.05)
    ctx.strokeStyle = 'rgb(0 0 0 / 0.5)'
    ctx.stroke()

    const [x, y] = polar(center, mid, (i / count) * TAU)
    const r = ring * 0.17
    const dome = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
    dome.addColorStop(0, '#f4f6f8')
    dome.addColorStop(0.45, mix('#8a9099', color, 0.2))
    dome.addColorStop(1, '#25282d')
    ctx.save()
    ctx.shadowColor = 'rgb(0 0 0 / 0.6)'
    ctx.shadowBlur = r * 0.6
    ctx.shadowOffsetY = r * 0.25
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fillStyle = dome
    ctx.fill()
    ctx.restore()
  }
}

/** A summoning circle: two fine glowing rings, a zigzag band between them and eight orbs. */
const arcane: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring } = g
  fillRing(ctx, g, shade(color, -0.82))
  const rA = outer - ring * 0.14
  const rB = inner + ring * 0.14
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.45
  ctx.strokeStyle = shade(color, 0.4)
  ctx.lineWidth = Math.max(1, ring * 0.06)
  disc(ctx, center, rA)
  ctx.stroke()
  disc(ctx, center, rB)
  ctx.stroke()

  ctx.lineWidth = Math.max(1, ring * 0.04)
  ctx.strokeStyle = shade(color, 0.25, 0.85)
  ctx.beginPath()
  const peaks = 48
  for (let i = 0; i <= peaks; i++) {
    const [x, y] = polar(center, i % 2 ? rA - ring * 0.04 : rB + ring * 0.04, (i / peaks) * TAU)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  const mid = inner + ring / 2
  for (let i = 0; i < 8; i++) {
    const [x, y] = polar(center, mid, (i / 8) * TAU - Math.PI / 2)
    ctx.beginPath()
    ctx.arc(x, y, ring * 0.3, 0, TAU)
    ctx.fillStyle = shade(color, -0.85)
    ctx.fill()
    ctx.lineWidth = Math.max(1, ring * 0.06)
    ctx.strokeStyle = shade(color, 0.4)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, ring * 0.12, 0, TAU)
    ctx.fillStyle = shade(color, 0.75)
    ctx.fill()
  }
}

/** A bark ring wound with two vines, leaves and thorns that jut outwards. */
const thorns: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring, reach } = g
  ctx.fillStyle = mix(color, '#24180e', 0.55)
  const count = 26
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + noise(i) * 0.1
    const w = 0.045
    const length = (reach - outer) * (0.55 + noise(i + 50) * 0.45)
    ctx.beginPath()
    ctx.moveTo(...polar(center, outer - ring * 0.1, a - w))
    ctx.quadraticCurveTo(...polar(center, outer + length * 0.45, a - w * 0.1), ...polar(center, outer + length, a + 0.05))
    ctx.lineTo(...polar(center, outer - ring * 0.1, a + w))
    ctx.closePath()
    ctx.fill()
  }

  const bark = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  bark.addColorStop(0, mix(color, '#7a5634', 0.6))
  bark.addColorStop(0.5, mix(color, '#3b2a1a', 0.7))
  bark.addColorStop(1, mix(color, '#24180e', 0.7))
  fillRing(ctx, g, bark)

  const mid = inner + ring / 2
  const waves = 9
  const vineAt = (a: number, phase: number) => mid + Math.sin(a * waves + phase) * ring * 0.27
  ctx.lineWidth = ring * 0.14
  ctx.lineCap = 'round'
  ctx.strokeStyle = mix(color, '#1d3b14', 0.35)
  for (const phase of [0, Math.PI]) {
    ctx.beginPath()
    for (let k = 0; k <= 180; k++) {
      const a = (k / 180) * TAU
      const [x, y] = polar(center, vineAt(a, phase), a)
      if (k === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  const leaves = waves * 2
  for (let k = 0; k < leaves; k++) {
    const phase = k % 2 ? Math.PI : 0
    const a = ((k + 0.5) / leaves) * TAU
    const [x, y] = polar(center, vineAt(a, phase), a)
    const leaf = ctx.createLinearGradient(x - ring * 0.3, y, x + ring * 0.3, y)
    leaf.addColorStop(0, shade(color, 0.3))
    leaf.addColorStop(1, shade(color, -0.25))
    ctx.beginPath()
    ctx.ellipse(x, y, ring * 0.3, ring * 0.12, a + (k % 2 ? 0.7 : -0.7), 0, TAU)
    ctx.fillStyle = leaf
    ctx.fill()
  }
}

/** Two layers of flame tongues licking outwards from an ember ring. */
const flames: Painter = (ctx, g, color, size) => {
  const { center, outer, inner, ring, reach } = g
  const tongues = (count: number, scale: number, turn: number, hot: number) => {
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + turn
      const w = (Math.PI / count) * 1.15
      const length = (reach - outer) * scale * (0.5 + noise(i + turn * 10) * 0.5)
      ctx.moveTo(...polar(center, outer - ring * 0.3, a - w))
      ctx.quadraticCurveTo(...polar(center, outer + length * 0.35, a - w * 0.9), ...polar(center, outer + length, a + w * 0.35))
      ctx.quadraticCurveTo(...polar(center, outer + length * 0.55, a + w * 0.6), ...polar(center, outer - ring * 0.3, a + w))
      ctx.closePath()
    }
    const fire = ctx.createRadialGradient(center, center, inner, center, center, reach)
    fire.addColorStop(0, shade(color, -0.3))
    fire.addColorStop(0.45, mix(color, '#ff9a3c', hot * 0.4))
    fire.addColorStop(0.8, mix(color, '#ffd36b', 0.5 + hot * 0.3))
    fire.addColorStop(1, mix(color, '#fff3c4', 0.8, 0.3))
    ctx.fillStyle = fire
    ctx.fill()
  }
  ctx.shadowColor = color
  ctx.shadowBlur = size * 0.02
  tongues(24, 1, 0, 0)
  tongues(24, 0.6, Math.PI / 24, 1)
  ctx.shadowBlur = 0

  const ember = ctx.createRadialGradient(center, center, inner, center, center, outer)
  ember.addColorStop(0, mix(color, '#ffb347', 0.35))
  ember.addColorStop(0.35, shade(color, -0.55))
  ember.addColorStop(1, shade(color, -0.75))
  fillRing(ctx, g, ember)
  ctx.shadowColor = mix(color, '#ffb347', 0.5)
  ctx.shadowBlur = ring * 0.6
  ctx.lineWidth = ring * 0.1
  ctx.strokeStyle = mix(color, '#ffd36b', 0.55, 0.8)
  disc(ctx, center, inner + ring * 0.08)
  ctx.stroke()
}

/** A faceted ice ring with crystal shards growing outwards, and a few glints. */
const frost: Painter = (ctx, g, color, size) => {
  const { center, outer, ring, reach } = g
  const count = 20
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + noise(i) * 0.12
    const length = (reach - outer) * (0.35 + noise(i + 9) * 0.65)
    const w = 0.04 + noise(i + 3) * 0.02
    const base = polar(center, outer - ring * 0.4, a)
    const tip = polar(center, outer + length, a)
    const shard = ctx.createLinearGradient(...base, ...tip)
    shard.addColorStop(0, shade(color, 0.45, 0.95))
    shard.addColorStop(1, shade(color, 0.9, 0.85))
    ctx.beginPath()
    ctx.moveTo(...base)
    ctx.lineTo(...polar(center, outer + length * 0.4, a - w))
    ctx.lineTo(...tip)
    ctx.lineTo(...polar(center, outer + length * 0.4, a + w))
    ctx.closePath()
    ctx.fillStyle = shard
    ctx.fill()
    ctx.lineWidth = Math.max(1, size * 0.002)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.7)'
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(...base)
    ctx.lineTo(...tip)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.45)'
    ctx.stroke()
  }

  const facets = 28
  for (let i = 0; i < facets; i++) {
    const a0 = (i / facets) * TAU
    const a1 = ((i + 1) / facets) * TAU
    sector(ctx, g, a0, a1)
    ctx.fillStyle = shade(color, i % 2 ? 0.55 : 0.25)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(...polar(center, outer, a0))
    ctx.lineTo(...polar(center, g.inner, a1))
    ctx.lineWidth = Math.max(1, size * 0.002)
    ctx.strokeStyle = 'rgb(255 255 255 / 0.4)'
    ctx.stroke()
  }

  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = '#ffffff'
  ctx.shadowBlur = ring * 0.4
  for (const a of [-2.2, -0.4, 1.3, 2.6]) sparkle(ctx, ...polar(center, outer - ring * 0.35, a), ring * 0.3)
}

/** A gilded ring in a halo of sun rays, set with little stars. */
const radiant: Painter = (ctx, g, color, size) => {
  const { center, outer, inner, ring, reach } = g
  const count = 36
  const rays = ctx.createRadialGradient(center, center, outer - ring, center, center, reach)
  rays.addColorStop(0, mix(color, '#fff6d5', 0.55))
  rays.addColorStop(1, mix(color, '#fffbe8', 0.8, 0))
  ctx.fillStyle = rays
  ctx.shadowColor = mix(color, '#fff6d5', 0.5)
  ctx.shadowBlur = size * 0.015
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU
    const long = i % 2 === 0
    const length = (reach - outer) * (long ? 1 : 0.55)
    const w = long ? 0.05 : 0.035
    ctx.moveTo(...polar(center, outer - ring * 0.2, a - w))
    ctx.lineTo(...polar(center, outer + length, a))
    ctx.lineTo(...polar(center, outer - ring * 0.2, a + w))
    ctx.closePath()
  }
  ctx.fill()
  ctx.shadowBlur = 0

  fillRing(ctx, g, metal(ctx, g, mixHex(color, '#f3d27a', 0.35), 1))
  ctx.fillStyle = '#fffbe8'
  ctx.shadowColor = mix(color, '#fff6d5', 0.6)
  ctx.shadowBlur = ring * 0.5
  const mid = inner + ring / 2
  for (let i = 0; i < 12; i++) sparkle(ctx, ...polar(center, mid, (i / 12) * TAU - Math.PI / 2), ring * (i % 3 === 0 ? 0.34 : 0.2))
}

/** A smoky ring with glowing wisps, and shadow tendrils curling out of it. */
const eldritch: Painter = (ctx, g, color, size) => {
  const { center, outer, inner, ring, reach } = g
  const out = reach - outer
  const count = 9
  ctx.shadowColor = color
  ctx.shadowBlur = size * 0.02
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + noise(i) * 0.3
    const dir = i % 2 ? 1 : -1
    const curve: [number, number][] = [
      polar(center, outer - ring * 0.3, a),
      polar(center, outer + out * 0.95, a + dir * 0.1),
      polar(center, outer + out * 1.05, a + dir * 0.32),
      polar(center, outer + out * 0.3, a + dir * (0.36 + noise(i + 4) * 0.08)),
    ]
    ctx.fillStyle = shade(color, -0.55, 0.9)
    taperedCurve(ctx, curve, ring * 0.55)
    ctx.fillStyle = mix(color, '#ffffff', 0.25)
    taperedCurve(ctx, curve, ring * 0.16)
  }
  ctx.shadowBlur = 0

  const smoke = ctx.createRadialGradient(center, center, inner, center, center, outer)
  smoke.addColorStop(0, shade(color, -0.6))
  smoke.addColorStop(1, shade(color, -0.9))
  fillRing(ctx, g, smoke)

  // Wisps drifting along the ring.
  ctx.save()
  ringPath(ctx, center, outer, inner)
  ctx.clip()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.4
  ctx.lineCap = 'round'
  for (const [waves, phase, alpha] of [
    [5, 0, 0.75],
    [7, 1.7, 0.5],
    [11, 3.1, 0.35],
  ]) {
    ctx.beginPath()
    for (let k = 0; k <= 200; k++) {
      const a = (k / 200) * TAU
      const r = inner + ring / 2 + Math.sin(a * waves + phase) * ring * 0.3
      const [x, y] = polar(center, r, a)
      if (k === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineWidth = ring * 0.07
    ctx.strokeStyle = shade(color, 0.2, alpha)
    ctx.stroke()
  }
  ctx.restore()

  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.5
  ctx.lineWidth = ring * 0.08
  ctx.strokeStyle = shade(color, 0.3, 0.9)
  disc(ctx, center, inner + ring * 0.05)
  ctx.stroke()
}

// ---- The heavy metal ones ----

/** Blackened steel ring bristling with ground spikes, long and short by turns. */
const spikes: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const count = 16
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU - Math.PI / 2
    const long = i % 2 === 0
    const w = (Math.PI / count) * (long ? 0.62 : 0.45)
    const length = (reach - outer) * (long ? 1 : 0.6)
    facetedSpike(
      ctx,
      polar(center, outer - ring * 0.2, a - w),
      polar(center, outer - ring * 0.2, a + w),
      polar(center, outer + length, a),
      mix('#d5d9de', color, 0.12),
      mix('#2a2c31', color, 0.15),
    )
  }
  fillRing(ctx, g, darkSteel(ctx, g, color))
  inlay(ctx, g, color, 0.18)
  rivets(ctx, g, color, count, Math.PI / count - Math.PI / 2)
}

/** A wreath of sword blades with crossguards, a glowing inlay in the ring. */
const blades: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring, reach } = g
  const count = 12
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU - Math.PI / 2
    const w = 0.07
    facetedSpike(
      ctx,
      polar(center, outer, a - w),
      polar(center, outer, a + w),
      polar(center, reach, a),
      mix('#eef1f4', color, 0.08),
      mix('#5d636b', color, 0.12),
    )
    // Crossguard: a short bar across the blade, at the ring.
    ctx.save()
    ctx.translate(...polar(center, outer + ring * 0.05, a))
    ctx.rotate(a)
    const guard = ctx.createLinearGradient(0, -ring * 0.4, 0, ring * 0.4)
    guard.addColorStop(0, shade(color, 0.3))
    guard.addColorStop(1, shade(color, -0.5))
    ctx.fillStyle = guard
    ctx.beginPath()
    ctx.roundRect(-ring * 0.1, -ring * 0.42, ring * 0.2, ring * 0.84, ring * 0.08)
    ctx.fill()
    ctx.restore()
  }
  fillRing(ctx, g, darkSteel(ctx, g, color))
  inlay(ctx, g, color, 0.5)
  ctx.lineWidth = Math.max(1, ring * 0.05)
  ctx.strokeStyle = 'rgb(255 255 255 / 0.15)'
  disc(ctx, center, inner + ring * 0.25)
  ctx.stroke()
  disc(ctx, center, inner + ring * 0.75)
  ctx.stroke()
}

/** Heavy chain links, flat and edge-on by turns, running between two steel rails. */
const chains: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring } = g
  fillRing(ctx, g, shade(color, -0.88))
  ctx.lineWidth = ring * 0.14
  ctx.strokeStyle = darkSteel(ctx, g, color)
  disc(ctx, center, outer - ring * 0.07)
  ctx.stroke()
  disc(ctx, center, inner + ring * 0.07)
  ctx.stroke()

  const mid = inner + ring / 2
  const count = Math.max(12, Math.round((TAU * mid) / (ring * 0.9)))
  const length = ((TAU * mid) / count) * 0.72
  const light = mix('#e3e6ea', color, 0.12)
  const dark = mix('#3a3d43', color, 0.15)
  // Edge-on links first, so the flat ones lie over their ends.
  for (const flat of [false, true]) {
    for (let i = flat ? 0 : 1; i < count; i += 2) {
      const a = (i / count) * TAU
      ctx.save()
      ctx.translate(...polar(center, mid, a))
      ctx.rotate(a + Math.PI / 2)
      ctx.beginPath()
      if (flat) ctx.ellipse(0, 0, length * 0.62, ring * 0.24, 0, 0, TAU)
      else ctx.roundRect(-length * 0.62, -ring * 0.06, length * 1.24, ring * 0.12, ring * 0.06)
      const metalLink = ctx.createLinearGradient(0, -ring * 0.3, 0, ring * 0.3)
      metalLink.addColorStop(0, light)
      metalLink.addColorStop(1, dark)
      ctx.lineWidth = ring * (flat ? 0.11 : 0.09)
      ctx.strokeStyle = 'rgb(0 0 0 / 0.75)'
      ctx.stroke()
      ctx.lineWidth = ring * (flat ? 0.07 : 0.05)
      ctx.strokeStyle = metalLink
      ctx.stroke()
      ctx.restore()
    }
  }
}

/** Overlapping dragon scales in two rows, with a metallic sheen. */
const scales: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring } = g
  fillRing(ctx, g, shade(color, -0.85))
  ctx.save()
  ringPath(ctx, center, outer, inner)
  ctx.clip()
  const rows = [
    { at: 0.78, count: 34, turn: 0 },
    { at: 0.28, count: 30, turn: 0.5 },
  ]
  for (const row of rows) {
    const radius = inner + ring * row.at
    const size = ((TAU * radius) / row.count) * 0.78
    for (let i = 0; i < row.count; i++) {
      const a = ((i + row.turn) / row.count) * TAU
      ctx.save()
      ctx.translate(...polar(center, radius, a))
      // The scale's round edge points inwards, like scales laid from the outside in.
      ctx.rotate(a - Math.PI / 2)
      ctx.beginPath()
      ctx.moveTo(-size * 0.55, -size * 0.2)
      ctx.quadraticCurveTo(-size * 0.6, size * 0.75, 0, size * 0.95)
      ctx.quadraticCurveTo(size * 0.6, size * 0.75, size * 0.55, -size * 0.2)
      ctx.closePath()
      const sheen = ctx.createLinearGradient(-size * 0.5, -size * 0.2, size * 0.4, size * 0.9)
      sheen.addColorStop(0, shade(color, 0.45))
      sheen.addColorStop(0.45, color)
      sheen.addColorStop(1, shade(color, -0.65))
      ctx.fillStyle = sheen
      ctx.fill()
      ctx.lineWidth = Math.max(1, ring * 0.035)
      ctx.strokeStyle = 'rgb(0 0 0 / 0.7)'
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}

/** A ring of bone, set with eight skulls staring out with glowing eyes. */
const skulls: Painter = (ctx, g, color) => {
  const { center, outer, inner, ring } = g
  const bone = ctx.createLinearGradient(center - outer, center - outer, center + outer, center + outer)
  bone.addColorStop(0, '#e9e1cb')
  bone.addColorStop(0.5, mix('#9c907a', color, 0.1))
  bone.addColorStop(1, '#4a4234')
  fillRing(ctx, g, bone)
  // Ribbed texture between the skulls.
  ctx.save()
  ringPath(ctx, center, outer, inner)
  ctx.clip()
  ctx.strokeStyle = 'rgb(40 30 20 / 0.45)'
  ctx.lineWidth = Math.max(1, ring * 0.05)
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU
    ctx.beginPath()
    ctx.moveTo(...polar(center, inner, a))
    ctx.lineTo(...polar(center, outer, a + 0.02))
    ctx.stroke()
  }
  ctx.restore()

  const count = 8
  const s = ring * 0.62
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU - Math.PI / 2
    ctx.save()
    ctx.translate(...polar(center, inner + ring / 2, a))
    // Local "up" (-y) points away from the centre: the skull looks outwards.
    ctx.rotate(a + Math.PI / 2)
    ctx.shadowColor = 'rgb(0 0 0 / 0.7)'
    ctx.shadowBlur = s * 0.25
    const skull = ctx.createLinearGradient(0, -s * 0.6, 0, s * 0.6)
    skull.addColorStop(0, '#f6f0df')
    skull.addColorStop(1, '#a99c80')
    ctx.fillStyle = skull
    ctx.beginPath()
    ctx.ellipse(0, -s * 0.12, s * 0.46, s * 0.42, 0, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(-s * 0.26, s * 0.1, s * 0.52, s * 0.36, s * 0.08)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#17120c'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(side * s * 0.19, -s * 0.06, s * 0.13, s * 0.15, side * 0.25, 0, TAU)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.moveTo(0, s * 0.08)
    ctx.lineTo(-s * 0.06, s * 0.2)
    ctx.lineTo(s * 0.06, s * 0.2)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#17120c'
    ctx.lineWidth = Math.max(1, s * 0.05)
    for (const x of [-0.12, 0, 0.12]) {
      ctx.beginPath()
      ctx.moveTo(x * s, s * 0.3)
      ctx.lineTo(x * s, s * 0.44)
      ctx.stroke()
    }
    // Eyes aglow in the class colour.
    ctx.shadowColor = color
    ctx.shadowBlur = s * 0.35
    ctx.fillStyle = shade(color, 0.35)
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(side * s * 0.19, -s * 0.05, s * 0.05, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }
}

/** Two great horns curving up from a riveted iron ring. */
const horns: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  const up = -Math.PI / 2
  for (const side of [-1, 1]) {
    const curve: [number, number][] = [
      polar(center, outer - ring * 0.4, up + side * 0.95),
      polar(center, outer + out * 1.05, up + side * 1.05),
      polar(center, outer + out * 1.0, up + side * 0.45),
      polar(center, outer + out * 0.55, up + side * 0.12),
    ]
    const hornFill = ctx.createLinearGradient(...curve[0], ...curve[3])
    hornFill.addColorStop(0, mix('#2a2520', color, 0.2))
    hornFill.addColorStop(0.55, mix('#7a6a55', color, 0.15))
    hornFill.addColorStop(1, '#efe6cf')
    ctx.save()
    ctx.shadowColor = 'rgb(0 0 0 / 0.6)'
    ctx.shadowBlur = ring * 0.4
    ctx.fillStyle = hornFill
    taperedCurve(ctx, curve, ring * 1.25)
    ctx.restore()
    ctx.fillStyle = 'rgb(255 255 255 / 0.18)'
    taperedCurve(ctx, curve.map(([x, y]) => [x - side * ring * 0.08, y - ring * 0.06] as [number, number]), ring * 0.35)
  }
  // Smaller spikes along the lower half.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.1 + (i / 8) * Math.PI * 0.8
    const w = 0.07
    facetedSpike(
      ctx,
      polar(center, outer - ring * 0.2, a - w),
      polar(center, outer - ring * 0.2, a + w),
      polar(center, outer + out * 0.45, a),
      mix('#c9cdd3', color, 0.12),
      mix('#26282c', color, 0.15),
    )
  }
  fillRing(ctx, g, darkSteel(ctx, g, color))
  inlay(ctx, g, color, 0.5)
  rivets(ctx, g, color, 12, Math.PI / 12)
}

/** Black volcanic glass in facets, split by cracks glowing like lava. */
const obsidian: Painter = (ctx, g, color, size) => {
  const { center, outer, inner, ring } = g
  const facets = 22
  let a0 = 0
  for (let i = 0; i < facets; i++) {
    const a1 = i === facets - 1 ? TAU : a0 + (TAU / facets) * (0.6 + noise(i) * 0.8)
    sector(ctx, g, a0, Math.min(a1, TAU))
    const glass = ctx.createLinearGradient(...polar(center, outer, a0), ...polar(center, inner, a1))
    glass.addColorStop(0, mix('#3a3a44', color, 0.12 + noise(i + 7) * 0.1))
    glass.addColorStop(1, '#07070a')
    ctx.fillStyle = glass
    ctx.fill()
    a0 = a1
    if (a0 >= TAU) break
  }
  // A glassy highlight on the upper left.
  ctx.save()
  ringPath(ctx, center, outer, inner)
  ctx.clip()
  ctx.lineWidth = ring * 0.12
  ctx.strokeStyle = 'rgb(255 255 255 / 0.22)'
  ctx.beginPath()
  ctx.arc(center, center, outer - ring * 0.22, Math.PI * 1.05, Math.PI * 1.45)
  ctx.stroke()

  const lava = mix(color, '#ff7a1a', 0.45)
  ctx.shadowColor = lava
  ctx.shadowBlur = size * 0.012
  ctx.lineJoin = 'round'
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + noise(i + 30) * 0.2
    ctx.beginPath()
    ctx.moveTo(...polar(center, inner - 1, a))
    const steps = 4
    for (let k = 1; k <= steps; k++) {
      const jitter = (noise(i * 10 + k) - 0.5) * 0.08
      ctx.lineTo(...polar(center, inner + (ring * k) / steps + (k === steps ? 1 : 0), a + jitter))
    }
    ctx.lineWidth = Math.max(1, ring * 0.09)
    ctx.strokeStyle = lava
    ctx.stroke()
    ctx.lineWidth = Math.max(1, ring * 0.035)
    ctx.strokeStyle = mix(color, '#fff1b8', 0.7)
    ctx.stroke()
  }
  ctx.restore()
  // Lava seeping along the inner edge.
  ctx.shadowColor = lava
  ctx.shadowBlur = ring * 0.6
  ctx.lineWidth = ring * 0.08
  ctx.strokeStyle = lava
  disc(ctx, center, inner + ring * 0.05)
  ctx.stroke()
}

const PAINTERS: Record<FrameStyle, Painter> = {
  gilded,
  runes,
  simple,
  iron,
  spikes,
  blades,
  chains,
  scales,
  skulls,
  horns,
  obsidian,
  arcane,
  thorns,
  flames,
  frost,
  radiant,
  eldritch,
  ...CLASS_PAINTERS,
}
