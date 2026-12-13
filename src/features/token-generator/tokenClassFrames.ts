/**
 * Ornate frames, one per class: a heavy ring in three bands (see `tokenOrnate.ts`) with the class's
 * own motif — a paladin's wings, a druid's antlers, a warlock's pact eye … The gems take the chosen
 * colour, so the class colour by default.
 */
import {
  alpha,
  bevel,
  bezierPoint,
  boss,
  cardinalClasps,
  clasp,
  clipped,
  diagonalGems,
  gem,
  GRIME,
  METAL,
  metalSweep,
  ornateBase,
  outside,
  panelRadii,
  PATINA,
  RUST,
} from './tokenOrnate'
import { around, disc, facetedSpike, mix, mixHex, noise, polar, shade, sparkle, taperedCurve, TAU, type Geometry, type Painter } from './tokenPaint'

export const CLASS_FRAME_STYLES = [
  'oath',
  'halo',
  'swords',
  'fangs',
  'daggers',
  'hunter',
  'antlers',
  'mala',
  'astrolabe',
  'pact',
  'storm',
  'melody',
  'gears',
  'compass',
] as const
export type ClassFrameStyle = (typeof CLASS_FRAME_STYLES)[number]

/** Class frames with something past the ring — wings, swords, antlers … (all but the mala). */
export const CLASS_REACHING: ReadonlySet<ClassFrameStyle> = new Set(CLASS_FRAME_STYLES.filter((f) => f !== 'mala'))

const UP = -Math.PI / 2

// ---- Paladin: gilded oath ring, crosses in the panel, wings spread from its upper sides ----
const oath: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  for (const side of [-1, 1]) {
    for (let k = 6; k >= 0; k--) {
      const a = UP + side * (0.5 + k * 0.2)
      const f = 1 - k * 0.07
      const curve: [number, number][] = [
        polar(center, outer - ring * 0.3, a),
        polar(center, outer + out * 0.5 * f, a - side * 0.04),
        polar(center, outer + out * 0.85 * f, a - side * 0.1),
        polar(center, outer + out * f, a - side * 0.18),
      ]
      ctx.fillStyle = shade(color, -0.55, 0.9)
      taperedCurve(ctx, curve, ring * 0.62)
      ctx.fillStyle = mix('#ffffff', color, 0.18)
      taperedCurve(ctx, curve, ring * 0.46)
    }
  }
  ornateBase(ctx, g, { metalHex: METAL.gold, panel: shade(color, -0.62), wear: 0.25 })
  const [p0, p1] = panelRadii(g)
  const mid = (p0 + p1) / 2
  const arm = (p1 - p0) * 0.32
  ctx.fillStyle = mix('#fff6d5', METAL.gold, 0.3)
  for (let i = 0; i < 16; i++) {
    if (i % 4 === 0) continue
    const [x, y] = polar(center, mid, (i / 16) * TAU + UP)
    ctx.fillRect(x - arm * 0.18, y - arm, arm * 0.36, arm * 2)
    ctx.fillRect(x - arm * 0.7, y - arm * 0.45, arm * 1.4, arm * 0.36)
  }
  cardinalClasps(ctx, g, METAL.gold, color)
}

// ---- Cleric: white-gold ring in a halo of light, sun rays engraved in the panel ----
const halo: Painter = (ctx, g, color, size) => {
  const { center, outer, ring, reach } = g
  // Light only around the ring — the portrait itself stays as it is.
  outside(ctx, center, outer - ring * 0.1, size, () => {
    const glow = ctx.createRadialGradient(center, center, outer, center, center, reach)
    glow.addColorStop(0, mix(color, '#fff6d5', 0.6, 0.9))
    glow.addColorStop(1, mix(color, '#fff6d5', 0.8, 0))
    ctx.fillStyle = glow
    ctx.beginPath()
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU
      const length = (reach - outer) * (i % 2 ? 0.55 : 1)
      ctx.moveTo(...polar(center, outer - ring * 0.2, a - 0.035))
      ctx.lineTo(...polar(center, outer + length, a))
      ctx.lineTo(...polar(center, outer - ring * 0.2, a + 0.035))
    }
    ctx.fill()
    ctx.globalAlpha = 0.45
    disc(ctx, center, reach)
    ctx.fill()
  })

  const ivory = mixHex(METAL.silver, '#fff3cf', 0.5)
  ornateBase(ctx, g, { metalHex: ivory, panel: mix(color, '#f6e7b0', 0.55), wear: 0.15 })
  const [p0, p1] = panelRadii(g)
  clipped(ctx, center, p0, p1, () => {
    ctx.strokeStyle = shade(METAL.gold, -0.2, 0.7)
    ctx.lineWidth = Math.max(1, size * 0.0025)
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU
      ctx.beginPath()
      ctx.moveTo(...polar(center, p0, a))
      ctx.lineTo(...polar(center, i % 2 ? (p0 + p1) / 2 : p1, a))
      ctx.stroke()
    }
  })
  cardinalClasps(ctx, g, METAL.gold, shade(color, 0.35))
  diagonalGems(ctx, g, shade(color, 0.5), METAL.gold)
}

