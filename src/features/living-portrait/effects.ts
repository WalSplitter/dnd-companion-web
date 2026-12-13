/**
 * The moving parts of the living portrait: particles drifting around the character (embers, fog,
 * leaves, runes …, see `theme.ts`) on two layers — behind the portrait and in front of it — and the
 * class's signature move, played once on demand. Plain canvas drawing, no shadows per particle (too
 * slow on phones): glows are a larger, fainter disc under the bright core.
 */
import { mix, noise } from '../token-generator/tokenPaint'
import type { ClassTheme, EmitterSpec, ParticleKind, SignatureId, SpawnArea } from './theme'

type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2

interface Particle {
  kind: ParticleKind
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  age: number
  color: string
  front: boolean
  rot: number
  spin: number
  seed: number
}

/** Fewer on a phone: every particle costs a little each frame. */
export const MAX_PARTICLES = 220

const between = ([a, b]: [number, number], r: number) => a + (b - a) * r

/** Where the portrait's middle sits on the stage, as fractions — effects gather around it. */
export const FOCUS = { x: 0.5, y: 0.46, radius: 0.32 }

export interface SignatureSpec {
  /** Seconds. */
  duration: number
  /** The portrait fades out and back in (the rogue's vanish). */
  fadePortrait?: boolean
  /** Particles released when it starts. */
  burst: (spec: { w: number; h: number; color: string; add: (p: Partial<Particle> & Pick<Particle, 'kind' | 'x' | 'y'>) => void }) => void
  /** Draws the move at progress `p` (0 → 1), on the layer behind the portrait or in front of it. */
  draw: (ctx: Ctx, p: number, w: number, h: number, color: string, front: boolean) => void
}

/** Rises quickly, falls off slowly: the envelope of most moves. */
const envelope = (p: number, attack = 0.15) => (p < attack ? p / attack : Math.max(0, 1 - (p - attack) / (1 - attack)))

function ring(ctx: Ctx, x: number, y: number, r: number, width: number, color: string, alpha: number, squash = 1) {
  if (alpha <= 0 || r <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, squash)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineWidth = width * 3
  ctx.strokeStyle = mix(color, color, 0, alpha * 0.18)
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.stroke()
  ctx.lineWidth = width
  ctx.strokeStyle = mix(color, '#ffffff', 0.35, alpha)
  ctx.stroke()
  ctx.restore()
}

function flash(ctx: Ctx, w: number, h: number, color: string, alpha: number, x = w / 2, y = h * FOCUS.y) {
  if (alpha <= 0) return
  const glow = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.8)
  glow.addColorStop(0, mix(color, '#ffffff', 0.4, alpha))
  glow.addColorStop(1, mix(color, '#ffffff', 0.4, 0))
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function boltPath(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, jag: number) {
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  const steps = 8
  for (let k = 1; k < steps; k++) {
    const t = k / steps
    ctx.lineTo(x0 + (x1 - x0) * t + (noise(seed + k) - 0.5) * jag, y0 + (y1 - y0) * t + (noise(seed + k + 40) - 0.5) * jag * 0.4)
  }
  ctx.lineTo(x1, y1)
}

/** A burst of `count` particles from the portrait's middle outwards. */
function radialBurst(add: Parameters<SignatureSpec['burst']>[0]['add'], w: number, h: number, kind: ParticleKind, count: number, speed: number, color: string, size: [number, number], life: [number, number]) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + Math.random() * 0.3
    const v = h * speed * (0.5 + Math.random())
    add({ kind, x: w * FOCUS.x, y: h * FOCUS.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: h * between(size, Math.random()), life: between(life, Math.random()), color, front: true })
  }
}

