/**
 * The living portrait's full-body figure: a dark, painted silhouette in the scene, built from the
 * character sheet and the portrait's colours — not a picture of the character, but their shape.
 *
 * - The class decides the outfit (a warlock's tattered hooded robe, a paladin's plate and cloak, a
 *   monk's wraps …) and the pose: a caster raises the hand the magic gathers in, a warrior lifts the
 *   blade, an archer draws.
 * - The appearance fields and the species tune height, build, hair and age.
 * - The portrait gives the colours: the cloth (its dark tones), the skin and the magic's glow.
 * - Equipped weapons sit in the hands, the shield on the off arm.
 *
 * A small skeleton is posed for the moment (breathing, cloak in the wind, gathering power, the
 * signature move) and the body painted over it. `RimRenderer` adds the rim light — a thin edge
 * of magic light on one side, of moonlight on the other — which is what makes a dark silhouette read.
 */
import type { EndeavourWeaponForm } from '../../vault/endeavourItemTypes'
import type { CharacterFrontmatter } from '../../vault/types'
import { mix, mixHex, noise, shade } from '../token-generator/tokenPaint'
import type { PortraitGear } from './gear'
import type { Palette } from './palette'
import type { ClassTheme } from './theme'

type Ctx = CanvasRenderingContext2D
type Pt = { x: number; y: number }
const TAU = Math.PI * 2

export type Outfit = 'robe' | 'plate' | 'leather' | 'wrap' | 'furs' | 'coat'
export type Stance = 'caster' | 'warrior' | 'archer' | 'brawler' | 'performer' | 'rogue'

/** How the figure looks — derived once per character, see `figureLook`. */
export interface FigureLook {
  outfit: Outfit
  stance: Stance
  hood: boolean
  cloak: 'tattered' | 'flowing' | 'none'
  /** Shoulder width factor, ~0.85 (slight) to ~1.25 (broad). */
  build: number
  /** Height factor, ~0.82 (halfling) to ~1.06 (tall). */
  height: number
  /** A stoop and grey hair. */
  old: boolean
  feminine: boolean
  cloth: string
  trim: string
  skin: string
  hair: string
  metal: string
  glow: string
  glowingEyes: boolean
  /** Glowing runes on face and hands. */
  runes: boolean
  /** In the lead hand (screen left) and the off hand. */
  leadWeapon?: EndeavourWeaponForm
  offWeapon?: EndeavourWeaponForm
  shield: boolean
  /** A lute across the body. */
  instrument: boolean
}

/** The moment: seconds since start, power 0–1 (eased), cast 0–1 (the signature move's swing). */
export interface FigurePose {
  t: number
  power: number
  cast: number
}

interface Kit {
  outfit: Outfit
  stance: Stance
  hood: boolean
  cloak: FigureLook['cloak']
  glowingEyes?: boolean
  runes?: boolean
  instrument?: boolean
}

/** The outfit of each class theme (see `theme.ts`). */
const KITS: Record<string, Kit> = {
  pact: { outfit: 'robe', stance: 'caster', hood: true, cloak: 'tattered', glowingEyes: true, runes: true },
  arcane: { outfit: 'robe', stance: 'caster', hood: true, cloak: 'flowing', runes: true },
  holy: { outfit: 'plate', stance: 'caster', hood: false, cloak: 'flowing' },
  oath: { outfit: 'plate', stance: 'warrior', hood: false, cloak: 'flowing' },
  blade: { outfit: 'plate', stance: 'warrior', hood: false, cloak: 'flowing' },
  command: { outfit: 'plate', stance: 'warrior', hood: false, cloak: 'flowing' },
  fury: { outfit: 'furs', stance: 'brawler', hood: false, cloak: 'none' },
  shadow: { outfit: 'leather', stance: 'rogue', hood: true, cloak: 'tattered' },
  wild: { outfit: 'leather', stance: 'archer', hood: true, cloak: 'flowing' },
  grove: { outfit: 'robe', stance: 'caster', hood: true, cloak: 'tattered' },
  ki: { outfit: 'wrap', stance: 'brawler', hood: false, cloak: 'none' },
  storm: { outfit: 'robe', stance: 'caster', hood: false, cloak: 'flowing', glowingEyes: true, runes: true },
  song: { outfit: 'coat', stance: 'performer', hood: false, cloak: 'flowing', instrument: true },
  forge: { outfit: 'coat', stance: 'warrior', hood: false, cloak: 'none' },
  wanderer: { outfit: 'coat', stance: 'warrior', hood: true, cloak: 'flowing' },
}

const HAIR_COLORS: [RegExp, string][] = [
  [/(wei(ß|ss)|white|silber|silver)/, '#d8d4cc'],
  [/(grau|grey|gray)/, '#8d8a86'],
  [/(blond|gold|stroh|flachs)/, '#c9a35a'],
  [/(rot|red|kupfer|copper|ginger|fuchs)/, '#8e3b1f'],
  [/(schwarz|black|raben)/, '#1a1716'],
  [/(braun|brown|kastanie|chestnut|haselnuss)/, '#4a3122'],
  [/(glatze|kahl|bald|rasiert|shaved)/, 'bald'],
]

const SKIN_TONES: [RegExp, string][] = [
  [/(blass|bleich|pale|fahl)/, '#d9c3ad'],
  [/(dunkel|dark|schwarz|ebony|tief)/, '#5c3b28'],
  [/(braun|brown|oliv|olive|gebräunt|tan|bronze)/, '#9c6b47'],
  [/(grün|green)/, '#6f8a52'],
  [/(grau|grey|gray|asch)/, '#8a8c88'],
  [/(blau|blue)/, '#5b7391'],
  [/(rot|red)/, '#9a4a3a'],
  [/(hell|fair|light)/, '#e0bfa0'],
]

const match = (text: string, table: [RegExp, string][]) => table.find(([re]) => re.test(text))?.[1]

function appearanceText(character: CharacterFrontmatter, key: string): string {
  const field = character.biography?.appearance?.find((f) => f.key === key)?.value ?? ''
  return field.toLowerCase()
}

/** A number in a text such as "1,92 m", "185 cm" or "6'1\"" as metres, if there is one. */
function metres(text: string): number | undefined {
  const cm = /(\d{3})\s*cm/.exec(text)
  if (cm) return Number(cm[1]) / 100
  const m = /(\d)[.,](\d{1,2})\s*m/.exec(text)
  if (m) return Number(`${m[1]}.${m[2]}`)
  return undefined
}

/**
 * The figure for a character: outfit and pose from the class theme, proportions from species and
 * appearance, colours from the portrait's palette, weapons and shield from the equipped gear.
 */