/** A sword lying behind the token: hilt past the ring at `angle`, blade across to the far side. */
function sword(ctx: CanvasRenderingContext2D, g: Geometry, size: number, angle: number, color: string, length: number, bladeWidth: number) {
  const { center, outer, ring, reach } = g
  const guardAt = outer + (reach - outer) * 0.12
  const [gx, gy] = polar(center, guardAt, angle)
  const nx = Math.cos(angle + Math.PI / 2)
  const ny = Math.sin(angle + Math.PI / 2)
  outside(ctx, center, outer - ring * 0.3, size, () => {
    facetedSpike(
      ctx,
      [gx + nx * bladeWidth, gy + ny * bladeWidth],
      [gx - nx * bladeWidth, gy - ny * bladeWidth],
      polar(center, length, angle + Math.PI),
      mixHex('#eef1f4', color, 0.06),
      mixHex('#5d636b', color, 0.1),
    )
  })
  // Grip, wrapped in leather, and the pommel.
  const gripEnd = polar(center, guardAt + ring * 1.25, angle)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineWidth = bladeWidth * 1.1
  ctx.strokeStyle = '#3b2616'
  ctx.beginPath()
  ctx.moveTo(gx, gy)
  ctx.lineTo(...gripEnd)
  ctx.stroke()
  ctx.lineWidth = Math.max(1, bladeWidth * 0.18)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.5)'
  for (let k = 1; k < 6; k++) {
    const [x, y] = polar(center, guardAt + (ring * 1.25 * k) / 6, angle)
    ctx.beginPath()
    ctx.moveTo(x + nx * bladeWidth * 0.55, y + ny * bladeWidth * 0.55)
    ctx.lineTo(x - nx * bladeWidth * 0.55, y - ny * bladeWidth * 0.55)
    ctx.stroke()
  }
  ctx.restore()
  boss(ctx, ...polar(center, guardAt + ring * 1.4, angle), bladeWidth * 0.9, METAL.gold)
  // Crossguard.
  ctx.save()
  ctx.translate(gx, gy)
  ctx.rotate(angle)
  const bar = ctx.createLinearGradient(0, -ring, 0, ring)
  bar.addColorStop(0, shade(METAL.gold, 0.5))
  bar.addColorStop(1, shade(METAL.gold, -0.55))
  ctx.fillStyle = bar
  ctx.shadowColor = 'rgb(0 0 0 / 0.6)'
  ctx.shadowBlur = ring * 0.2
  ctx.beginPath()
  ctx.roundRect(-bladeWidth * 0.6, -ring * 0.95, bladeWidth * 1.2, ring * 1.9, bladeWidth * 0.4)
  ctx.fill()
  ctx.restore()
}

// ---- Fighter: weathered bronze ring with rivets, two longswords crossed behind it ----
const swords: Painter = (ctx, g, color, size) => {
  const { center, ring } = g
  sword(ctx, g, size, (Math.PI * 3) / 4, color, size * 0.62, ring * 0.26)
  sword(ctx, g, size, Math.PI / 4, color, size * 0.62, ring * 0.26)
  ornateBase(ctx, g, { metalHex: METAL.bronze, panel: metalSweep(ctx, g, METAL.blackIron, 0.4), wear: 0.7, tones: RUST })
  const [p0, p1] = panelRadii(g)
  for (let i = 0; i < 24; i++) if (i % 6) boss(ctx, ...polar(center, (p0 + p1) / 2, (i / 24) * TAU + UP), ring * 0.09, METAL.bronze)
  cardinalClasps(ctx, g, METAL.bronze, color)
}