const SIGNATURES: Record<SignatureId, SignatureSpec> = {
  eldritch: {
    duration: 2.2,
    burst: ({ w, h, color, add }) => {
      radialBurst(add, w, h, 'wisp', 18, 0.18, color, [0.05, 0.1], [1.2, 2])
      radialBurst(add, w, h, 'mote', 40, 0.4, color, [0.004, 0.008], [0.8, 1.6])
    },
    draw: (ctx, p, w, h, color, front) => {
      const cx = w / 2
      const cy = h * FOCUS.y
      if (!front) {
        // The world darkens while the patron looks through.
        ctx.fillStyle = `rgb(0 0 0 / ${envelope(p, 0.2) * 0.45})`
        ctx.fillRect(0, 0, w, h)
        return
      }
      for (let k = 0; k < 3; k++) ring(ctx, cx, cy, h * (0.12 + p * 0.55 + k * 0.06), h * 0.008, color, envelope(p) * (1 - k * 0.25))
      // Spiralling tendrils.
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      for (let arm = 0; arm < 5; arm++) {
        ctx.beginPath()
        for (let s = 0; s <= 30; s++) {
          const t = s / 30
          const a = arm * (TAU / 5) + t * 4 + p * 6
          const r = h * (0.05 + t * 0.4 * Math.min(1, p * 2))
          const x = cx + Math.cos(a) * r
          const y = cy + Math.sin(a) * r * 0.8
          if (s) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.lineWidth = h * 0.012
        ctx.strokeStyle = mix(color, '#ffffff', 0.2, envelope(p) * 0.6)
        ctx.stroke()
      }
      ctx.restore()
    },
  },
  arcaneCircle: {
    duration: 2.6,
    burst: ({ w, h, color, add }) => {
      for (let i = 0; i < 14; i++) add({ kind: 'rune', x: w * (0.2 + Math.random() * 0.6), y: h * 0.9, vx: 0, vy: -h * (0.1 + Math.random() * 0.1), size: h * 0.03, life: 2, color, front: true })
    },
    draw: (ctx, p, w, h, color, front) => {
      const alpha = envelope(p, 0.25)
      const cx = w / 2
      const cy = h * 0.88
      const r = w * 0.42 * Math.min(1, p * 3)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(1, 0.3)
      ctx.rotate(p * 2)
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = mix(color, '#ffffff', 0.35, alpha * (front ? 1 : 0.5))
      ctx.lineWidth = h * 0.006
      for (const rr of [r, r * 0.8]) {
        ctx.beginPath()
        ctx.arc(0, 0, rr, 0, TAU)
        ctx.stroke()
      }
      ctx.beginPath()
      for (let i = 0; i <= 6; i++) {
        const a = (i * 2 * TAU) / 6
        const x = Math.cos(a) * r * 0.8
        const y = Math.sin(a) * r * 0.8
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      ctx.stroke()
      ctx.restore()
      if (front) {
        // A column of light rising from the circle.
        const column = ctx.createLinearGradient(0, cy, 0, 0)
        column.addColorStop(0, mix(color, '#ffffff', 0.3, alpha * 0.35))
        column.addColorStop(1, mix(color, '#ffffff', 0.3, 0))
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = column
        ctx.fillRect(cx - r * 0.75, 0, r * 1.5, cy)
        ctx.restore()
      }
    },
  },
  holyBeam: {
    duration: 2.4,
    burst: ({ w, h, add }) => radialBurst(add, w, h, 'mote', 50, 0.25, '#fff1b8', [0.004, 0.009], [1, 2.2]),
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      const alpha = envelope(p, 0.2)
      const width = w * (0.1 + Math.min(1, p * 2) * 0.3)
      const beam = ctx.createLinearGradient(w / 2 - width, 0, w / 2 + width, 0)
      beam.addColorStop(0, 'rgb(255 245 210 / 0)')
      beam.addColorStop(0.5, mix(color, '#fff6d8', 0.75, alpha * 0.55))
      beam.addColorStop(1, 'rgb(255 245 210 / 0)')
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = beam
      ctx.fillRect(w / 2 - width, 0, width * 2, h)
      ctx.restore()
      flash(ctx, w, h, '#fff3c4', alpha * 0.25, w / 2, h * 0.1)
    },
  },
  smite: {
    duration: 1.8,
    burst: ({ w, h, add }) => {
      radialBurst(add, w, h, 'spark', 30, 0.9, '#ffe08a', [0.012, 0.024], [0.3, 0.7])
      radialBurst(add, w, h, 'mote', 30, 0.3, '#fff1b8', [0.004, 0.008], [1, 2])
    },
    draw: (ctx, p, w, h, _color, front) => {
      if (!front) return
      const alpha = envelope(p, 0.08)
      flash(ctx, w, h, '#ffe08a', alpha * 0.45)
      ring(ctx, w / 2, h * FOCUS.y, h * (0.05 + p * 0.6), h * 0.012, '#ffd46a', alpha)
      // A sword of light striking down.
      const drop = Math.min(1, p * 4)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = `rgb(255 240 200 / ${alpha * 0.8})`
      ctx.beginPath()
      ctx.moveTo(w / 2 - w * 0.025, 0)
      ctx.lineTo(w / 2 + w * 0.025, 0)
      ctx.lineTo(w / 2, h * FOCUS.y * drop)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    },
  },
  bladeStorm: {
    duration: 1.6,
    burst: ({ w, h, add }) => radialBurst(add, w, h, 'spark', 36, 1.1, '#fff1d0', [0.01, 0.022], [0.25, 0.6]),
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      for (let k = 0; k < 3; k++) {
        const local = (p - k * 0.18) / 0.4
        if (local <= 0 || local >= 1) continue
        const a0 = [-2.6, -0.4, -1.9][k]
        const sweep = 2.2 * Math.min(1, local * 2.5)
        const r = h * (0.28 + k * 0.05)
        ctx.lineWidth = h * 0.02 * (1 - local)
        ctx.strokeStyle = mix(color, '#ffffff', 0.7, 1 - local)
        ctx.beginPath()
        ctx.arc(w / 2, h * FOCUS.y, r, a0, a0 + sweep)
        ctx.stroke()
      }
      ctx.restore()
    },
  },
  rage: {
    duration: 2,
    burst: ({ w, h, add }) => {
      for (let i = 0; i < 60; i++) add({ kind: 'ember', x: Math.random() * w, y: h * (0.8 + Math.random() * 0.2), vx: (Math.random() - 0.5) * h * 0.1, vy: -h * (0.25 + Math.random() * 0.3), size: h * 0.012, life: 1.5, color: '#ff7a3a', front: true })
    },
    draw: (ctx, p, w, h, _color, front) => {
      const pulse = envelope(p, 0.1) * (0.6 + 0.4 * Math.sin(p * 30))
      if (!front) {
        ctx.fillStyle = `rgb(120 10 0 / ${pulse * 0.35})`
        ctx.fillRect(0, 0, w, h)
        return
      }
      const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7)
      edge.addColorStop(0, 'rgb(255 40 0 / 0)')
      edge.addColorStop(1, `rgb(255 40 0 / ${pulse * 0.6})`)
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, w, h)
    },
  },
  vanish: {
    duration: 2.4,
    fadePortrait: true,
    burst: ({ w, h, add }) => {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * TAU
        add({ kind: 'wisp', x: w / 2 + Math.cos(a) * w * 0.1, y: h * FOCUS.y + Math.sin(a) * h * 0.15, vx: Math.cos(a) * h * 0.08, vy: Math.sin(a) * h * 0.05 - h * 0.02, size: h * (0.12 + Math.random() * 0.1), life: 2.2, color: '#2a2e38', front: true })
      }
    },
    draw: () => undefined,
  },
  volley: {
    duration: 1.6,
    burst: () => undefined,
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      ctx.save()
      ctx.lineCap = 'round'
      for (let k = 0; k < 7; k++) {
        const t = (p * 1.6 - k * 0.09) * 1.4
        if (t <= 0 || t >= 1.3) continue
        const y = h * (0.15 + noise(k + 3) * 0.6)
        const x = -w * 0.2 + t * w * 1.3
        const len = w * 0.22
        ctx.globalAlpha = Math.min(1, 1.3 - t)
        ctx.strokeStyle = 'rgb(255 255 255 / 0.25)'
        ctx.lineWidth = h * 0.006
        ctx.beginPath()
        ctx.moveTo(x - len * 1.6, y + len * 0.08)
        ctx.lineTo(x - len, y + len * 0.05)
        ctx.stroke()
        ctx.strokeStyle = '#c9a77a'
        ctx.lineWidth = h * 0.007
        ctx.beginPath()
        ctx.moveTo(x - len, y + len * 0.05)
        ctx.lineTo(x, y)
        ctx.stroke()
        ctx.fillStyle = '#e8ecf0'
        ctx.beginPath()
        ctx.moveTo(x + h * 0.02, y)
        ctx.lineTo(x - h * 0.005, y - h * 0.01)
        ctx.lineTo(x - h * 0.005, y + h * 0.01)
        ctx.fill()
        ctx.fillStyle = color
        ctx.fillRect(x - len, y - h * 0.008, h * 0.03, h * 0.016)
      }
      ctx.restore()
    },
  },
  wildGrowth: {
    duration: 2.6,
    burst: ({ w, h, color, add }) => {
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU * 2
        const v = h * (0.1 + (i / 40) * 0.25)
        add({ kind: 'leaf', x: w / 2, y: h * 0.85, vx: Math.cos(a) * v, vy: -Math.abs(Math.sin(a)) * v - h * 0.1, size: h * 0.018, life: 2.4, color, front: true, spin: 6 })
      }
    },
    draw: (ctx, p, w, h, color, front) => {
      if (front) return
      const glow = ctx.createRadialGradient(w / 2, h, 0, w / 2, h, h * 0.7)
      glow.addColorStop(0, mix(color, '#e8ffb0', 0.4, envelope(p) * 0.6))
      glow.addColorStop(1, mix(color, '#e8ffb0', 0.4, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)
    },
  },
  kiWave: {
    duration: 1.8,
    burst: ({ w, h, add }) => {
      for (let i = 0; i < 24; i++) add({ kind: 'petal', x: w / 2, y: h * FOCUS.y, vx: Math.cos((i / 24) * TAU) * h * 0.5, vy: Math.sin((i / 24) * TAU) * h * 0.3, size: h * 0.012, life: 1.4, color: '#f4b8c8', front: true, spin: 8 })
    },
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      for (let k = 0; k < 3; k++) {
        const local = p * 1.4 - k * 0.15
        if (local <= 0 || local >= 1) continue
        ring(ctx, w / 2, h * FOCUS.y, h * (0.08 + local * 0.75), h * 0.01 * (1 - local), color, 1 - local, 0.9)
      }
    },
  },
  chaosBolt: {
    duration: 1.4,
    burst: ({ w, h, color, add }) => radialBurst(add, w, h, 'spark', 40, 0.9, color, [0.01, 0.025], [0.2, 0.5]),
    draw: (ctx, p, w, h, color, front) => {
      if (!front) {
        flash(ctx, w, h, color, (p < 0.1 || (p > 0.3 && p < 0.36) ? 1 : 0) * 0.5)
        return
      }
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineJoin = 'round'
      const seed = Math.floor(p * 12)
      for (let k = 0; k < 3; k++) {
        const x0 = w * (0.15 + noise(seed * 7 + k) * 0.7)
        boltPath(ctx, x0, 0, w / 2 + (noise(seed + k) - 0.5) * w * 0.2, h * FOCUS.y, seed * 31 + k * 5, w * 0.12)
        ctx.lineWidth = h * 0.012
        ctx.strokeStyle = mix(color, color, 0, envelope(p, 0.05) * 0.6)
        ctx.stroke()
        ctx.lineWidth = h * 0.004
        ctx.strokeStyle = `rgb(255 255 255 / ${envelope(p, 0.05)})`
        ctx.stroke()
      }
      ctx.restore()
    },
  },
  encore: {
    duration: 2.4,
    burst: ({ w, h, color, add }) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU
        add({ kind: 'note', x: w / 2, y: h * FOCUS.y, vx: Math.cos(a) * h * 0.2, vy: Math.sin(a) * h * 0.15 - h * 0.05, size: h * 0.04, life: 2.2, color: i % 2 ? color : '#ffe08a', front: true })
      }
    },
    draw: (ctx, p, w, h, _color, front) => {
      if (!front) return
      const hues = ['#ff6b6b', '#ffd36b', '#6bff9a', '#6bc8ff', '#c86bff']
      hues.forEach((hue, k) => ring(ctx, w / 2, h * FOCUS.y, h * (0.1 + p * 0.5 + k * 0.025), h * 0.006, hue, envelope(p) * 0.8))
    },
  },
  overdrive: {
    duration: 2,
    burst: ({ w, h, add }) => {
      for (let i = 0; i < 50; i++) add({ kind: 'spark', x: w / 2 + (Math.random() - 0.5) * w * 0.2, y: h, vx: (Math.random() - 0.5) * h * 0.6, vy: -h * (0.6 + Math.random() * 0.6), size: h * 0.015, life: 0.9, color: '#ffc46b', front: true })
    },
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      const alpha = envelope(p, 0.2)
      ctx.save()
      ctx.translate(w / 2, h * FOCUS.y)
      ctx.rotate(p * 5)
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = mix(color, '#ffffff', 0.3, alpha)
      ctx.lineWidth = h * 0.008
      const r = h * 0.36
      ctx.beginPath()
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU
        const rr = i % 4 < 2 ? r : r * 1.06
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
      }
      ctx.closePath()
      ctx.stroke()
      ctx.restore()
    },
  },
  warHorn: {
    duration: 2,
    burst: ({ w, h, add }) => radialBurst(add, w, h, 'ember', 30, 0.3, '#ffb35a', [0.006, 0.012], [1, 2]),
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      for (let k = 0; k < 4; k++) {
        const local = p * 1.3 - k * 0.12
        if (local <= 0 || local >= 1) continue
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.lineWidth = h * 0.012 * (1 - local)
        ctx.strokeStyle = mix(color, '#ffffff', 0.4, 1 - local)
        for (const side of [-1, 1]) {
          ctx.beginPath()
          ctx.arc(w / 2, h * FOCUS.y, h * (0.1 + local * 0.6), side < 0 ? Math.PI - 0.6 : -0.6, side < 0 ? Math.PI + 0.6 : 0.6)
          ctx.stroke()
        }
        ctx.restore()
      }
    },
  },
  flare: {
    duration: 1.8,
    burst: ({ w, h, add }) => radialBurst(add, w, h, 'ember', 40, 0.35, '#ffd08a', [0.006, 0.012], [1, 2]),
    draw: (ctx, p, w, h, color, front) => {
      if (!front) return
      flash(ctx, w, h, color, envelope(p, 0.1) * 0.35)
      ring(ctx, w / 2, h * FOCUS.y, h * (0.1 + p * 0.5), h * 0.01, color, envelope(p))
    },
  },
}