export function figureLook(character: CharacterFrontmatter, theme: ClassTheme, palette: Palette, gear: readonly PortraitGear[], classTint: string): FigureLook {
  const kit = KITS[theme.id] ?? KITS.wanderer
  const species = (character.species ?? '').toLowerCase()
  const free = (character.biography?.appearance_text ?? '').toLowerCase()
  const all = `${free} ${appearanceText(character, 'size')} ${appearanceText(character, 'height')} ${appearanceText(character, 'weight')}`

  let height = 1
  let build = 1
  if (/(zwerg|dwarf)/.test(species)) [height, build] = [0.84, 1.22]
  else if (/(halbling|halfling|gnom|gnome|kobold)/.test(species)) [height, build] = [0.8, 0.95]
  else if (/(goliath|ork|orc|riese|giant|firbolg)/.test(species)) [height, build] = [1.05, 1.2]
  else if (/(elf|elb)/.test(species)) build = 0.92
  const m = metres(all)
  if (m) height = Math.max(0.78, Math.min(1.06, height * (0.75 + m * 0.14)))
  else if (/(groß|gross|tall|hoch)/.test(all)) height = Math.min(1.06, height * 1.04)
  else if (/(klein|small|short)/.test(all)) height *= 0.92
  if (/(kräftig|muskul|stämmig|breit|massig|broad|stocky|muscular|heavy|bullig)/.test(all)) build *= 1.12
  else if (/(schlank|hager|dünn|drahtig|slim|thin|gaunt|lean|zierlich)/.test(all)) build *= 0.9

  const ageText = `${appearanceText(character, 'age')} ${free}`
  const years = Number(/(\d{2,4})/.exec(appearanceText(character, 'age'))?.[1] ?? NaN)
  const old = /(alt|greis|old|elderly|betagt)/.test(ageText) || (Number.isFinite(years) && years >= 60 && !/(elf|elb|zwerg|dwarf)/.test(species))
  const gender = `${appearanceText(character, 'gender')} ${free}`
  const feminine = /(weiblich|female|frau|woman|\bsie\b)/.test(gender)

  const hairText = `${appearanceText(character, 'hair')} ${free}`
  const hair = match(hairText, HAIR_COLORS) ?? (old ? '#b7b2aa' : mixHex(palette.cloth ?? palette.base, '#2a1d14', 0.6))
  const skin = match(`${appearanceText(character, 'skin')}`, SKIN_TONES) ?? palette.skin ?? '#b58a6a'

  const weapons = gear.filter((g) => g.kind === 'weapon').map((g) => g.form ?? 'sword')
  const caster = kit.stance === 'caster'
  // A caster's lead hand holds the magic; a staff or wand goes to the other one.
  const lead = caster ? undefined : kit.stance === 'archer' ? (weapons.find((f) => f === 'bow' || f === 'crossbow') ?? weapons[0]) : weapons[0]
  const rest = weapons.filter((_, i) => (caster ? true : i !== weapons.indexOf(lead as EndeavourWeaponForm)))
  const shield = gear.some((g) => g.kind === 'shield')

  const cloth = mixHex(palette.cloth ?? palette.base, '#0b0a0d', 0.35)
  return {
    ...kit,
    build,
    height,
    old,
    feminine,
    cloth,
    trim: mixHex(classTint, '#a08a5a', 0.5),
    skin: mixHex(skin, '#000000', 0.18),
    hair: hair === 'bald' ? skin : old && !match(hairText, HAIR_COLORS) ? '#b7b2aa' : hair,
    metal: mixHex('#7d828c', cloth, 0.35),
    glow: palette.accent,
    glowingEyes: kit.glowingEyes ?? false,
    runes: kit.runes ?? false,
    instrument: kit.instrument ?? false,
    leadWeapon: lead,
    offWeapon: shield && !caster ? undefined : rest[0],
    shield,
  }
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

/** Hand targets from the shoulder, in figure heights: at rest, gathering power, mid-move. */
type ArmPlan = { rest: [number, number]; power: [number, number]; cast: [number, number] }

const STANCES: Record<Stance, { lead: ArmPlan; off: ArmPlan }> = {
  caster: {
    lead: { rest: [-0.12, 0.23], power: [-0.24, 0.03], cast: [-0.31, -0.08] },
    off: { rest: [0.05, 0.3], power: [0.08, 0.27], cast: [0.11, 0.22] },
  },
  warrior: {
    lead: { rest: [-0.07, 0.29], power: [-0.15, 0.05], cast: [-0.2, -0.2] },
    off: { rest: [0.07, 0.26], power: [0.11, 0.18], cast: [0.1, 0.16] },
  },
  archer: {
    lead: { rest: [-0.06, 0.29], power: [-0.27, 0.07], cast: [-0.31, 0.05] },
    off: { rest: [0.05, 0.3], power: [0.0, 0.09], cast: [0.07, 0.07] },
  },
  brawler: {
    lead: { rest: [-0.08, 0.26], power: [-0.08, 0.07], cast: [-0.31, 0.03] },
    off: { rest: [0.08, 0.26], power: [0.06, 0.09], cast: [0.04, 0.11] },
  },
  performer: {
    lead: { rest: [-0.1, 0.17], power: [-0.11, 0.15], cast: [-0.12, 0.12] },
    off: { rest: [0.03, 0.21], power: [0.03, 0.2], cast: [0.03, 0.19] },
  },
  rogue: {
    lead: { rest: [-0.08, 0.27], power: [-0.17, 0.12], cast: [-0.27, 0.0] },
    off: { rest: [0.09, 0.27], power: [0.16, 0.13], cast: [0.21, 0.05] },
  },
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)

/** Two-bone IK: the elbow for a hand at `target`, bending to the side `outward` (−1 left, +1 right). */
export function solveElbow(shoulder: Pt, target: Pt, upper: number, fore: number, outward: number): { elbow: Pt; hand: Pt } {
  const d = Math.max(Math.abs(upper - fore) + 1e-3, Math.min(upper + fore - 1e-3, dist(shoulder, target)))
  const angle = Math.atan2(target.y - shoulder.y, target.x - shoulder.x)
  const hand = { x: shoulder.x + Math.cos(angle) * d, y: shoulder.y + Math.sin(angle) * d }
  const bend = Math.acos(Math.max(-1, Math.min(1, (upper * upper + d * d - fore * fore) / (2 * upper * d))))
  const a = { x: shoulder.x + Math.cos(angle + bend) * upper, y: shoulder.y + Math.sin(angle + bend) * upper }
  const b = { x: shoulder.x + Math.cos(angle - bend) * upper, y: shoulder.y + Math.sin(angle - bend) * upper }
  // Elbows point outwards, and down rather than up.
  const score = (p: Pt) => p.x * outward + p.y * 0.35
  return { elbow: score(a) >= score(b) ? a : b, hand }
}

export interface Skeleton {
  H: number
  ground: number
  hip: Pt
  neck: Pt
  head: Pt
  headR: number
  shoulders: [Pt, Pt]
  elbows: [Pt, Pt]
  hands: [Pt, Pt]
  knees: [Pt, Pt]
  feet: [Pt, Pt]
  /** Wind on cloth, −1…1. */
  wind: number
}

/** The posed skeleton: index 0 is the lead side (screen left), 1 the off side. */
export function poseSkeleton(w: number, h: number, look: FigureLook, pose: FigurePose): Skeleton {
  const H = h * 0.8 * look.height
  const ground = h * 0.955
  const cx = w * 0.5
  const { t, power, cast } = pose
  const breath = Math.sin(t * 1.25) * H * 0.004 * (1 + power)
  const stoop = look.old ? 0.02 : 0
  const lean = -cast * H * (look.stance === 'brawler' || look.stance === 'warrior' ? 0.03 : 0.015) - stoop * H * 0.6
  const crouch = (look.stance === 'rogue' || look.stance === 'brawler' ? power * 0.03 : 0) * H

  const hip = { x: cx, y: ground - H * 0.48 + crouch }
  const neck = { x: cx + lean, y: ground - H * 0.83 + crouch * 0.8 + breath + stoop * H }
  const headR = H * 0.057
  const head = { x: neck.x + lean * 0.3 - stoop * H * 0.4, y: neck.y - H * 0.068 + stoop * H * 0.4 }
  const sw = H * 0.108 * look.build * (look.feminine ? 0.9 : 1)
  const shoulders: [Pt, Pt] = [
    { x: neck.x - sw, y: neck.y + H * 0.028 - breath * 0.5 },
    { x: neck.x + sw, y: neck.y + H * 0.028 - breath * 0.5 },
  ]
  const plan = STANCES[look.stance]
  const upper = H * 0.165
  const fore = H * 0.155
  const sway = Math.sin(t * 0.8) * H * 0.006
  const arms = ([plan.lead, plan.off] as const).map((arm, i) => {
    const rest = { x: arm.rest[0] * H, y: arm.rest[1] * H }
    const pw = { x: arm.power[0] * H, y: arm.power[1] * H }
    const cs = { x: arm.cast[0] * H, y: arm.cast[1] * H }
    let off = lerpPt(lerpPt(rest, pw, power), cs, cast)
    // The performer strums; everyone else sways a little.
    if (look.stance === 'performer' && i === 1) off = { x: off.x, y: off.y + Math.sin(t * (6 + power * 6)) * H * 0.012 }
    else off = { x: off.x + sway * (i ? -1 : 1), y: off.y + Math.cos(t * 0.8 + i) * H * 0.004 }
    const s = shoulders[i]
    return solveElbow(s, { x: s.x + off.x, y: s.y + off.y }, upper, fore, i === 0 ? -1 : 1)
  })
  const stanceWidth = H * (look.stance === 'brawler' || look.stance === 'warrior' ? 0.085 : 0.065) * (1 + power * 0.25)
  const feet: [Pt, Pt] = [
    { x: cx - stanceWidth, y: ground },
    { x: cx + stanceWidth * 0.9, y: ground },
  ]
  const knees: [Pt, Pt] = [
    { x: lerp(hip.x - H * 0.05, feet[0].x, 0.5) - H * 0.008, y: lerp(hip.y, ground, 0.5) },
    { x: lerp(hip.x + H * 0.05, feet[1].x, 0.5) + H * 0.008, y: lerp(hip.y, ground, 0.5) },
  ]
  const wind = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.9 + 1) * 0.25 + power * 0.4
  return {
    H,
    ground,
    hip,
    neck,
    head,
    headR,
    shoulders,
    elbows: [arms[0].elbow, arms[1].elbow],
    hands: [arms[0].hand, arms[1].hand],
    knees,
    feet,
    wind,
  }
}

