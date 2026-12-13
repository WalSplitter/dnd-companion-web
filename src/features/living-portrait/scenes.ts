/**
 * The scene behind the living portrait, painted procedurally once per size: a sky, silhouettes in
 * two or three depths (mountains, trees, ruins, rooftops …), light and fog. Its colours lean towards
 * the portrait's own (`Palette`), its lights take the accent.
 */
import { mix, mixHex, noise, shade } from '../token-generator/tokenPaint'
import type { Palette } from './palette'
import type { SceneId } from './theme'

type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2

function sky(ctx: Ctx, w: number, h: number, stops: [number, string][]) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  for (const [at, color] of stops) gradient.addColorStop(at, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
}

function stars(ctx: Ctx, w: number, h: number, count: number, maxY: number, seed = 0) {
  for (let i = 0; i < count; i++) {
    const x = noise(seed + i * 3) * w
    const y = noise(seed + i * 3 + 1) * h * maxY
    const r = (0.4 + noise(seed + i * 3 + 2) ** 3 * 1.4) * (h / 500)
    ctx.fillStyle = `rgb(255 255 255 / ${0.35 + noise(i + seed + 9) * 0.6})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
}

function glowDisc(ctx: Ctx, x: number, y: number, r: number, color: string, glow: number) {
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * glow)
  halo.addColorStop(0, mix(color, '#ffffff', 0.2, 0.45))
  halo.addColorStop(1, mix(color, '#ffffff', 0.2, 0))
  ctx.fillStyle = halo
  ctx.fillRect(x - r * glow, y - r * glow, r * glow * 2, r * glow * 2)
  ctx.fillStyle = mix(color, '#ffffff', 0.55)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

/** A mountain or hill ridge from left to right around `baseY`, filled down to the bottom. */
function ridge(ctx: Ctx, w: number, h: number, baseY: number, amp: number, jag: number, color: string | CanvasGradient, seed: number) {
  ctx.beginPath()
  ctx.moveTo(0, h)
  const steps = 40
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w
    const y = baseY - amp * (0.5 + 0.5 * Math.sin(i * 0.45 + seed) * 0.6 + noise(seed * 50 + i) * jag)
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function pine(ctx: Ctx, x: number, baseY: number, height: number) {
  const width = height * 0.36
  ctx.beginPath()
  ctx.moveTo(x, baseY - height)
  for (let tier = 0; tier < 4; tier++) {
    const y = baseY - height + (height * (tier + 1)) / 4.3
    const half = (width / 2) * ((tier + 1) / 4)
    ctx.lineTo(x + half, y)
    ctx.lineTo(x + half * 0.45, y - height * 0.03)
  }
  ctx.lineTo(x + width * 0.06, baseY)
  ctx.lineTo(x - width * 0.06, baseY)
  for (let tier = 3; tier >= 0; tier--) {
    const y = baseY - height + (height * (tier + 1)) / 4.3
    const half = (width / 2) * ((tier + 1) / 4)
    ctx.lineTo(x - half * 0.45, y - height * 0.03)
    ctx.lineTo(x - half, y)
  }
  ctx.closePath()
  ctx.fill()
}

function pines(ctx: Ctx, w: number, baseY: number, count: number, minH: number, maxH: number, color: string, seed: number) {
  ctx.fillStyle = color
  for (let i = 0; i < count; i++) pine(ctx, noise(seed + i * 2) * w, baseY + noise(seed + i * 2 + 1) * minH * 0.2, minH + noise(seed + i * 7) * (maxH - minH))
  ctx.fillRect(0, baseY, w, 1e4)
}

/** A bare, crooked tree of branching strokes. */
function deadTree(ctx: Ctx, x: number, baseY: number, height: number, color: string, seed: number) {
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  const branch = (bx: number, by: number, angle: number, length: number, width: number, depth: number) => {
    const ex = bx + Math.cos(angle) * length
    const ey = by + Math.sin(angle) * length
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(bx, by)
    ctx.quadraticCurveTo(bx + Math.cos(angle + 0.3) * length * 0.5, by + Math.sin(angle + 0.3) * length * 0.5, ex, ey)
    ctx.stroke()
    if (depth === 0) return
    const spread = 0.35 + noise(seed + depth * 13 + bx) * 0.35
    branch(ex, ey, angle - spread, length * 0.7, width * 0.62, depth - 1)
    branch(ex, ey, angle + spread * 0.9, length * 0.62, width * 0.6, depth - 1)
  }
  branch(x, baseY, -Math.PI / 2 + (noise(seed) - 0.5) * 0.2, height * 0.42, height * 0.05, 4)
}

function fogBand(ctx: Ctx, w: number, y: number, height: number, color: string, alpha: number) {
  const band = ctx.createLinearGradient(0, y - height / 2, 0, y + height / 2)
  band.addColorStop(0, mix(color, color, 0, 0))
  band.addColorStop(0.5, mix(color, color, 0, alpha))
  band.addColorStop(1, mix(color, color, 0, 0))
  ctx.fillStyle = band
  ctx.fillRect(0, y - height / 2, w, height)
}

function lightShafts(ctx: Ctx, w: number, h: number, color: string, count: number, from: number, alpha: number, seed = 0) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < count; i++) {
    const x = w * (from + (i / count) * 0.6 + (noise(seed + i) - 0.5) * 0.08)
    const spread = w * (0.04 + noise(seed + i + 4) * 0.05)
    const shaft = ctx.createLinearGradient(0, 0, 0, h)
    shaft.addColorStop(0, mix(color, '#ffffff', 0.4, alpha))
    shaft.addColorStop(1, mix(color, '#ffffff', 0.4, 0))
    ctx.fillStyle = shaft
    ctx.beginPath()
    ctx.moveTo(x - spread * 0.4, 0)
    ctx.lineTo(x + spread * 0.4, 0)
    ctx.lineTo(x + spread * 2 + w * 0.12, h)
    ctx.lineTo(x - spread * 2 + w * 0.12, h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function clouds(ctx: Ctx, w: number, h: number, color: string, count: number, maxY: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const x = noise(seed + i * 4) * w
    const y = noise(seed + i * 4 + 1) * h * maxY
    const rx = w * (0.15 + noise(seed + i * 4 + 2) * 0.25)
    const ry = rx * 0.32
    const puff = ctx.createRadialGradient(x, y, 0, x, y, rx)
    puff.addColorStop(0, mix(color, color, 0, 0.55))
    puff.addColorStop(1, mix(color, color, 0, 0))
    ctx.fillStyle = puff
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
    ctx.fill()
  }
}

/** Gothic windows with light behind them, and the pillars between. */
function arches(ctx: Ctx, w: number, h: number, wall: string, light: string) {
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, w, h)
  const count = 3
  for (let i = 0; i < count; i++) {
    const cx = w * ((i + 0.5) / count)
    const aw = w * 0.17
    const top = h * 0.08
    const bottom = h * 0.62
    const glass = ctx.createLinearGradient(0, top, 0, bottom)
    glass.addColorStop(0, mix(light, '#ffffff', 0.5))
    glass.addColorStop(1, mix(light, wall, 0.5))
    ctx.fillStyle = glass
    ctx.beginPath()
    ctx.moveTo(cx - aw / 2, bottom)
    ctx.lineTo(cx - aw / 2, top + aw * 0.6)
    ctx.quadraticCurveTo(cx - aw / 2, top, cx, top - aw * 0.15)
    ctx.quadraticCurveTo(cx + aw / 2, top, cx + aw / 2, top + aw * 0.6)
    ctx.lineTo(cx + aw / 2, bottom)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = shade(wall.startsWith('#') ? wall : '#2a2520', -0.3)
    ctx.lineWidth = aw * 0.06
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx, bottom)
    ctx.moveTo(cx - aw / 2, top + (bottom - top) * 0.45)
    ctx.lineTo(cx + aw / 2, top + (bottom - top) * 0.45)
    ctx.stroke()
  }
}

function skyline(ctx: Ctx, w: number, baseY: number, color: string, windowColor: string, seed: number, scale: number) {
  let x = -10
  let i = 0
  while (x < w) {
    const bw = w * (0.08 + noise(seed + i) * 0.1) * scale
    const bh = w * (0.12 + noise(seed + i + 50) * 0.22) * scale
    ctx.fillStyle = color
    ctx.fillRect(x, baseY - bh, bw, bh + 1e4)
    // Pitched roof and a chimney now and then.
    ctx.beginPath()
    ctx.moveTo(x - bw * 0.05, baseY - bh)
    ctx.lineTo(x + bw / 2, baseY - bh - bw * 0.35)
    ctx.lineTo(x + bw * 1.05, baseY - bh)
    ctx.fill()
    if (noise(seed + i + 90) > 0.5) ctx.fillRect(x + bw * 0.7, baseY - bh - bw * 0.35, bw * 0.1, bw * 0.25)
    ctx.fillStyle = windowColor
    for (let k = 0; k < 4; k++) {
      if (noise(seed + i * 10 + k) > 0.3) continue
      ctx.fillRect(x + bw * (0.2 + 0.4 * (k % 2)), baseY - bh * (0.75 - 0.25 * Math.floor(k / 2)), bw * 0.14, bw * 0.16)
    }
    x += bw + w * 0.005
    i++
  }
}

function tower(ctx: Ctx, x: number, baseY: number, height: number, color: string, glow: string) {
  const width = height * 0.16
  ctx.fillStyle = color
  ctx.fillRect(x - width / 2, baseY - height, width, height)
  ctx.beginPath()
  ctx.moveTo(x - width * 0.75, baseY - height)
  ctx.lineTo(x, baseY - height - width * 1.4)
  ctx.lineTo(x + width * 0.75, baseY - height)
  ctx.fill()
  ctx.fillStyle = glow
  ctx.shadowColor = glow
  ctx.shadowBlur = width
  ctx.fillRect(x - width * 0.12, baseY - height * 0.85, width * 0.24, width * 0.4)
  ctx.fillRect(x - width * 0.12, baseY - height * 0.5, width * 0.24, width * 0.4)
  ctx.shadowBlur = 0
}

function pagoda(ctx: Ctx, x: number, baseY: number, height: number, color: string) {
  ctx.fillStyle = color
  const tiers = 4
  for (let t = 0; t < tiers; t++) {
    const y = baseY - (height * t) / tiers
    const half = height * (0.32 - t * 0.055)
    ctx.fillRect(x - half * 0.6, y - height / tiers, half * 1.2, height / tiers)
    ctx.beginPath()
    ctx.moveTo(x - half * 1.1, y - height / tiers + height * 0.02)
    ctx.quadraticCurveTo(x, y - height / tiers - height * 0.08, x + half * 1.1, y - height / tiers + height * 0.02)
    ctx.lineTo(x + half * 0.8, y - height / tiers + height * 0.05)
    ctx.lineTo(x - half * 0.8, y - height / tiers + height * 0.05)
    ctx.fill()
  }
  ctx.fillRect(x - height * 0.01, baseY - height * 1.15, height * 0.02, height * 0.2)
}

function bokeh(ctx: Ctx, w: number, h: number, color: string, count: number, seed: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < count; i++) {
    const x = noise(seed + i * 3) * w
    const y = noise(seed + i * 3 + 1) * h * 0.7
    const r = w * (0.02 + noise(seed + i * 3 + 2) * 0.05)
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, mix(color, '#ffffff', 0.3, 0.5))
    light.addColorStop(1, mix(color, '#ffffff', 0.3, 0))
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

function gearSilhouette(ctx: Ctx, x: number, y: number, r: number, teeth: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * TAU
    const rr = i % 2 ? r : r * 0.84
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.arc(x, y, r * 0.3, 0, TAU, true)
  ctx.fill('evenodd')
}

function banner(ctx: Ctx, x: number, baseY: number, height: number, pole: string, cloth: string) {
  ctx.strokeStyle = pole
  ctx.lineWidth = height * 0.025
  ctx.beginPath()
  ctx.moveTo(x, baseY)
  ctx.lineTo(x - height * 0.05, baseY - height)
  ctx.stroke()
  ctx.fillStyle = cloth
  ctx.beginPath()
  ctx.moveTo(x - height * 0.05, baseY - height)
  ctx.lineTo(x + height * 0.3, baseY - height * 0.95)
  ctx.lineTo(x + height * 0.22, baseY - height * 0.82)
  ctx.lineTo(x + height * 0.3, baseY - height * 0.7)
  ctx.lineTo(x - height * 0.04, baseY - height * 0.72)
  ctx.closePath()
  ctx.fill()
}

/** A soft darkening at the edges, so the eye goes to the middle. */
function vignette(ctx: Ctx, w: number, h: number, strength: number) {
  const v = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75)
  v.addColorStop(0, 'rgb(0 0 0 / 0)')
  v.addColorStop(1, `rgb(0 0 0 / ${strength})`)
  ctx.fillStyle = v
  ctx.fillRect(0, 0, w, h)
}

/** Paints `scene` filling `w`×`h`, toned to `palette` (`#rrggbb` colours). */
export function drawScene(ctx: Ctx, w: number, h: number, scene: SceneId, palette: Palette) {
  const tone = (hex: string, amount = 0.18) => mixHex(hex, palette.base, amount)
  const accent = palette.accent
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  switch (scene) {
    case 'ruins': {
      sky(ctx, w, h, [
        [0, tone('#141a16')],
        [0.55, tone('#2c3529')],
        [1, tone('#11140f')],
      ])
      glowDisc(ctx, w * 0.78, h * 0.16, w * 0.06, mixHex('#d8e0c8', accent, 0.25), 4)
      ridge(ctx, w, h, h * 0.6, h * 0.08, 0.5, tone('#1f261d'), 3)
      ctx.fillStyle = tone('#151a14')
      for (const [x, ph, broken] of [
        [0.12, 0.32, 0.1],
        [0.2, 0.22, 0.4],
        [0.83, 0.36, 0.05],
        [0.92, 0.18, 0.6],
      ]) {
        const pw = w * 0.055
        ctx.fillRect(w * x - pw / 2, h * (0.74 - ph), pw, h * ph)
        ctx.fillRect(w * x - pw * 0.7, h * (0.74 - ph), pw * 1.4, h * 0.02)
        if (broken > 0.3) {
          ctx.beginPath()
          ctx.moveTo(w * x - pw / 2, h * (0.74 - ph))
          ctx.lineTo(w * x, h * (0.74 - ph - 0.04))
          ctx.lineTo(w * x + pw / 2, h * (0.74 - ph + 0.02))
          ctx.fill()
        }
      }
      deadTree(ctx, w * 0.06, h * 0.78, h * 0.55, tone('#0e110d'), 1)
      deadTree(ctx, w * 0.95, h * 0.8, h * 0.5, tone('#0e110d'), 7)
      ridge(ctx, w, h, h * 0.82, h * 0.04, 0.6, tone('#0b0d0a'), 9)
      fogBand(ctx, w, h * 0.72, h * 0.25, mixHex('#9aa592', accent, 0.15), 0.45)
      break
    }
    case 'tower': {
      sky(ctx, w, h, [
        [0, tone('#070a1c')],
        [0.6, tone('#1a1f4a')],
        [1, tone('#0c0e20')],
      ])
      stars(ctx, w, h, 140, 0.7, 4)
      glowDisc(ctx, w * 0.2, h * 0.14, w * 0.045, '#e8ecff', 5)
      ridge(ctx, w, h, h * 0.66, h * 0.12, 0.4, tone('#121634'), 5)
      tower(ctx, w * 0.84, h * 0.7, h * 0.42, tone('#0a0c1e'), mixHex('#ffd27a', accent, 0.3))
      ridge(ctx, w, h, h * 0.82, h * 0.05, 0.4, tone('#080a18'), 12)
      // A faint circle of runes on the ground.
      ctx.save()
      ctx.translate(w / 2, h * 0.9)
      ctx.scale(1, 0.28)
      ctx.strokeStyle = mix(accent, '#ffffff', 0.3, 0.45)
      ctx.lineWidth = w * 0.006
      ctx.shadowColor = accent
      ctx.shadowBlur = w * 0.04
      ctx.beginPath()
      ctx.arc(0, 0, w * 0.38, 0, TAU)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, w * 0.3, 0, TAU)
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'cathedral': {
      arches(ctx, w, h, tone('#2a2420', 0.12), mixHex('#ffe3a0', accent, 0.25))
      lightShafts(ctx, w, h, mixHex('#ffe3a0', accent, 0.2), 4, 0.08, 0.22, 2)
      ctx.fillStyle = tone('#1a1512')
      ctx.fillRect(0, h * 0.78, w, h)
      fogBand(ctx, w, h * 0.78, h * 0.18, '#f1dcae', 0.25)
      break
    }
    case 'battlefield': {
      sky(ctx, w, h, [
        [0, tone('#2a1210')],
        [0.5, tone('#8a3a1c')],
        [0.75, tone('#d9823a')],
        [1, tone('#3a1a10')],
      ])
      glowDisc(ctx, w * 0.5, h * 0.62, w * 0.12, '#ffb35a', 3)
      clouds(ctx, w, h, '#3a1a12', 6, 0.45, 2)
      ridge(ctx, w, h, h * 0.6, h * 0.16, 0.7, tone('#3a1e16'), 2)
      ridge(ctx, w, h, h * 0.72, h * 0.06, 0.5, tone('#1e100c'), 8)
      for (const [x, height] of [
        [0.08, 0.3],
        [0.2, 0.22],
        [0.86, 0.28],
      ])
        banner(ctx, w * x, h * 0.8, h * height, tone('#120a08'), mixHex('#7a1c1c', accent, 0.35))
      ridge(ctx, w, h, h * 0.84, h * 0.03, 0.6, tone('#0f0806'), 15)
      fogBand(ctx, w, h * 0.7, h * 0.2, '#5a3a2a', 0.5)
      break
    }
    case 'rooftops': {
      sky(ctx, w, h, [
        [0, tone('#05070f')],
        [0.7, tone('#1a2236')],
        [1, tone('#0a0d16')],
      ])
      stars(ctx, w, h, 60, 0.5, 6)
      glowDisc(ctx, w * 0.72, h * 0.18, w * 0.08, '#e9eef8', 3.5)
      skyline(ctx, w, h * 0.68, tone('#141a28'), 'rgb(255 200 120 / 0.5)', 3, 0.8)
      skyline(ctx, w, h * 0.86, tone('#0a0d15'), 'rgb(255 190 100 / 0.75)', 11, 1.25)
      fogBand(ctx, w, h * 0.74, h * 0.2, '#56607a', 0.35)
      break
    }
    case 'forest':
    case 'grove': {
      const green = scene === 'grove' ? '#2e4a22' : '#1f3a2a'
      sky(ctx, w, h, [
        [0, tone(scene === 'grove' ? '#a8c47a' : '#7fa08a', 0.15)],
        [0.6, tone(green)],
        [1, tone('#0c1a10')],
      ])
      lightShafts(ctx, w, h, '#fff3c4', 5, 0.15, 0.16, 7)
      pines(ctx, w, h * 0.62, 14, h * 0.25, h * 0.4, tone(mixHex(green, '#7a9a8a', 0.4)), 3)
      fogBand(ctx, w, h * 0.6, h * 0.22, '#d7e4cf', 0.4)
      pines(ctx, w, h * 0.78, 9, h * 0.35, h * 0.55, tone(mixHex(green, '#000000', 0.35)), 17)
      if (scene === 'grove') {
        // A ring of standing stones.
        ctx.fillStyle = tone('#1a2416')
        for (const x of [0.1, 0.26, 0.74, 0.9]) {
          ctx.beginPath()
          ctx.roundRect(w * x - w * 0.035, h * 0.68, w * 0.07, h * 0.16, w * 0.02)
          ctx.fill()
        }
      }
      ctx.fillStyle = tone('#08120a')
      ctx.fillRect(0, h * 0.84, w, h)
      break
    }
    case 'peaks': {
      sky(ctx, w, h, [
        [0, tone('#e9c9b0', 0.1)],
        [0.55, tone('#f3e2cf', 0.1)],
        [1, tone('#b9c3cc', 0.1)],
      ])
      glowDisc(ctx, w * 0.5, h * 0.3, w * 0.13, mixHex('#e0604a', accent, 0.2), 2)
      ridge(ctx, w, h, h * 0.55, h * 0.28, 0.9, tone('#a3adb8', 0.1), 4)
      fogBand(ctx, w, h * 0.55, h * 0.2, '#ffffff', 0.6)
      ridge(ctx, w, h, h * 0.7, h * 0.18, 0.8, tone('#6b7480', 0.1), 9)
      pagoda(ctx, w * 0.82, h * 0.66, h * 0.26, tone('#3a3a44', 0.1))
      fogBand(ctx, w, h * 0.72, h * 0.18, '#ffffff', 0.55)
      ridge(ctx, w, h, h * 0.86, h * 0.05, 0.5, tone('#2a2c33', 0.1), 13)
      break
    }
    case 'storm': {
      sky(ctx, w, h, [
        [0, tone('#0d0b1a')],
        [0.5, tone('#2a2640')],
        [1, tone('#0e0c16')],
      ])
      clouds(ctx, w, h, mixHex('#4a4560', accent, 0.15), 10, 0.5, 5)
      // A frozen bolt in the distance.
      ctx.strokeStyle = mix(accent, '#ffffff', 0.5, 0.7)
      ctx.lineWidth = w * 0.006
      ctx.shadowColor = accent
      ctx.shadowBlur = w * 0.05
      ctx.beginPath()
      let bx = w * 0.18
      let by = 0
      ctx.moveTo(bx, by)
      for (let k = 0; k < 7; k++) {
        bx += (noise(k + 70) - 0.5) * w * 0.08
        by += h * 0.07
        ctx.lineTo(bx, by)
      }
      ctx.stroke()
      ctx.shadowBlur = 0
      ridge(ctx, w, h, h * 0.66, h * 0.2, 0.9, tone('#15121f'), 6)
      ridge(ctx, w, h, h * 0.84, h * 0.06, 0.6, tone('#08070d'), 14)
      break
    }
    case 'tavern': {
      sky(ctx, w, h, [
        [0, tone('#2a160c')],
        [0.6, tone('#5a3018')],
        [1, tone('#1a0e08')],
      ])
      bokeh(ctx, w, h, mixHex('#ffb45a', accent, 0.15), 18, 3)
      ctx.fillStyle = tone('#1a0f08')
      ctx.fillRect(0, h * 0.06, w, h * 0.04)
      ctx.fillRect(w * 0.08, 0, w * 0.05, h)
      ctx.fillRect(w * 0.87, 0, w * 0.05, h)
      ctx.fillRect(0, h * 0.8, w, h)
      // Stage curtains.
      const curtain = ctx.createLinearGradient(0, 0, w * 0.2, 0)
      curtain.addColorStop(0, mixHex('#6a1020', accent, 0.25))
      curtain.addColorStop(1, mixHex('#2a0610', accent, 0.15))
      ctx.fillStyle = curtain
      ctx.fillRect(0, 0, w * 0.16, h)
      ctx.save()
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
      ctx.fillRect(0, 0, w * 0.16, h)
      ctx.restore()
      break
    }
    case 'workshop': {
      sky(ctx, w, h, [
        [0, tone('#1a1410')],
        [0.6, tone('#3a2618')],
        [1, tone('#120c08')],
      ])
      gearSilhouette(ctx, w * 0.15, h * 0.25, w * 0.2, 14, tone('#2a1e16'))
      gearSilhouette(ctx, w * 0.88, h * 0.45, w * 0.15, 12, tone('#2a1e16'))
      gearSilhouette(ctx, w * 0.72, h * 0.12, w * 0.09, 9, tone('#22180f'))
      ctx.strokeStyle = tone('#4a3424')
      ctx.lineWidth = w * 0.03
      ctx.beginPath()
      ctx.moveTo(0, h * 0.55)
      ctx.lineTo(w * 0.3, h * 0.55)
      ctx.lineTo(w * 0.3, h * 0.75)
      ctx.stroke()
      glowDisc(ctx, w * 0.5, h * 0.95, w * 0.2, '#ff9a3c', 2)
      ctx.fillStyle = tone('#0e0906')
      ctx.fillRect(0, h * 0.84, w, h)
      break
    }
    default: {
      sky(ctx, w, h, [
        [0, tone('#1c2236')],
        [0.55, tone('#6a4a5a')],
        [0.8, tone('#d89a6a')],
        [1, tone('#2a1e1e')],
      ])
      glowDisc(ctx, w * 0.5, h * 0.64, w * 0.1, '#ffd08a', 3)
      ridge(ctx, w, h, h * 0.66, h * 0.1, 0.4, tone('#3a2e3a'), 2)
      ridge(ctx, w, h, h * 0.76, h * 0.08, 0.4, tone('#221a24'), 7)
      ridge(ctx, w, h, h * 0.88, h * 0.05, 0.4, tone('#120d14'), 11)
    }
  }
  ctx.restore()
  vignette(ctx, w, h, 0.55)
}