export function signatureSpec(id: SignatureId): SignatureSpec {
  return SIGNATURES[id]
}

function spawnPoint(area: SpawnArea, w: number, h: number, size: number): [number, number] {
  const r = Math.random()
  switch (area) {
    case 'bottom':
      return [Math.random() * w, h * (0.82 + Math.random() * 0.2)]
    case 'top':
      return [Math.random() * w * 1.2 - w * 0.1, -size]
    case 'sides':
      return [r < 0.5 ? -size : Math.random() * w * 0.3, Math.random() * h * 0.7]
    case 'around': {
      const a = Math.random() * TAU
      const radius = h * FOCUS.radius * (0.6 + Math.random() * 0.6)
      return [w * FOCUS.x + Math.cos(a) * radius, h * FOCUS.y + Math.sin(a) * radius]
    }
    default:
      return [Math.random() * w, Math.random() * h]
  }
}

/**
 * The particles and the running signature move of one stage. Call `step` each frame, then `draw`
 * for the back layer and again for the front one.
 */
export class PortraitEffects {
  particles: Particle[] = []
  private due: number[]
  private signature: { spec: SignatureSpec; started: number } | null = null
  time = 0

  private theme: ClassTheme
  private color: string

  constructor(theme: ClassTheme, color: string) {
    this.theme = theme
    this.color = color
    this.due = theme.ambient.map(() => 0)
  }