// ── Painting helpers ─────────────────────────────────────────────────────────

/** A limb from `a` to `b`, `wa` wide at `a` and `wb` at `b`, with round ends. */
function limb(ctx: Ctx, a: Pt, b: Pt, wa: number, wb: number, fill: string | CanvasGradient) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2
  const [cx, cy] = [Math.cos(ang), Math.sin(ang)]
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(a.x + cx * wa, a.y + cy * wa)
  ctx.lineTo(b.x + cx * wb, b.y + cy * wb)
  ctx.arc(b.x, b.y, wb, ang, ang + Math.PI)
  ctx.lineTo(a.x - cx * wa, a.y - cy * wa)
  ctx.arc(a.x, a.y, wa, ang + Math.PI, ang + TAU)
  ctx.closePath()
  ctx.fill()
}

/** A torn hem from `x0` to `x1` around `y`: rags of different lengths, moving in the wind. */
function raggedHem(ctx: Ctx, x0: number, x1: number, y: number, depth: number, seed: number, t: number, wind: number, tattered: boolean) {
  const n = tattered ? 14 : 7
  for (let i = 1; i <= n; i++) {
    const f = i / n
    const x = lerp(x0, x1, f)
    const flutter = Math.sin(t * 2.2 + i * 1.7 + seed) * depth * 0.18 + wind * depth * 0.25
    if (tattered) {
      const len = depth * (0.35 + noise(seed + i * 7.3) * 0.9)
      const mid = lerp(x0, x1, f - 0.5 / n)
      ctx.lineTo(mid + flutter, y + len)
      ctx.lineTo(x + flutter * 0.4, y + len * (0.15 + noise(seed + i * 3.1) * 0.3))
    } else {
      ctx.quadraticCurveTo(lerp(x0, x1, f - 0.5 / n) + flutter, y + depth * (0.55 + Math.sin(i * 1.3 + seed) * 0.2), x, y + depth * 0.1)
    }
  }
}

function clothGradient(ctx: Ctx, top: number, bottom: number, color: string, lift = 0.12) {
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  g.addColorStop(0, shade(color, lift))
  g.addColorStop(1, shade(color, -0.35))
  return g
}

function metalGradient(ctx: Ctx, x0: number, x1: number, color: string) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0)
  g.addColorStop(0, shade(color, -0.45))
  g.addColorStop(0.35, shade(color, 0.25))
  g.addColorStop(0.55, shade(color, -0.1))
  g.addColorStop(1, shade(color, -0.55))
  return g
}