// ---- Barbarian: rusted iron and fur, a necklace of fangs all around ----
const fangs: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const count = 22
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + noise(i) * 0.05
    const length = (reach - outer) * (0.55 + noise(i + 11) * 0.45)
    const w = 0.07
    const bend = (i % 2 ? 1 : -1) * 0.06
    const toothFill = ctx.createLinearGradient(...polar(center, outer, a), ...polar(center, outer + length, a))
    toothFill.addColorStop(0, '#9c8a68')
    toothFill.addColorStop(0.4, '#efe6cf')
    toothFill.addColorStop(1, '#fffaf0')
    ctx.beginPath()
    ctx.moveTo(...polar(center, outer - ring * 0.3, a - w))
    ctx.quadraticCurveTo(...polar(center, outer + length * 0.6, a - w * 0.6 + bend), ...polar(center, outer + length, a + bend * 1.8))
    ctx.quadraticCurveTo(...polar(center, outer + length * 0.5, a + w * 0.5 + bend), ...polar(center, outer - ring * 0.3, a + w))
    ctx.closePath()
    ctx.fillStyle = toothFill
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgb(40 25 10 / 0.7)'
    ctx.stroke()
  }
  const [p0, p1] = panelRadii(g)
  ornateBase(ctx, g, { metalHex: METAL.rust, panel: mix('#4a3020', color, 0.12), wear: 0.85, tones: RUST })
  // Fur: short strands in browns across the panel.
  clipped(ctx, center, p0, p1, () => {
    ctx.lineCap = 'round'
    for (let i = 0; i < 520; i++) {
      const a = noise(i * 3) * TAU
      const r = p0 + noise(i * 3 + 1) * (p1 - p0)
      const lean = (noise(i * 3 + 2) - 0.5) * 0.9
      ctx.beginPath()
      ctx.moveTo(...polar(center, r, a))
      ctx.lineTo(...polar(center, r + (p1 - p0) * 0.35, a + lean * 0.03))
      ctx.lineWidth = Math.max(0.8, ring * 0.03)
      ctx.strokeStyle = ['#2a1a0e', '#6b4a2e', '#8c6a44', '#3e2a1a'][i % 4]
      ctx.stroke()
    }
    // War paint: three slashes of the colour.
    ctx.lineWidth = ring * 0.09
    ctx.strokeStyle = alpha(color, 0.8)
    for (const a of [-2.3, -2.15, -2.0]) {
      ctx.beginPath()
      ctx.moveTo(...polar(center, p0, a))
      ctx.lineTo(...polar(center, p1, a + 0.05))
      ctx.stroke()
    }
  })
  cardinalClasps(ctx, g, METAL.blackIron)
}

/** A dagger plunged into the ring from outside at `angle`: blade into the ring, hilt sticking out. */
function plungedDagger(ctx: CanvasRenderingContext2D, g: Geometry, angle: number, color: string) {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  const guardAt = outer + out * 0.3
  const [gx, gy] = polar(center, guardAt, angle)
  const nx = Math.cos(angle + Math.PI / 2)
  const ny = Math.sin(angle + Math.PI / 2)
  const w = ring * 0.18
  facetedSpike(ctx, [gx + nx * w, gy + ny * w], [gx - nx * w, gy - ny * w], polar(center, outer - ring * 0.6, angle), '#e9ecf0', '#5a6068')
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineWidth = w * 1.3
  ctx.strokeStyle = '#1e1612'
  ctx.beginPath()
  ctx.moveTo(gx, gy)
  ctx.lineTo(...polar(center, reach - ring * 0.35, angle))
  ctx.stroke()
  ctx.restore()
  boss(ctx, ...polar(center, reach - ring * 0.3, angle), w * 0.85, METAL.silver)
  ctx.save()
  ctx.translate(gx, gy)
  ctx.rotate(angle)
  ctx.fillStyle = shade(color, -0.2)
  ctx.beginPath()
  ctx.roundRect(-w * 0.45, -ring * 0.6, w * 0.9, ring * 1.2, w * 0.4)
  ctx.fill()
  ctx.restore()
}

// ---- Rogue: stitched black leather with coin studs, daggers plunged into it ----
const daggers: Painter = (ctx, g, color) => {
  const { center, ring } = g
  for (const a of [-2.35, -0.35, 2.0]) plungedDagger(ctx, g, a, color)
  const leather = mixHex('#2a221e', color, 0.12)
  ornateBase(ctx, g, { metalHex: METAL.blackIron, panel: metalSweep(ctx, g, leather, 0.2), wear: 0.4 })
  const [p0, p1] = panelRadii(g)
  ctx.save()
  ctx.setLineDash([ring * 0.14, ring * 0.1])
  ctx.lineWidth = Math.max(1, ring * 0.04)
  ctx.strokeStyle = 'rgb(220 210 190 / 0.55)'
  disc(ctx, center, p0 + ring * 0.08)
  ctx.stroke()
  disc(ctx, center, p1 - ring * 0.08)
  ctx.stroke()
  ctx.restore()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8
    boss(ctx, ...polar(center, (p0 + p1) / 2, a), ring * 0.13, METAL.gold)
  }
  cardinalClasps(ctx, g, METAL.blackIron, color)
}