  /** Changes the class colour of what is still to come. */
  setColor(color: string) {
    this.color = color
  }

  private colorOf(spec: EmitterSpec) {
    return spec.color === 'class' ? this.color : spec.color
  }

  add(p: Partial<Particle> & Pick<Particle, 'kind' | 'x' | 'y'>) {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift()
    this.particles.push({ vx: 0, vy: 0, size: 4, life: 2, age: 0, color: this.color, front: true, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 2, seed: Math.random() * 1000, ...p })
  }

  /** Starts the theme's signature move now (restarting it if it runs). */
  trigger(w: number, h: number) {
    const spec = SIGNATURES[this.theme.signature]
    this.signature = { spec, started: this.time }
    spec.burst({ w, h, color: this.color, add: (p) => this.add(p) })
  }

  /** The running move's progress 0–1, or `null`. */
  signatureProgress(): number | null {
    if (!this.signature) return null
    const p = (this.time - this.signature.started) / this.signature.spec.duration
    return p >= 1 ? null : p
  }

  get fading(): boolean {
    return this.signatureProgress() !== null && !!this.signature?.spec.fadePortrait
  }

  /** Advances by `dt` seconds; `intensity` 1 at rest, more while gathering power. */
  step(dt: number, w: number, h: number, intensity: number) {
    this.time += dt
    if (this.signature && this.signatureProgress() === null) this.signature = null
    this.theme.ambient.forEach((spec, i) => {
      this.due[i] += spec.rate * intensity * dt
      while (this.due[i] >= 1) {
        this.due[i] -= 1
        const size = h * between(spec.size, Math.random())
        const [x, y] = spawnPoint(spec.area, w, h, size)
        this.add({
          kind: spec.kind,
          x,
          y,
          vx: h * between(spec.vx, Math.random()) * (intensity > 1 ? 1.3 : 1),
          vy: h * between(spec.vy, Math.random()) * (intensity > 1 ? 1.3 : 1),
          size,
          life: between(spec.life, Math.random()),
          color: this.colorOf(spec),
          front: spec.front,
        })
      }
    })
    for (const p of this.particles) {
      p.age += dt
      const sway = p.kind === 'leaf' || p.kind === 'petal' || p.kind === 'ash' ? Math.sin(this.time * 1.6 + p.seed) * h * 0.03 : 0
      p.x += (p.vx + sway) * dt
      p.y += p.vy * dt
      p.rot += p.spin * dt
      if (p.kind === 'wisp') p.size *= 1 + dt * 0.12
      if (p.kind === 'spark') p.vy += h * 0.6 * dt
    }
    this.particles = this.particles.filter((p) => p.age < p.life && p.x > -w * 0.3 && p.x < w * 1.3 && p.y > -h * 0.3 && p.y < h * 1.3)
  }