function glowDot(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  if (alpha <= 0 || r <= 0) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, mix(color, '#ffffff', 0.55, alpha))
  g.addColorStop(0.25, mix(color, color, 0, alpha * 0.55))
  g.addColorStop(1, mix(color, color, 0, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
  ctx.restore()
}

// ── Body parts ───────────────────────────────────────────────────────────────

function drawCloak(ctx: Ctx, s: Skeleton, look: FigureLook, t: number) {
  if (look.cloak === 'none') return
  const { H, ground, wind } = s
  const [l, r] = s.shoulders
  const spread = H * (look.cloak === 'tattered' ? 0.2 : 0.17) * look.build
  const hemY = ground - H * (look.cloak === 'tattered' ? 0.06 : 0.04)
  ctx.beginPath()
  ctx.moveTo(l.x + H * 0.01, l.y - H * 0.015)
  ctx.quadraticCurveTo(l.x - spread * 0.6 + wind * H * 0.02, lerp(l.y, hemY, 0.5), l.x - spread + wind * H * 0.04, hemY)
  raggedHem(ctx, l.x - spread + wind * H * 0.04, r.x + spread + wind * H * 0.06, hemY, H * 0.06, 11, t, wind, look.cloak === 'tattered')
  ctx.quadraticCurveTo(r.x + spread * 0.6 + wind * H * 0.03, lerp(r.y, hemY, 0.5), r.x - H * 0.01, r.y - H * 0.015)
  ctx.closePath()
  ctx.fillStyle = clothGradient(ctx, l.y, ground, mixHex(look.cloth, '#000000', 0.25), 0.05)
  ctx.fill()
}

function drawLegs(ctx: Ctx, s: Skeleton, look: FigureLook) {
  const { H } = s
  const leg = look.outfit === 'plate' ? metalGradient(ctx, s.hip.x - H * 0.1, s.hip.x + H * 0.1, look.metal) : clothGradient(ctx, s.hip.y, s.ground, mixHex(look.cloth, '#000000', 0.1), 0)
  const thigh = H * (look.outfit === 'wrap' ? 0.05 : 0.04) * look.build
  for (const i of [0, 1] as const) {
    const hip = { x: s.hip.x + (i ? 1 : -1) * H * 0.045 * look.build, y: s.hip.y }
    limb(ctx, hip, s.knees[i], thigh, thigh * 0.78, leg)
    limb(ctx, s.knees[i], s.feet[i], thigh * 0.78, thigh * 0.55, leg)
    // Boots.
    const foot = s.feet[i]
    ctx.fillStyle = shade('#2a1f18', -0.2)
    ctx.beginPath()
    ctx.ellipse(foot.x + (i ? 1 : -1) * H * 0.012, foot.y - H * 0.012, H * 0.034, H * 0.016, 0, 0, TAU)
    ctx.fill()
    limb(ctx, lerpPt(s.knees[i], foot, 0.55), { x: foot.x, y: foot.y - H * 0.012 }, thigh * 0.62, thigh * 0.62, '#1d1612')
  }
}

function drawTorso(ctx: Ctx, s: Skeleton, look: FigureLook, t: number) {
  const { H, ground, wind } = s
  const [l, r] = s.shoulders
  const waist = H * 0.075 * look.build * (look.feminine ? 0.85 : 1)
  const waistY = s.hip.y - H * 0.06
  const body = () => {
    ctx.beginPath()
    ctx.moveTo(l.x, l.y - H * 0.01)
    ctx.quadraticCurveTo(s.neck.x, s.neck.y - H * 0.01, r.x, r.y - H * 0.01)
    ctx.quadraticCurveTo(r.x + H * 0.008, lerp(r.y, waistY, 0.5), s.hip.x + waist, waistY)
    ctx.lineTo(s.hip.x + waist * 1.05, s.hip.y + H * 0.02)
    ctx.lineTo(s.hip.x - waist * 1.05, s.hip.y + H * 0.02)
    ctx.lineTo(s.hip.x - waist, waistY)
    ctx.quadraticCurveTo(l.x - H * 0.008, lerp(l.y, waistY, 0.5), l.x, l.y - H * 0.01)
    ctx.closePath()
  }

  if (look.outfit === 'robe' || look.outfit === 'coat') {
    // A long garment from the shoulders to the hem.
    const hemY = look.outfit === 'robe' ? ground - H * 0.03 : s.knees[0].y + H * 0.03
    const flare = H * (look.outfit === 'robe' ? 0.17 : 0.13) * look.build
    ctx.beginPath()
    ctx.moveTo(l.x, l.y - H * 0.01)
    ctx.quadraticCurveTo(s.neck.x, s.neck.y - H * 0.01, r.x, r.y - H * 0.01)
    ctx.quadraticCurveTo(r.x + H * 0.01, waistY, s.hip.x + flare + wind * H * 0.015, hemY)
    raggedHem(ctx, s.hip.x + flare + wind * H * 0.015, s.hip.x - flare + wind * H * 0.01, hemY, H * 0.05, 3, t, wind, look.cloak === 'tattered' || look.outfit === 'robe')
    ctx.quadraticCurveTo(l.x - H * 0.01, waistY, l.x, l.y - H * 0.01)
    ctx.closePath()
    ctx.fillStyle = clothGradient(ctx, l.y, ground, look.cloth)
    ctx.fill()
    // Folds.
    ctx.strokeStyle = shade(look.cloth, -0.5, 0.6)
    ctx.lineWidth = Math.max(1, H * 0.004)
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath()
      ctx.moveTo(s.hip.x + k * waist * 0.4, waistY + H * 0.02)
      ctx.quadraticCurveTo(s.hip.x + k * flare * 0.35 + wind * H * 0.01, lerp(waistY, hemY, 0.6), s.hip.x + k * flare * 0.55 + wind * H * 0.015, hemY)
      ctx.stroke()
    }
    if (look.outfit === 'coat') {
      // Open front: the shirt beneath.
      ctx.fillStyle = shade(look.cloth, 0.12)
      ctx.beginPath()
      ctx.moveTo(s.neck.x - H * 0.025, s.neck.y + H * 0.02)
      ctx.lineTo(s.neck.x + H * 0.025, s.neck.y + H * 0.02)
      ctx.lineTo(s.hip.x + H * 0.02, waistY)
      ctx.lineTo(s.hip.x - H * 0.02, waistY)
      ctx.closePath()
      ctx.fill()
    }
  } else if (look.outfit === 'plate') {
    body()
    ctx.fillStyle = metalGradient(ctx, l.x - H * 0.02, r.x + H * 0.02, look.metal)
    ctx.fill()
    // Tabard down the middle, with the class's sign.
    ctx.fillStyle = clothGradient(ctx, s.neck.y, s.knees[0].y, look.cloth, 0.2)
    ctx.beginPath()
    ctx.moveTo(s.neck.x - H * 0.04, s.neck.y + H * 0.05)
    ctx.lineTo(s.neck.x + H * 0.04, s.neck.y + H * 0.05)
    ctx.lineTo(s.hip.x + H * 0.045 + wind * H * 0.01, s.knees[0].y + H * 0.02)
    ctx.lineTo(s.hip.x - H * 0.045 + wind * H * 0.01, s.knees[0].y + H * 0.02)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = shade(look.trim, 0, 0.8)
    ctx.lineWidth = Math.max(1, H * 0.004)
    ctx.stroke()
    ctx.fillStyle = look.trim
    ctx.beginPath()
    ctx.arc(s.neck.x, lerp(s.neck.y, waistY, 0.45), H * 0.018, 0, TAU)
    ctx.fill()
    // Skirt plates.
    for (const side of [-1, 1]) {
      ctx.fillStyle = metalGradient(ctx, s.hip.x + side * H * 0.1, s.hip.x, look.metal)
      ctx.beginPath()
      ctx.moveTo(s.hip.x + side * H * 0.045, s.hip.y - H * 0.01)
      ctx.lineTo(s.hip.x + side * waist * 1.25, s.hip.y - H * 0.01)
      ctx.lineTo(s.hip.x + side * waist * 1.35, s.hip.y + H * 0.08)
      ctx.lineTo(s.hip.x + side * H * 0.05, s.hip.y + H * 0.07)
      ctx.closePath()
      ctx.fill()
    }
  } else {
    // Leather, wraps, furs: a fitted top.
    body()
    const bare = look.outfit === 'furs'
    ctx.fillStyle = bare ? clothGradient(ctx, l.y, waistY, look.skin, 0.15) : clothGradient(ctx, l.y, s.hip.y, look.cloth, 0.15)
    ctx.fill()
    if (look.outfit === 'leather' || look.outfit === 'wrap') {
      // Tunic or wide trousers' skirt below the belt.
      ctx.fillStyle = clothGradient(ctx, s.hip.y, s.knees[0].y, look.cloth, 0.05)
      ctx.beginPath()
      ctx.moveTo(s.hip.x - waist * 1.05, s.hip.y)
      ctx.lineTo(s.hip.x + waist * 1.05, s.hip.y)
      ctx.lineTo(s.hip.x + waist * 1.4 + wind * H * 0.01, s.hip.y + H * (look.outfit === 'wrap' ? 0.06 : 0.13))
      ctx.lineTo(s.hip.x - waist * 1.4 + wind * H * 0.01, s.hip.y + H * (look.outfit === 'wrap' ? 0.06 : 0.13))
      ctx.closePath()
      ctx.fill()
    }
    // Cross straps.
    ctx.strokeStyle = '#2b1d14'
    ctx.lineWidth = H * 0.012
    ctx.beginPath()
    ctx.moveTo(l.x + H * 0.01, l.y)
    ctx.lineTo(s.hip.x + waist, waistY)
    if (look.outfit === 'leather') {
      ctx.moveTo(r.x - H * 0.01, r.y)
      ctx.lineTo(s.hip.x - waist, waistY)
    }
    ctx.stroke()
  }

  // Belt and buckle.
  ctx.fillStyle = look.outfit === 'wrap' ? look.trim : '#2a1d15'
  ctx.fillRect(s.hip.x - waist * 1.05, waistY + H * 0.025, waist * 2.1, H * (look.outfit === 'wrap' ? 0.03 : 0.022))
  ctx.strokeStyle = shade(look.trim, 0.1)
  ctx.lineWidth = Math.max(1, H * 0.004)
  ctx.beginPath()
  ctx.arc(s.hip.x + H * 0.008, waistY + H * 0.036, H * 0.011, 0, TAU)
  ctx.stroke()

  // Shoulders: pauldrons, a fur mantle or a cowl.
  if (look.outfit === 'plate') {
    for (const p of s.shoulders) {
      ctx.fillStyle = metalGradient(ctx, p.x - H * 0.05, p.x + H * 0.05, look.metal)
      ctx.beginPath()
      ctx.ellipse(p.x, p.y + H * 0.01, H * 0.055 * look.build, H * 0.038, 0, Math.PI, TAU)
      ctx.lineTo(p.x + H * 0.055 * look.build, p.y + H * 0.03)
      ctx.lineTo(p.x - H * 0.055 * look.build, p.y + H * 0.03)
      ctx.closePath()
      ctx.fill()
    }
  } else if (look.outfit === 'furs') {
    ctx.fillStyle = '#3d2a1c'
    ctx.beginPath()
    const n = 18
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI
      const rr = H * (0.16 + noise(i * 3.3) * 0.03) * look.build
      const x = s.neck.x + Math.cos(a) * rr
      const y = s.neck.y + H * 0.04 + Math.sin(a) * H * 0.05
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    for (let i = n; i >= 0; i--) ctx.lineTo(s.neck.x + lerp(-1, 1, i / n) * H * 0.15 * look.build, s.neck.y + H * (0.07 + noise(i * 5.1) * 0.03))
    ctx.closePath()
    ctx.fill()
  }
}