// ---- Ranger: braided leather on wood, arrows fletched in the colour ----
const hunter: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  // Arrows at the top right, heads hidden in the ring.
  for (const a of [-1.0, -0.78, -0.56]) {
    const tail = polar(center, reach - ring * 0.1, a)
    ctx.lineWidth = Math.max(1, ring * 0.07)
    ctx.strokeStyle = '#8a6a44'
    ctx.beginPath()
    ctx.moveTo(...polar(center, outer - ring * 0.5, a))
    ctx.lineTo(...tail)
    ctx.stroke()
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(...polar(center, reach - ring * 0.15, a))
      ctx.lineTo(...polar(center, reach - ring * 0.05, a + side * 0.05))
      ctx.lineTo(...polar(center, reach - ring * 0.75, a + side * 0.035))
      ctx.lineTo(...polar(center, reach - ring * 0.7, a))
      ctx.closePath()
      ctx.fillStyle = side < 0 ? shade(color, 0.2) : shade(color, -0.25)
      ctx.fill()
    }
  }
  ornateBase(ctx, g, { metalHex: METAL.wood, panel: mix('#5a3b22', color, 0.1), wear: 0.3 })
  const [p0, p1] = panelRadii(g)
  clipped(ctx, center, p0, p1, () => {
    ctx.lineWidth = Math.max(1, ring * 0.06)
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU
      ctx.strokeStyle = i % 2 ? 'rgb(30 18 8 / 0.6)' : 'rgb(200 160 110 / 0.35)'
      ctx.beginPath()
      ctx.moveTo(...polar(center, p0, a))
      ctx.lineTo(...polar(center, (p0 + p1) / 2, a + (i % 2 ? 0.04 : -0.04)))
      ctx.lineTo(...polar(center, p1, a))
      ctx.stroke()
    }
  })
  cardinalClasps(ctx, g, METAL.bronze, color)
}

// ---- Druid: mossy wood ring with moon phases, antlers rising from the top ----
const antlers: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  const bone = (from: [number, number], to: [number, number]) => {
    const fill = ctx.createLinearGradient(...from, ...to)
    fill.addColorStop(0, '#6b543a')
    fill.addColorStop(1, '#f1e8d2')
    return fill
  }
  for (const side of [-1, 1]) {
    const beam: [number, number][] = [
      polar(center, outer - ring * 0.4, UP + side * 0.42),
      polar(center, outer + out * 0.9, UP + side * 0.62),
      polar(center, outer + out * 1.05, UP + side * 0.4),
      polar(center, reach, UP + side * 0.16),
    ]
    ctx.save()
    ctx.shadowColor = 'rgb(0 0 0 / 0.5)'
    ctx.shadowBlur = ring * 0.3
    ctx.fillStyle = bone(beam[0], beam[3])
    taperedCurve(ctx, beam, ring * 0.7)
    for (const [t, turn] of [
      [0.35, 0.95],
      [0.55, 0.62],
      [0.72, 0.3],
    ]) {
      const from = bezierPoint(beam, t)
      const dx = from[0] - center
      const dy = from[1] - center
      const r = Math.hypot(dx, dy)
      const a = Math.atan2(dy, dx)
      const tip = polar(center, Math.min(reach, r + out * 0.55), UP + side * turn)
      const tine: [number, number][] = [from, polar(center, r + out * 0.2, a), polar(center, r + out * 0.4, (a + UP + side * turn) / 2), tip]
      ctx.fillStyle = bone(from, tip)
      taperedCurve(ctx, tine, ring * 0.32)
    }
    ctx.restore()
  }
  ornateBase(ctx, g, { metalHex: METAL.wood, panel: mix('#2d3a1c', color, 0.25), wear: 0.6, tones: PATINA })
  const [p0, p1] = panelRadii(g)
  const mid = (p0 + p1) / 2
  // Leaves in the panel.
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU
    const [x, y] = polar(center, mid, a)
    ctx.beginPath()
    ctx.ellipse(x, y, (p1 - p0) * 0.42, (p1 - p0) * 0.17, a + (i % 2 ? 0.9 : -0.9), 0, TAU)
    ctx.fillStyle = i % 2 ? shade(color, 0.15) : shade(color, -0.3)
    ctx.fill()
  }
  // Moon phases along the bottom.
  const moonR = (p1 - p0) * 0.34
  ;[-0.5, -0.25, 0, 0.25, 0.5].forEach((offset, i) => {
    const [x, y] = polar(center, mid, Math.PI / 2 + offset)
    ctx.beginPath()
    ctx.arc(x, y, moonR, 0, TAU)
    ctx.fillStyle = '#f2ecd6'
    ctx.shadowColor = '#fff7d6'
    ctx.shadowBlur = moonR
    ctx.fill()
    ctx.shadowBlur = 0
    if (i !== 2) {
      ctx.beginPath()
      ctx.arc(x + (i < 2 ? -1 : 1) * moonR * (i % 2 ? 0.9 : 0.45), y, moonR, 0, TAU)
      ctx.fillStyle = mix('#2d3a1c', color, 0.25)
      ctx.fill()
    }
  })
  cardinalClasps(ctx, g, METAL.bronze, color, [2])
}

