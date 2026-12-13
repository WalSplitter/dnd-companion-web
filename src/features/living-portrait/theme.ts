/**
 * What the living portrait looks like for a class: the scene behind the character, the particles
 * drifting around them, and the one signature move the "Signature" button plays. Unknown classes get
 * the wanderer — dusk hills, embers and fog.
 */
import type { TranslationKey } from '../../i18n/useI18n'

export type SceneId = 'ruins' | 'tower' | 'cathedral' | 'battlefield' | 'rooftops' | 'forest' | 'grove' | 'peaks' | 'storm' | 'tavern' | 'workshop' | 'hills'

export type ParticleKind = 'ember' | 'wisp' | 'mote' | 'leaf' | 'petal' | 'rune' | 'note' | 'spark' | 'firefly' | 'ash' | 'raindrop'

export type SignatureId = 'eldritch' | 'arcaneCircle' | 'holyBeam' | 'smite' | 'bladeStorm' | 'rage' | 'vanish' | 'volley' | 'wildGrowth' | 'kiWave' | 'chaosBolt' | 'encore' | 'overdrive' | 'warHorn' | 'flare'

/** Where new particles appear. */
export type SpawnArea = 'bottom' | 'top' | 'everywhere' | 'sides' | 'around'

export interface EmitterSpec {
  kind: ParticleKind
  /** New particles per second at rest; "Gather power" multiplies it. */
  rate: number
  area: SpawnArea
  /** Velocity in fractions of the stage height per second, [min, max]. */
  vx: [number, number]
  vy: [number, number]
  /** Size in fractions of the stage height, [min, max]. */
  size: [number, number]
  /** Seconds, [min, max]. */
  life: [number, number]
  /** In front of the portrait, or behind it. */
  front: boolean
  /** `class` = the theme colour; else a fixed colour. */
  color: 'class' | string
}

export interface ClassTheme {
  id: string
  scene: SceneId
  ambient: EmitterSpec[]
  signature: SignatureId
  /** The signature move's name, for its button. */
  signatureLabel: TranslationKey
}

const embers = (rate = 10, front = true): EmitterSpec => ({ kind: 'ember', rate, area: 'bottom', vx: [-0.03, 0.03], vy: [-0.16, -0.07], size: [0.004, 0.009], life: [2.5, 5], front, color: '#ffb35a' })
const fog = (rate = 1.4, color = '#c9d2dc'): EmitterSpec => ({ kind: 'wisp', rate, area: 'bottom', vx: [-0.03, 0.03], vy: [-0.015, -0.005], size: [0.18, 0.32], life: [6, 10], front: false, color })
const motes = (rate = 8, color: EmitterSpec['color'] = '#fff3c4'): EmitterSpec => ({ kind: 'mote', rate, area: 'everywhere', vx: [-0.01, 0.01], vy: [-0.02, 0.02], size: [0.003, 0.007], life: [3, 6], front: true, color })