function drawArm(ctx: Ctx, s: Skeleton, look: FigureLook, i: 0 | 1, t: number) {
  const { H } = s
  const sh = s.shoulders[i]
  const el = s.elbows[i]
  const hand = s.hands[i]
  const bareArms = look.outfit === 'furs'
  const bareFore = bareArms || look.outfit === 'wrap'
  const sleeve = look.outfit === 'plate' ? metalGradient(ctx, Math.min(sh.x, hand.x) - H * 0.03, Math.max(sh.x, hand.x) + H * 0.03, look.metal) : clothGradient(ctx, sh.y, hand.y, look.cloth, 0.1)
  const w = H * 0.034 * look.build
  limb(ctx, sh, el, w, w * 0.85, bareArms ? clothGradient(ctx, sh.y, el.y, look.skin, 0.1) : sleeve)
  limb(ctx, el, hand, w * 0.85, w * 0.62, bareFore ? clothGradient(ctx, el.y, hand.y, look.skin, 0.1) : sleeve)
  if (look.outfit === 'robe') {
    // A wide, torn sleeve hanging from the forearm.
    const mid = lerpPt(el, hand, 0.7)
    ctx.fillStyle = clothGradient(ctx, el.y, hand.y + H * 0.08, look.cloth, 0.05)
    ctx.beginPath()
    ctx.moveTo(el.x, el.y)
    ctx.lineTo(mid.x - H * 0.035, mid.y)
    raggedHem(ctx, mid.x - H * 0.035, mid.x + H * 0.035, mid.y + H * 0.01, H * 0.05, 20 + i, t, s.wind, look.cloak === 'tattered')
    ctx.closePath()
    ctx.fill()
  }
  if (look.outfit === 'wrap') {
    ctx.strokeStyle = shade(look.cloth, 0.3, 0.8)
    ctx.lineWidth = Math.max(1, H * 0.004)
    for (let k = 1; k <= 3; k++) {
      const p = lerpPt(el, hand, k / 4)
      ctx.beginPath()
      ctx.arc(p.x, p.y, w * 0.7, 0, Math.PI)
      ctx.stroke()
    }
  }
  // The hand, fingers spread for a caster's open palm.
  ctx.fillStyle = look.outfit === 'plate' ? shade(look.metal, -0.2) : look.skin
  ctx.beginPath()
  ctx.arc(hand.x, hand.y, H * 0.02, 0, TAU)
  ctx.fill()
  if (look.stance === 'caster' && i === 0) {
    const ang = Math.atan2(hand.y - el.y, hand.x - el.x)
    ctx.strokeStyle = look.skin
    ctx.lineCap = 'round'
    ctx.lineWidth = H * 0.008
    for (let k = -2; k <= 2; k++) {
      const a = ang + k * 0.32
      ctx.beginPath()
      ctx.moveTo(hand.x + Math.cos(a) * H * 0.012, hand.y + Math.sin(a) * H * 0.012)
      ctx.lineTo(hand.x + Math.cos(a) * H * 0.036, hand.y + Math.sin(a) * H * 0.036)
      ctx.stroke()
    }
  }
}