// ---- Monk: lacquered ring threaded with wooden prayer beads, jade at the cardinal points ----
const mala: Painter = (ctx, g, color) => {
  const { center, ring } = g
  ornateBase(ctx, g, { metalHex: mixHex('#5a1e16', color, 0.2), panel: '#1a0f0c', wear: 0.2 })
  const [p0, p1] = panelRadii(g)
  const mid = (p0 + p1) / 2
  ctx.lineWidth = Math.max(1, ring * 0.04)
  ctx.strokeStyle = '#c9a227'
  disc(ctx, center, mid)
  ctx.stroke()
  const r = (p1 - p0) * 0.5
  const count = Math.floor((TAU * mid) / (r * 2.15))
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + UP
    const big = i % Math.round(count / 4) === 0
    const [x, y] = polar(center, mid, a)
    if (big) {
      gem(ctx, x, y, r * 1.05, color, METAL.gold)
      continue
    }
    const bead = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
    bead.addColorStop(0, '#e2b07a')
    bead.addColorStop(0.5, '#8a5a30')
    bead.addColorStop(1, '#2c1a0c')
    ctx.beginPath()
    ctx.arc(x, y, r * 0.95, 0, TAU)
    ctx.fillStyle = bead
    ctx.fill()
  }
}

// ---- Wizard: a brass astrolabe — degree ticks, a starry panel, planets on an outer orbit ----
const astrolabe: Painter = (ctx, g, color, size) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  const orbit = outer + out * 0.55
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.3
  ctx.lineWidth = Math.max(1, size * 0.003)
  ctx.strokeStyle = shade(color, 0.3, 0.8)
  disc(ctx, center, orbit)
  ctx.stroke()
  ctx.restore()
  const planets: [number, number, string][] = [
    [-2.5, 0.32, '#d98c4a'],
    [-0.45, 0.42, shade(color, 0.2)],
    [1.6, 0.26, '#9ec6e0'],
  ]
  for (const [a, rel, tone] of planets) {
    const [x, y] = polar(center, orbit, a)
    const r = out * rel
    const body = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r)
    body.addColorStop(0, '#ffffff')
    body.addColorStop(0.3, tone)
    body.addColorStop(1, '#0b0b14')
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fillStyle = body
    ctx.fill()
  }
  const [sx, sy] = polar(center, orbit, -0.45)
  ctx.lineWidth = Math.max(1, out * 0.06)
  ctx.strokeStyle = shade(color, 0.5, 0.85)
  ctx.beginPath()
  ctx.ellipse(sx, sy, out * 0.7, out * 0.18, -0.35, 0, TAU)
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 14; i++) sparkle(ctx, ...polar(center, outer + out * (0.2 + noise(i) * 0.75), noise(i + 40) * TAU), out * (0.05 + noise(i + 7) * 0.06))

  ornateBase(ctx, g, { metalHex: METAL.brass, panel: shade(color, -0.85), wear: 0.35, tones: PATINA })
  const [p0, p1] = panelRadii(g)
  clipped(ctx, center, p0, p1, () => {
    ctx.strokeStyle = 'rgb(240 220 160 / 0.75)'
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU
      const long = i % 10 === 0
      ctx.lineWidth = Math.max(0.7, ring * (long ? 0.035 : 0.018))
      ctx.beginPath()
      ctx.moveTo(...polar(center, p1, a))
      ctx.lineTo(...polar(center, p1 - (p1 - p0) * (long ? 0.45 : i % 5 === 0 ? 0.3 : 0.18), a))
      ctx.stroke()
    }
    ctx.fillStyle = 'rgb(255 255 255 / 0.8)'
    for (let i = 0; i < 40; i++) {
      const [x, y] = polar(center, p0 + (p1 - p0) * (0.15 + noise(i + 90) * 0.3), noise(i + 120) * TAU)
      ctx.beginPath()
      ctx.arc(x, y, ring * 0.02 * (1 + noise(i) * 1.5), 0, TAU)
      ctx.fill()
    }
  })
  cardinalClasps(ctx, g, METAL.brass, color)
}