const THEMES: Record<string, ClassTheme> = {
  pact: {
    id: 'pact',
    scene: 'ruins',
    ambient: [
      fog(1.6, '#7d8a76'),
      { kind: 'wisp', rate: 3, area: 'around', vx: [-0.02, 0.02], vy: [-0.07, -0.03], size: [0.05, 0.11], life: [2.5, 4.5], front: true, color: 'class' },
      { kind: 'mote', rate: 6, area: 'around', vx: [-0.02, 0.02], vy: [-0.08, -0.03], size: [0.003, 0.006], life: [2, 4], front: true, color: 'class' },
    ],
    signature: 'eldritch',
    signatureLabel: 'portrait.sig.eldritch',
  },
  arcane: {
    id: 'arcane',
    scene: 'tower',
    ambient: [
      { kind: 'rune', rate: 1.6, area: 'around', vx: [-0.01, 0.01], vy: [-0.04, -0.015], size: [0.018, 0.03], life: [3, 5], front: true, color: 'class' },
      motes(7, 'class'),
    ],
    signature: 'arcaneCircle',
    signatureLabel: 'portrait.sig.arcaneCircle',
  },
  holy: {
    id: 'holy',
    scene: 'cathedral',
    ambient: [motes(12), { kind: 'mote', rate: 4, area: 'top', vx: [-0.005, 0.005], vy: [0.02, 0.05], size: [0.004, 0.008], life: [4, 7], front: true, color: '#ffe8a3' }],
    signature: 'holyBeam',
    signatureLabel: 'portrait.sig.holyBeam',
  },
  oath: {
    id: 'oath',
    scene: 'cathedral',
    ambient: [motes(10), embers(4)],
    signature: 'smite',
    signatureLabel: 'portrait.sig.smite',
  },
  blade: {
    id: 'blade',
    scene: 'battlefield',
    ambient: [embers(12), { kind: 'ash', rate: 5, area: 'top', vx: [0.01, 0.04], vy: [0.02, 0.05], size: [0.003, 0.006], life: [4, 7], front: true, color: '#8a8580' }, fog(0.8, '#6b5a4a')],
    signature: 'bladeStorm',
    signatureLabel: 'portrait.sig.bladeStorm',
  },
  command: {
    id: 'command',
    scene: 'battlefield',
    ambient: [embers(8), fog(1, '#6b5a4a')],
    signature: 'warHorn',
    signatureLabel: 'portrait.sig.warHorn',
  },
  fury: {
    id: 'fury',
    scene: 'battlefield',
    ambient: [embers(20), { kind: 'ash', rate: 6, area: 'top', vx: [0.01, 0.05], vy: [0.03, 0.06], size: [0.003, 0.007], life: [3, 6], front: true, color: '#6f6660' }],
    signature: 'rage',
    signatureLabel: 'portrait.sig.rage',
  },
  shadow: {
    id: 'shadow',
    scene: 'rooftops',
    ambient: [
      fog(2.2, '#4a5060'),
      { kind: 'raindrop', rate: 26, area: 'top', vx: [-0.04, -0.02], vy: [0.9, 1.2], size: [0.02, 0.035], life: [0.8, 1.2], front: true, color: '#9fb0c8' },
    ],
    signature: 'vanish',
    signatureLabel: 'portrait.sig.vanish',
  },
  wild: {
    id: 'wild',
    scene: 'forest',
    ambient: [
      { kind: 'leaf', rate: 2.5, area: 'top', vx: [0.01, 0.05], vy: [0.03, 0.07], size: [0.012, 0.02], life: [6, 9], front: true, color: '#8fae4a' },
      { kind: 'firefly', rate: 3, area: 'everywhere', vx: [-0.02, 0.02], vy: [-0.02, 0.02], size: [0.004, 0.007], life: [3, 6], front: true, color: '#e8f58a' },
      fog(1, '#9fb59a'),
    ],
    signature: 'volley',
    signatureLabel: 'portrait.sig.volley',
  },
  grove: {
    id: 'grove',
    scene: 'grove',
    ambient: [
      { kind: 'leaf', rate: 3, area: 'top', vx: [0.0, 0.04], vy: [0.03, 0.06], size: [0.012, 0.02], life: [6, 9], front: true, color: 'class' },
      { kind: 'firefly', rate: 5, area: 'everywhere', vx: [-0.02, 0.02], vy: [-0.02, 0.02], size: [0.004, 0.007], life: [3, 6], front: true, color: '#e8f58a' },
    ],
    signature: 'wildGrowth',
    signatureLabel: 'portrait.sig.wildGrowth',
  },
  ki: {
    id: 'ki',
    scene: 'peaks',
    ambient: [
      { kind: 'petal', rate: 3, area: 'sides', vx: [0.03, 0.08], vy: [0.01, 0.04], size: [0.008, 0.013], life: [5, 8], front: true, color: '#f4b8c8' },
      fog(1.2, '#e4e8ef'),
    ],
    signature: 'kiWave',
    signatureLabel: 'portrait.sig.kiWave',
  },
  storm: {
    id: 'storm',
    scene: 'storm',
    ambient: [
      { kind: 'spark', rate: 6, area: 'around', vx: [-0.12, 0.12], vy: [-0.12, 0.12], size: [0.01, 0.02], life: [0.25, 0.6], front: true, color: 'class' },
      embers(6),
    ],
    signature: 'chaosBolt',
    signatureLabel: 'portrait.sig.chaosBolt',
  },
  song: {
    id: 'song',
    scene: 'tavern',
    ambient: [{ kind: 'note', rate: 1.4, area: 'around', vx: [-0.02, 0.03], vy: [-0.06, -0.03], size: [0.03, 0.045], life: [3, 5], front: true, color: 'class' }, motes(6, '#ffd79a')],
    signature: 'encore',
    signatureLabel: 'portrait.sig.encore',
  },
  forge: {
    id: 'forge',
    scene: 'workshop',
    ambient: [{ kind: 'spark', rate: 8, area: 'bottom', vx: [-0.15, 0.15], vy: [-0.35, -0.15], size: [0.008, 0.016], life: [0.5, 1.1], front: true, color: '#ffc46b' }, embers(6)],
    signature: 'overdrive',
    signatureLabel: 'portrait.sig.overdrive',
  },
  wanderer: {
    id: 'wanderer',
    scene: 'hills',
    ambient: [embers(6), fog(1.2)],
    signature: 'flare',
    signatureLabel: 'portrait.sig.flare',
  },
}

/** Matched on the start of the class name — the Endeavour classes and the 5e ones, German and English. */
const CLASS_THEMES: [RegExp, string][] = [
  [/^(hexenmeister|warlock|fluchwirker)/, 'pact'],
  [/^(arkanist|magier|wizard)/, 'arcane'],
  [/^(kleriker|cleric)/, 'holy'],
  [/^(paladin)/, 'oath'],
  [/^(krieger|k[äa]mpfer|fighter)/, 'blade'],
  [/^(taktiker)/, 'command'],
  [/^(barbar|berserker)/, 'fury'],
  [/^(gauner|schurke|rogue)/, 'shadow'],
  [/^(waldl[äa]ufer|ranger)/, 'wild'],
  [/^(druide|druid|naturalist)/, 'grove'],
  [/^(m[öo]nch|monk)/, 'ki'],
  [/^(zauberer|sorcerer)/, 'storm'],
  [/^(barde|bard)/, 'song'],
  [/^(magieschmied|artificer)/, 'forge'],
]

/** The theme for a character's (first) class — the wanderer's when the class is unknown. */
export function themeForClass(className: string | undefined): ClassTheme {
  const name = (className ?? '').trim().toLowerCase()
  const id = CLASS_THEMES.find(([pattern]) => pattern.test(name))?.[1] ?? 'wanderer'
  return THEMES[id]
}

export const ALL_THEMES: readonly ClassTheme[] = Object.values(THEMES)