function drawHead(ctx: Ctx, s: Skeleton, look: FigureLook, pose: FigurePose) {
  const { head, headR: r, H } = s
  // Neck.
  limb(ctx, { x: s.neck.x, y: s.neck.y + H * 0.01 }, head, r * 0.45, r * 0.45, shade(look.skin, -0.3))
  if (look.hood) {
    // The hood: a peak above the head, falling to a cowl around the shoulders.
    const sway = s.wind * r * 0.15
    ctx.fillStyle = clothGradient(ctx, head.y - r * 1.6, s.neck.y + H * 0.06, look.cloth, 0.12)
    ctx.beginPath()
    ctx.moveTo(head.x - r * 0.15 + sway, head.y - r * 1.75)
    ctx.bezierCurveTo(head.x + r * 1.05, head.y - r * 1.45, head.x + r * 1.5, head.y + r * 0.2, head.x + r * 1.35, head.y + r * 1.2)
    ctx.quadraticCurveTo(s.shoulders[1].x, s.neck.y + H * 0.02, s.shoulders[1].x + r * 0.2, s.neck.y + H * 0.06)
    ctx.lineTo(s.shoulders[0].x - r * 0.2, s.neck.y + H * 0.06)
    ctx.quadraticCurveTo(s.shoulders[0].x, s.neck.y + H * 0.02, head.x - r * 1.35, head.y + r * 1.2)
    ctx.bezierCurveTo(head.x - r * 1.5, head.y + r * 0.2, head.x - r * 1.15, head.y - r * 1.4, head.x - r * 0.15 + sway, head.y - r * 1.75)
    ctx.closePath()
    ctx.fill()
    // The dark opening, the face half-lit from below by the magic.
    ctx.fillStyle = '#070608'
    ctx.beginPath()
    ctx.ellipse(head.x, head.y + r * 0.12, r * 0.72, r * 0.95, 0, 0, TAU)
    ctx.fill()
    const lit = 0.25 + pose.power * 0.35 + pose.cast * 0.3
    const face = ctx.createRadialGradient(head.x - r * 0.1, head.y + r * 0.75, 0, head.x, head.y + r * 0.4, r * 0.9)
    face.addColorStop(0, mix(look.skin, look.glow, 0.25, Math.min(1, lit + 0.3)))
    face.addColorStop(1, mix(look.skin, '#000000', 0.8, 0))
    ctx.fillStyle = face
    ctx.beginPath()
    ctx.ellipse(head.x, head.y + r * 0.3, r * 0.55, r * 0.72, 0, 0, TAU)
    ctx.fill()
  } else {
    // Bare head: face, hair.
    const face = ctx.createLinearGradient(head.x - r, 0, head.x + r, 0)
    face.addColorStop(0, shade(look.skin, 0.1))
    face.addColorStop(1, shade(look.skin, -0.45))
    ctx.fillStyle = face
    ctx.beginPath()
    ctx.ellipse(head.x, head.y, r * 0.8, r, 0, 0, TAU)
    ctx.fill()
    if (look.hair !== look.skin) {
      ctx.fillStyle = clothGradient(ctx, head.y - r, head.y + r * 2, look.hair, 0.1)
      ctx.beginPath()
      ctx.ellipse(head.x, head.y - r * 0.25, r * 0.88, r * 0.85, 0, Math.PI * 0.95, Math.PI * 2.05)
      if (look.feminine) {
        ctx.lineTo(head.x + r * 0.95 + s.wind * r * 0.2, head.y + r * 1.9)
        ctx.lineTo(head.x - r * 0.95 + s.wind * r * 0.2, head.y + r * 1.9)
      }
      ctx.closePath()
      ctx.fill()
    }
    if (!look.glowingEyes) {
      ctx.fillStyle = '#120e0c'
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.ellipse(head.x + side * r * 0.3, head.y + r * 0.02, r * 0.1, r * 0.06, 0, 0, TAU)
        ctx.fill()
      }
    }
  }
  if (look.glowingEyes) {
    const pulse = 0.65 + Math.sin(pose.t * 2.1) * 0.15 + pose.power * 0.2 + pose.cast * 0.3
    for (const side of [-1, 1]) {
      const ex = head.x + side * r * 0.28
      const ey = head.y + r * 0.05
      glowDot(ctx, ex, ey, r * 0.5, look.glow, pulse * 0.6)
      ctx.fillStyle = mix(look.glow, '#ffffff', 0.6, Math.min(1, pulse))
      ctx.beginPath()
      ctx.ellipse(ex, ey, r * 0.1, r * 0.055, 0, 0, TAU)
      ctx.fill()
    }
  }
  if (look.runes) {
    // A rune line down the forehead and a few marks on the cheek.
    const a = 0.35 + Math.sin(pose.t * 1.6) * 0.15 + pose.power * 0.3 + pose.cast * 0.3
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = mix(look.glow, '#ffffff', 0.3, Math.min(1, a))
    ctx.lineWidth = Math.max(1, r * 0.06)
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(head.x, head.y - r * 0.65)
    ctx.lineTo(head.x, head.y - r * 0.2)
    ctx.moveTo(head.x - r * 0.12, head.y - r * 0.5)
    ctx.lineTo(head.x + r * 0.12, head.y - r * 0.5)
    ctx.moveTo(head.x + r * 0.35, head.y + r * 0.35)
    ctx.lineTo(head.x + r * 0.42, head.y + r * 0.6)
    ctx.lineTo(head.x + r * 0.3, head.y + r * 0.75)
    ctx.stroke()
    ctx.restore()
  }
}