// ---- Warlock: black iron gone green, glowing sigils, tentacles below and the patron's eye on top ----
const pact: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.4
  for (const [base, dir] of [
    [Math.PI / 2 - 0.9, -1],
    [Math.PI / 2 - 0.3, 1],
    [Math.PI / 2 + 0.3, -1],
    [Math.PI / 2 + 0.9, 1],
    [Math.PI + 0.35, 1],
    [-0.35, -1],
  ] as const) {
    const curve: [number, number][] = [
      polar(center, outer - ring * 0.3, base),
      polar(center, outer + out * 1.0, base + dir * 0.12),
      polar(center, outer + out * 1.05, base + dir * 0.38),
      polar(center, outer + out * 0.45, base + dir * 0.42),
    ]
    ctx.fillStyle = mix('#1a1022', color, 0.25)
    taperedCurve(ctx, curve, ring * 0.7)
    ctx.shadowBlur = 0
    ctx.fillStyle = shade(color, 0.3, 0.8)
    for (let k = 1; k < 6; k++) {
      const [x, y] = bezierPoint(curve, k / 7)
      ctx.beginPath()
      ctx.arc(x, y, ring * 0.06 * (1 - k / 8), 0, TAU)
      ctx.fill()
    }
    ctx.shadowBlur = ring * 0.4
  }
  ctx.restore()

  ornateBase(ctx, g, { metalHex: METAL.blackIron, panel: '#0c0a10', wear: 0.75, tones: PATINA })
  const [p0, p1] = panelRadii(g)
  const mid = (p0 + p1) / 2
  const glyph = (p1 - p0) * 0.32
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.35
  ctx.strokeStyle = shade(color, 0.35)
  ctx.lineWidth = Math.max(1, ring * 0.045)
  ctx.lineCap = 'round'
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU + UP + 0.16
    if (Math.abs(((a - UP + Math.PI) % TAU) - Math.PI) < 0.3) continue
    ctx.save()
    ctx.translate(...polar(center, mid, a))
    ctx.rotate(a + Math.PI / 2)
    ctx.beginPath()
    const kind = i % 4
    if (kind === 0) {
      ctx.moveTo(-glyph, glyph * 0.6)
      ctx.lineTo(0, -glyph)
      ctx.lineTo(glyph, glyph * 0.6)
    } else if (kind === 1) {
      ctx.arc(0, 0, glyph * 0.7, 0.4, TAU - 0.4)
      ctx.moveTo(0, -glyph)
      ctx.lineTo(0, glyph)
    } else if (kind === 2) {
      ctx.moveTo(-glyph, -glyph)
      ctx.lineTo(glyph, glyph)
      ctx.moveTo(glyph, -glyph)
      ctx.lineTo(0, 0)
    } else {
      ctx.moveTo(0, -glyph)
      ctx.lineTo(0, glyph)
      ctx.moveTo(-glyph * 0.7, -glyph * 0.2)
      ctx.lineTo(glyph * 0.7, -glyph * 0.2)
    }
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  cardinalClasps(ctx, g, METAL.blackIron, color, [0])

  // The eye, on top.
  const [ex, ey] = polar(center, g.inner + ring / 2, UP)
  const w = ring * 1.35
  const h = ring * 0.72
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.8
  ctx.beginPath()
  ctx.moveTo(ex - w, ey)
  ctx.quadraticCurveTo(ex, ey - h * 1.5, ex + w, ey)
  ctx.quadraticCurveTo(ex, ey + h * 1.5, ex - w, ey)
  ctx.closePath()
  ctx.fillStyle = mix('#1a1410', color, 0.15)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = Math.max(1, ring * 0.07)
  ctx.strokeStyle = shade(METAL.blackIron, 0.4)
  ctx.stroke()
  ctx.clip()
  const sclera = ctx.createRadialGradient(ex, ey, 0, ex, ey, w)
  sclera.addColorStop(0, mix('#fff3c4', color, 0.35))
  sclera.addColorStop(1, mix('#3a2a10', color, 0.3))
  ctx.fillStyle = sclera
  ctx.fillRect(ex - w, ey - h, w * 2, h * 2)
  const iris = ctx.createRadialGradient(ex, ey, 0, ex, ey, h * 0.75)
  iris.addColorStop(0, shade(color, 0.6))
  iris.addColorStop(0.6, color)
  iris.addColorStop(1, shade(color, -0.6))
  ctx.beginPath()
  ctx.arc(ex, ey, h * 0.75, 0, TAU)
  ctx.fillStyle = iris
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(ex, ey, h * 0.14, h * 0.62, 0, 0, TAU)
  ctx.fillStyle = '#050505'
  ctx.fill()
  ctx.fillStyle = 'rgb(255 255 255 / 0.85)'
  ctx.beginPath()
  ctx.arc(ex - h * 0.28, ey - h * 0.28, h * 0.12, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** A jagged bolt from `from` outwards along `angle`, `length` long, with a fork. */
function bolt(ctx: CanvasRenderingContext2D, center: number, from: number, angle: number, length: number, seed: number) {
  const points: [number, number][] = []
  const steps = 6
  for (let k = 0; k <= steps; k++) {
    const jitter = k === 0 ? 0 : (noise(seed * 13 + k) - 0.5) * 0.16
    points.push(polar(center, from + (length * k) / steps, angle + jitter))
  }
  ctx.beginPath()
  points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
  const fork = points[3]
  ctx.moveTo(...fork)
  ctx.lineTo(...polar(center, from + length * 0.85, angle + (noise(seed) > 0.5 ? 0.14 : -0.14)))
}

// ---- Sorcerer: storm-silver ring crackling with lightning, bolts arcing out of it ----
const storm: Painter = (ctx, g, color, size) => {
  const { center, outer, ring, reach } = g
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.shadowColor = color
  ctx.shadowBlur = size * 0.02
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + noise(i) * 0.25
    const length = (reach - outer) * (0.6 + noise(i + 5) * 0.45)
    bolt(ctx, center, outer - ring * 0.2, a, length, i)
    ctx.lineWidth = Math.max(1, ring * 0.14)
    ctx.strokeStyle = shade(color, 0.1, 0.9)
    ctx.stroke()
    ctx.lineWidth = Math.max(1, ring * 0.05)
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
  }
  ctx.restore()
  ornateBase(ctx, g, { metalHex: METAL.silver, panel: shade(color, -0.85), wear: 0.3 })
  const [p0, p1] = panelRadii(g)
  clipped(ctx, center, p0, p1, () => {
    ctx.lineJoin = 'round'
    ctx.shadowColor = color
    ctx.shadowBlur = ring * 0.4
    ctx.beginPath()
    const steps = 90
    for (let k = 0; k <= steps; k++) {
      const r = p0 + (p1 - p0) * (0.2 + noise(k + 300) * 0.6)
      const p = polar(center, r, (k / steps) * TAU)
      if (k) ctx.lineTo(...p)
      else ctx.moveTo(...p)
    }
    ctx.lineWidth = Math.max(1, ring * 0.05)
    ctx.strokeStyle = shade(color, 0.5)
    ctx.stroke()
  })
  cardinalClasps(ctx, g, METAL.silver, color)
  diagonalGems(ctx, g, color, METAL.silver)
}