  draw(ctx: Ctx, w: number, h: number, front: boolean) {
    for (const p of this.particles) if (p.front === front) drawParticle(ctx, p, this.time)
    const progress = this.signatureProgress()
    if (progress !== null && this.signature) this.signature.spec.draw(ctx, progress, w, h, this.color, front)
  }
}

/** Fades in over the first fifth of its life and out over the last third. */
function fade(p: Particle) {
  const t = p.age / p.life
  return Math.min(1, t * 5, (1 - t) * 3)
}

function drawParticle(ctx: Ctx, p: Particle, time: number) {
  const alpha = fade(p)
  if (alpha <= 0) return
  const { x, y, size: s, color } = p
  switch (p.kind) {
    case 'ember':
    case 'firefly':
    case 'mote': {
      const twinkle = p.kind === 'firefly' ? 0.5 + 0.5 * Math.sin(time * 4 + p.seed) : p.kind === 'mote' ? 0.6 + 0.4 * Math.sin(time * 3 + p.seed) : 0.75 + 0.25 * Math.sin(time * 12 + p.seed)
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = mix(color, color, 0, alpha * twinkle * 0.22)
      ctx.beginPath()
      ctx.arc(x, y, s * 3, 0, TAU)
      ctx.fill()
      ctx.fillStyle = mix(color, '#ffffff', 0.5, alpha * twinkle)
      ctx.beginPath()
      ctx.arc(x, y, s, 0, TAU)
      ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      break
    }
    case 'wisp': {
      const g = ctx.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, mix(color, color, 0, alpha * 0.22))
      g.addColorStop(1, mix(color, color, 0, 0))
      ctx.fillStyle = g
      ctx.fillRect(x - s, y - s, s * 2, s * 2)
      break
    }
    case 'leaf':
    case 'petal': {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(p.rot)
      ctx.scale(1, Math.abs(Math.sin(time * 2 + p.seed)) * 0.7 + 0.3)
      ctx.globalAlpha = alpha * 0.9
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(0, 0, s, s * (p.kind === 'leaf' ? 0.45 : 0.6), 0, 0, TAU)
      ctx.fill()
      if (p.kind === 'leaf') {
        ctx.strokeStyle = 'rgb(0 0 0 / 0.25)'
        ctx.lineWidth = Math.max(0.5, s * 0.08)
        ctx.beginPath()
        ctx.moveTo(-s, 0)
        ctx.lineTo(s, 0)
        ctx.stroke()
      }
      ctx.restore()
      break
    }
    case 'ash': {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(p.rot)
      ctx.globalAlpha = alpha * 0.7
      ctx.fillStyle = color
      ctx.fillRect(-s, -s * 0.4, s * 2, s * 0.8)
      ctx.restore()
      break
    }
    case 'spark':
    case 'raindrop': {
      const speed = Math.hypot(p.vx, p.vy) || 1
      ctx.globalCompositeOperation = p.kind === 'spark' ? 'lighter' : 'source-over'
      ctx.strokeStyle = p.kind === 'spark' ? mix(color, '#ffffff', 0.5, alpha) : mix(color, color, 0, alpha * 0.35)
      ctx.lineWidth = Math.max(0.6, s * (p.kind === 'spark' ? 0.15 : 0.06))
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - (p.vx / speed) * s, y - (p.vy / speed) * s)
      ctx.stroke()
      ctx.globalCompositeOperation = 'source-over'
      break
    }
    case 'rune': {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.sin(time + p.seed) * 0.3)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      ctx.lineWidth = Math.max(0.8, s * 0.1)
      ctx.strokeStyle = mix(color, '#ffffff', 0.35, alpha * 0.9)
      ctx.beginPath()
      const kind = Math.floor(p.seed) % 4
      if (kind === 0) {
        ctx.moveTo(-s * 0.4, s * 0.5)
        ctx.lineTo(0, -s * 0.5)
        ctx.lineTo(s * 0.4, s * 0.5)
        ctx.moveTo(-s * 0.25, s * 0.1)
        ctx.lineTo(s * 0.25, s * 0.1)
      } else if (kind === 1) {
        ctx.arc(0, 0, s * 0.4, 0.5, TAU - 0.5)
        ctx.moveTo(0, -s * 0.5)
        ctx.lineTo(0, s * 0.5)
      } else if (kind === 2) {
        ctx.moveTo(-s * 0.4, -s * 0.5)
        ctx.lineTo(s * 0.4, s * 0.5)
        ctx.moveTo(s * 0.4, -s * 0.5)
        ctx.lineTo(-s * 0.1, 0)
      } else {
        ctx.moveTo(0, -s * 0.5)
        ctx.lineTo(0, s * 0.5)
        ctx.moveTo(-s * 0.35, -s * 0.15)
        ctx.lineTo(s * 0.35, -s * 0.15)
        ctx.moveTo(-s * 0.25, s * 0.2)
        ctx.lineTo(s * 0.25, s * 0.2)
      }
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'note': {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.sin(time * 2 + p.seed) * 0.2)
      ctx.globalAlpha = alpha
      ctx.fillStyle = ctx.strokeStyle = mix(color, '#ffffff', 0.3)
      ctx.lineWidth = Math.max(0.8, s * 0.08)
      ctx.beginPath()
      ctx.ellipse(0, 0, s * 0.2, s * 0.14, -0.4, 0, TAU)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(s * 0.18, 0)
      ctx.lineTo(s * 0.18, -s * 0.8)
      ctx.quadraticCurveTo(s * 0.5, -s * 0.55, s * 0.42, -s * 0.3)
      ctx.stroke()
      ctx.restore()
      break
    }
  }
}