/** One weapon held at `hand`, pointing along `dir` (radians). */
function drawWeapon(ctx: Ctx, form: EndeavourWeaponForm, hand: Pt, dir: number, H: number, look: FigureLook, ground: number) {
  const steel = metalGradient(ctx, hand.x - H * 0.02, hand.x + H * 0.02, '#a3a8b0')
  const wood = '#4a3323'
  ctx.save()
  ctx.lineCap = 'round'
  const along = (len: number): Pt => ({ x: hand.x + Math.cos(dir) * len, y: hand.y + Math.sin(dir) * len })
  const back = (len: number): Pt => ({ x: hand.x - Math.cos(dir) * len, y: hand.y - Math.sin(dir) * len })
  const bar = (a: Pt, b: Pt, width: number, color: string | CanvasGradient) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  const perp = dir + Math.PI / 2
  const cross = (at: Pt, half: number, width: number, color: string) => bar({ x: at.x + Math.cos(perp) * half, y: at.y + Math.sin(perp) * half }, { x: at.x - Math.cos(perp) * half, y: at.y - Math.sin(perp) * half }, width, color)
  switch (form) {
    case 'sword':
    case 'dagger': {
      const len = H * (form === 'sword' ? 0.33 : 0.13)
      bar(back(H * 0.035), hand, H * 0.014, '#2b1d14')
      cross(along(H * 0.012), H * (form === 'sword' ? 0.035 : 0.02), H * 0.01, look.trim)
      ctx.fillStyle = steel
      ctx.beginPath()
      const base = along(H * 0.02)
      const tip = along(len)
      const bw = H * (form === 'sword' ? 0.011 : 0.009)
      ctx.moveTo(base.x + Math.cos(perp) * bw, base.y + Math.sin(perp) * bw)
      ctx.lineTo(tip.x, tip.y)
      ctx.lineTo(base.x - Math.cos(perp) * bw, base.y - Math.sin(perp) * bw)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'axe':
    case 'mace': {
      const end = along(H * 0.26)
      bar(back(H * 0.04), end, H * 0.012, wood)
      if (form === 'axe') {
        ctx.fillStyle = steel
        ctx.beginPath()
        const a = along(H * 0.2)
        ctx.moveTo(a.x, a.y)
        ctx.quadraticCurveTo(end.x + Math.cos(perp) * H * 0.09, end.y + Math.sin(perp) * H * 0.09, end.x + Math.cos(dir) * H * 0.02, end.y + Math.sin(dir) * H * 0.02)
        ctx.closePath()
        ctx.fill()
      } else {
        ctx.fillStyle = steel
        ctx.beginPath()
        ctx.arc(end.x, end.y, H * 0.03, 0, TAU)
        ctx.fill()
      }
      break
    }
    case 'staff':
    case 'polearm': {
      // Planted beside the hand, upright.
      const top = { x: hand.x + H * 0.01, y: hand.y - H * 0.42 }
      const foot = { x: hand.x - H * 0.01, y: ground - H * 0.005 }
      bar(foot, top, H * 0.014, wood)
      if (form === 'polearm') {
        ctx.fillStyle = steel
        ctx.beginPath()
        ctx.moveTo(top.x - H * 0.014, top.y)
        ctx.lineTo(top.x, top.y - H * 0.11)
        ctx.lineTo(top.x + H * 0.014, top.y)
        ctx.closePath()
        ctx.fill()
      } else {
        glowDot(ctx, top.x, top.y, H * 0.05, look.glow, 0.5)
        ctx.strokeStyle = wood
        ctx.lineWidth = H * 0.01
        ctx.beginPath()
        ctx.arc(top.x, top.y + H * 0.012, H * 0.02, Math.PI * 1.1, Math.PI * 2.2)
        ctx.stroke()
      }
      break
    }
    case 'bow': {
      // Held upright in the hand.
      const half = H * 0.25
      ctx.strokeStyle = wood
      ctx.lineWidth = H * 0.011
      ctx.beginPath()
      ctx.moveTo(hand.x + H * 0.03, hand.y - half)
      ctx.quadraticCurveTo(hand.x - H * 0.09, hand.y, hand.x + H * 0.03, hand.y + half)
      ctx.stroke()
      break
    }
    case 'crossbow': {
      bar(back(H * 0.03), along(H * 0.14), H * 0.016, wood)
      cross(along(H * 0.11), H * 0.06, H * 0.008, '#5a4a3a')
      break
    }
  }
  ctx.restore()
}

function drawShield(ctx: Ctx, s: Skeleton, look: FigureLook) {
  const { H } = s
  const at = lerpPt(s.elbows[1], s.hands[1], 0.55)
  const r = H * 0.1
  const g = ctx.createRadialGradient(at.x - r * 0.3, at.y - r * 0.3, 0, at.x, at.y, r)
  g.addColorStop(0, shade(look.cloth, 0.3))
  g.addColorStop(1, shade(look.cloth, -0.3))
  ctx.fillStyle = g
  ctx.beginPath()
  // A heater shield.
  ctx.moveTo(at.x - r * 0.85, at.y - r * 0.9)
  ctx.lineTo(at.x + r * 0.85, at.y - r * 0.9)
  ctx.quadraticCurveTo(at.x + r * 0.9, at.y + r * 0.3, at.x, at.y + r * 1.2)
  ctx.quadraticCurveTo(at.x - r * 0.9, at.y + r * 0.3, at.x - r * 0.85, at.y - r * 0.9)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = metalGradient(ctx, at.x - r, at.x + r, look.metal)
  ctx.lineWidth = H * 0.012
  ctx.stroke()
  ctx.fillStyle = look.trim
  ctx.beginPath()
  ctx.arc(at.x, at.y - r * 0.05, r * 0.18, 0, TAU)
  ctx.fill()
}

function drawLute(ctx: Ctx, s: Skeleton) {
  const { H } = s
  const body = { x: s.hip.x + H * 0.04, y: s.hip.y - H * 0.08 }
  ctx.save()
  ctx.translate(body.x, body.y)
  ctx.rotate(-0.75)
  ctx.fillStyle = '#6b4526'
  ctx.beginPath()
  ctx.ellipse(0, 0, H * 0.07, H * 0.055, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#20140c'
  ctx.beginPath()
  ctx.arc(H * 0.01, 0, H * 0.014, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#4a2f1a'
  ctx.fillRect(-H * 0.24, -H * 0.008, H * 0.18, H * 0.016)
  ctx.restore()
}

/** The magic gathering in a caster's open hand: light, and black and coloured smoke curling round it. */
function drawHandMagic(ctx: Ctx, s: Skeleton, look: FigureLook, pose: FigurePose) {
  if (look.stance !== 'caster') return
  const hand = s.hands[0]
  const { H } = s
  const strength = 0.35 + pose.power * 0.45 + pose.cast * 0.6
  glowDot(ctx, hand.x, hand.y, H * (0.07 + strength * 0.07), look.glow, Math.min(1, strength))
  ctx.save()
  ctx.lineCap = 'round'
  for (let k = 0; k < 6; k++) {
    const dark = k % 2 === 1
    const phase = pose.t * (0.9 + k * 0.13) + k * 1.9
    const len = H * (0.08 + strength * 0.08 + noise(k * 9.1) * 0.05)
    ctx.globalCompositeOperation = dark ? 'source-over' : 'lighter'
    ctx.strokeStyle = dark ? `rgb(8 8 10 / ${0.35 + strength * 0.2})` : mix(look.glow, '#ffffff', 0.2, Math.min(1, 0.25 + strength * 0.45))
    ctx.lineWidth = dark ? H * 0.01 : Math.max(1, H * 0.004)
    ctx.beginPath()
    ctx.moveTo(hand.x, hand.y)
    const a = -Math.PI / 2 + Math.sin(phase) * 1.1 + (k - 2.5) * 0.35
    ctx.bezierCurveTo(
      hand.x + Math.cos(a + 0.9) * len * 0.5,
      hand.y + Math.sin(a + 0.9) * len * 0.5,
      hand.x + Math.cos(a - 0.7) * len * 0.8,
      hand.y + Math.sin(a - 0.7) * len * 0.8,
      hand.x + Math.cos(a) * len,
      hand.y + Math.sin(a) * len,
    )
    ctx.stroke()
  }
  ctx.restore()
}

/** Paints the figure (without rim light) for the moment `pose`. */
export function drawFigure(ctx: Ctx, w: number, h: number, look: FigureLook, pose: FigurePose) {
  const s = poseSkeleton(w, h, look, pose)
  const { H } = s
  // Ground shadow.
  const shadow = ctx.createRadialGradient(s.hip.x, s.ground, 0, s.hip.x, s.ground, H * 0.25)
  shadow.addColorStop(0, 'rgb(0 0 0 / 0.55)')
  shadow.addColorStop(1, 'rgb(0 0 0 / 0)')
  ctx.fillStyle = shadow
  ctx.beginPath()
  ctx.ellipse(s.hip.x, s.ground, H * 0.25, H * 0.045, 0, 0, TAU)
  ctx.fill()

  drawCloak(ctx, s, look, pose.t)
  if (look.offWeapon === 'staff' || look.offWeapon === 'polearm') drawWeapon(ctx, look.offWeapon, s.hands[1], 0, H, look, s.ground)
  if (look.outfit !== 'robe') drawLegs(ctx, s, look)
  drawTorso(ctx, s, look, pose.t)
  if (look.instrument) drawLute(ctx, s)
  drawHead(ctx, s, look, pose)
  for (const i of [1, 0] as const) {
    drawArm(ctx, s, look, i, pose.t)
    const form = i === 0 ? look.leadWeapon : look.offWeapon
    if (form && form !== 'staff' && form !== 'polearm' && !(i === 1 && form === 'bow')) {
      const dir = Math.atan2(s.hands[i].y - s.elbows[i].y, s.hands[i].x - s.elbows[i].x)
      drawWeapon(ctx, form, s.hands[i], form === 'bow' ? dir : dir + (i === 0 ? 0.25 : -0.25), H, look, s.ground)
    }
    if (form === 'staff' || form === 'polearm') {
      if (i === 0) drawWeapon(ctx, form, s.hands[0], 0, H, look, s.ground)
    }
  }
  if (look.shield) drawShield(ctx, s, look)
  // The bowstring, drawn back towards the off hand while aiming.
  if (look.leadWeapon === 'bow') {
    const [bowHand, draw] = s.hands
    ctx.strokeStyle = 'rgb(230 225 210 / 0.6)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(bowHand.x + H * 0.03, bowHand.y - H * 0.25)
    ctx.lineTo(draw.x, draw.y)
    ctx.lineTo(bowHand.x + H * 0.03, bowHand.y + H * 0.25)
    ctx.stroke()
  }
  drawHandMagic(ctx, s, look, pose)
}

/** Where the magic hand is, as fractions of the stage — for effects that start there. */
export function handAnchor(w: number, h: number, look: FigureLook, pose: FigurePose): { x: number; y: number } {
  const s = poseSkeleton(w, h, look, pose)
  return { x: s.hands[0].x / w, y: s.hands[0].y / h }
}

/**
 * Draws a body with rim light: `paint` draws it on an offscreen canvas, then its edge on the
 * magic's side (left) is lit in `glow` and the other edge in pale moonlight. Used for the drawn
 * figure and for the cut-out portrait alike.
 */
export class RimRenderer {
  private body: HTMLCanvasElement
  private rim: HTMLCanvasElement

  constructor(makeCanvas: () => HTMLCanvasElement) {
    this.body = makeCanvas()
    this.rim = makeCanvas()
  }

  render(ctx: Ctx, w: number, h: number, ratio: number, paint: (body: Ctx) => void, glow: string, strength: number, edgeWidth = 0.004) {
    const pw = Math.max(1, Math.round(w * ratio))
    const ph = Math.max(1, Math.round(h * ratio))
    for (const c of [this.body, this.rim]) {
      if (c.width !== pw || c.height !== ph) {
        c.width = pw
        c.height = ph
      }
    }
    const body = this.body.getContext('2d')
    const rim = this.rim.getContext('2d')
    if (!body || !rim) return
    body.setTransform(1, 0, 0, 1, 0, 0)
    body.clearRect(0, 0, pw, ph)
    body.setTransform(ratio, 0, 0, ratio, 0, 0)
    paint(body)

    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, pw, ph)
    ctx.drawImage(this.body, 0, 0)
    // A thin rim: thick, it reads as a sticker's white border.
    const edge = Math.max(1, ph * edgeWidth)
    for (const [color, dx, dy, alpha] of [
      [glow, edge, edge * 0.3, strength],
      ['#b9c6d8', -edge * 0.8, edge * 0.5, strength * 0.35],
    ] as const) {
      rim.globalCompositeOperation = 'source-over'
      rim.setTransform(1, 0, 0, 1, 0, 0)
      rim.clearRect(0, 0, pw, ph)
      rim.drawImage(this.body, 0, 0)
      rim.globalCompositeOperation = 'source-in'
      rim.fillStyle = color
      rim.fillRect(0, 0, pw, ph)
      // Keep only the edge facing away from the shift: the lit rim.
      rim.globalCompositeOperation = 'destination-out'
      rim.drawImage(this.body, dx, dy)
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
      ctx.drawImage(this.rim, 0, 0)
    }
    ctx.restore()
  }
}