/** An eighth note (or two beamed) at (`x`, `y`), `h` tall, upright. */
function note(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, beamed: boolean) {
  const head = (hx: number, hy: number) => {
    ctx.beginPath()
    ctx.ellipse(hx, hy, h * 0.2, h * 0.14, -0.4, 0, TAU)
    ctx.fill()
  }
  ctx.lineWidth = Math.max(1, h * 0.08)
  if (beamed) {
    const dx = h * 0.55
    head(x, y)
    head(x + dx, y - h * 0.12)
    ctx.beginPath()
    ctx.moveTo(x + h * 0.18, y)
    ctx.lineTo(x + h * 0.18, y - h)
    ctx.moveTo(x + dx + h * 0.18, y - h * 0.12)
    ctx.lineTo(x + dx + h * 0.18, y - h * 1.12)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x + h * 0.14, y - h)
    ctx.lineTo(x + dx + h * 0.22, y - h * 1.12)
    ctx.lineTo(x + dx + h * 0.22, y - h * 0.95)
    ctx.lineTo(x + h * 0.14, y - h * 0.83)
    ctx.closePath()
    ctx.fill()
  } else {
    head(x, y)
    ctx.beginPath()
    ctx.moveTo(x + h * 0.18, y)
    ctx.lineTo(x + h * 0.18, y - h)
    ctx.quadraticCurveTo(x + h * 0.55, y - h * 0.7, x + h * 0.45, y - h * 0.35)
    ctx.stroke()
  }
}

// ---- Bard: a lute-wood ring strung like a stave, notes drifting off it ----
const melody: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  ctx.save()
  ctx.fillStyle = ctx.strokeStyle = mix('#ffe9a8', color, 0.35)
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.35
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + noise(i) * 0.3 - 0.4
    const [x, y] = polar(center, outer + out * (0.45 + noise(i + 3) * 0.25), a)
    note(ctx, x, y + out * 0.3, out * (0.55 + noise(i + 8) * 0.2), i % 3 === 0)
  }
  ctx.restore()
  const lute = mixHex('#8a5a2b', color, 0.15)
  ornateBase(ctx, g, { metalHex: METAL.gold, panel: metalSweep(ctx, g, lute, 0.5), wear: 0.15 })
  const [p0, p1] = panelRadii(g)
  ctx.lineWidth = Math.max(0.7, ring * 0.022)
  ctx.strokeStyle = 'rgb(30 15 5 / 0.75)'
  for (let k = 0; k < 5; k++) {
    disc(ctx, center, p0 + ((p1 - p0) * (k + 1)) / 6)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgb(30 15 5 / 0.85)'
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    const line = Math.floor(noise(i + 60) * 5)
    const [x, y] = polar(center, p0 + ((p1 - p0) * (line + 1)) / 6, a)
    ctx.beginPath()
    ctx.ellipse(x, y, (p1 - p0) * 0.1, (p1 - p0) * 0.07, a, 0, TAU)
    ctx.fill()
  }
  cardinalClasps(ctx, g, METAL.gold, color)
}

/** A small gear at (`x`, `y`): `teeth` teeth, radius `r`, with a hole. */
function cog(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, teeth: number, metalHex: string, turn = 0) {
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU + turn
    const half = Math.PI / teeth
    ctx.lineTo(...around(x, y, r * 0.78, a - half * 0.9))
    ctx.lineTo(...around(x, y, r, a - half * 0.45))
    ctx.lineTo(...around(x, y, r, a + half * 0.45))
    ctx.lineTo(...around(x, y, r * 0.78, a + half * 0.9))
  }
  ctx.closePath()
  const sweep = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
  sweep.addColorStop(0, shade(metalHex, 0.5))
  sweep.addColorStop(0.5, metalHex)
  sweep.addColorStop(1, shade(metalHex, -0.6))
  ctx.fillStyle = sweep
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgb(0 0 0 / 0.6)'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.28, 0, TAU)
  ctx.fillStyle = '#141414'
  ctx.fill()
}

// ---- Artificer: a copper gearwheel ring with smaller cogs meshing at its edge ----
const gears: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  const out = reach - outer
  const copper = METAL.copper
  // Teeth around the whole ring.
  const teeth = 30
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU
    const half = Math.PI / teeth
    ctx.moveTo(...polar(center, outer - ring * 0.1, a - half * 0.55))
    ctx.lineTo(...polar(center, outer + out * 0.38, a - half * 0.38))
    ctx.lineTo(...polar(center, outer + out * 0.38, a + half * 0.38))
    ctx.lineTo(...polar(center, outer - ring * 0.1, a + half * 0.55))
    ctx.closePath()
  }
  ctx.fillStyle = metalSweep(ctx, g, copper)
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgb(0 0 0 / 0.6)'
  ctx.stroke()
  const small = out * 0.55
  for (const [a, turn] of [
    [-2.45, 0.2],
    [0.7, 0],
  ]) {
    const [x, y] = polar(center, outer + out * 0.38 + small * 0.75, a)
    cog(ctx, x, y, small, 10, METAL.brass, turn)
  }
  ornateBase(ctx, g, { metalHex: copper, panel: metalSweep(ctx, g, METAL.blackIron, 0.3), wear: 0.45, tones: PATINA })
  const [p0, p1] = panelRadii(g)
  // A glowing conduit of the colour, and bolts along the panel.
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = ring * 0.5
  ctx.lineWidth = (p1 - p0) * 0.22
  ctx.strokeStyle = shade(color, 0.2)
  disc(ctx, center, (p0 + p1) / 2)
  ctx.stroke()
  ctx.restore()
  bevel(ctx, g, (p0 + p1) / 2, (p1 - p0) * 0.08)
  for (let i = 0; i < 16; i++) {
    if (i % 4 === 0) continue
    boss(ctx, ...polar(center, (p0 + p1) / 2, (i / 16) * TAU + UP), ring * 0.1, METAL.brass)
  }
  cardinalClasps(ctx, g, METAL.brass, color)
}

// ---- Tactician: a compass — the rose's points behind a brass ring marked in degrees, N on top ----
const compass: Painter = (ctx, g, color) => {
  const { center, outer, ring, reach } = g
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + UP
    const major = i % 2 === 0
    const length = major ? reach : outer + (reach - outer) * 0.55
    const w = major ? 0.2 : 0.13
    facetedSpike(
      ctx,
      polar(center, outer - ring * 0.2, a - w),
      polar(center, outer - ring * 0.2, a + w),
      polar(center, length, a),
      major ? (i === 0 ? shade(color, 0.3) : mixHex('#f1e6c4', color, 0.1)) : mixHex('#b9a77a', color, 0.15),
      major ? (i === 0 ? shade(color, -0.4) : mixHex('#5a4a2a', color, 0.15)) : mixHex('#3a3020', color, 0.15),
    )
  }
  ornateBase(ctx, g, { metalHex: METAL.brass, panel: mix('#efe3c2', color, 0.08), wear: 0.3, tones: GRIME })
  const [p0, p1] = panelRadii(g)
  ctx.strokeStyle = 'rgb(40 30 15 / 0.85)'
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU
    const long = i % 6 === 0
    ctx.lineWidth = Math.max(0.7, ring * (long ? 0.03 : 0.015))
    ctx.beginPath()
    ctx.moveTo(...polar(center, p1, a))
    ctx.lineTo(...polar(center, p1 - (p1 - p0) * (long ? 0.5 : 0.25), a))
    ctx.stroke()
  }
  cardinalClasps(ctx, g, METAL.brass, color, [0])
  // N on top.
  const [nx, ny] = polar(center, g.inner + ring / 2, UP)
  clasp(ctx, g, UP, METAL.brass, undefined, 1.05)
  ctx.save()
  ctx.font = `700 ${Math.round(ring * 0.62)}px 'Cinzel', Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = shade(color, -0.3)
  ctx.fillText('N', nx, ny + ring * 0.04)
  ctx.restore()
}

export const CLASS_PAINTERS: Record<ClassFrameStyle, Painter> = {
  oath,
  halo,
  swords,
  fangs,
  daggers,
  hunter,
  antlers,
  mala,
  astrolabe,
  pact,
  storm,
  melody,
  gears,
  compass,
}
