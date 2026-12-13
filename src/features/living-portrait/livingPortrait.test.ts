import { describe, expect, it } from 'vitest'
import { en } from '../../i18n/en'
import type { CharacterFrontmatter } from '../../vault/types'
import { PortraitEffects, signatureSpec } from './effects'
import { drawFigure, figureLook, solveElbow } from './figure'
import { MAX_WEAPONS, portraitGear } from './gear'
import { paletteFromPixels } from './palette'
import { drawScene } from './scenes'
import { ALL_THEMES, themeForClass } from './theme'

const character = (extra: Partial<CharacterFrontmatter>) => ({ name: 'Kaelen', class: [], ...extra }) as unknown as CharacterFrontmatter

function fakeContext() {
  const calls = new Map<string, number>()
  const gradient = { addColorStop: () => undefined }
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get(target, key) {
      if (key in target) return target[key]
      if (key === 'measureText') return () => ({ width: 10 })
      if (typeof key === 'string' && key.startsWith('create')) return () => gradient
      return (...args: unknown[]) => {
        calls.set(String(key), (calls.get(String(key)) ?? 0) + 1)
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${String(key)} got ${a}`)
      }
    },
    set(target, key, value) {
      target[key] = value
      return true
    },
  })
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls }
}

describe('themeForClass', () => {
  it('matches English and German class names', () => {
    expect(themeForClass('Warlock').id).toBe('pact')
    expect(themeForClass('Fluchwirker').id).toBe('pact')
    expect(themeForClass('Kleriker').id).toBe('holy')
    expect(themeForClass('Schurke').signature).toBe('vanish')
  })

  it('falls back to the wanderer', () => {
    expect(themeForClass(undefined).id).toBe('wanderer')
    expect(themeForClass('Kartoffelbauer').id).toBe('wanderer')
  })

  it('has a translated label for every signature move', () => {
    for (const theme of ALL_THEMES) expect(en[theme.signatureLabel], theme.id).toBeTruthy()
  })
})

describe('portraitGear', () => {
  it('takes weapons from the written-out attacks when no weapon notes are equipped', () => {
    const gear = portraitGear(character({ attacks: [{ name: 'Langschwert' }, { name: 'Unbewaffneter Schlag' }, { name: 'Dolch' }, { name: 'Kurzbogen' }] as CharacterFrontmatter['attacks'] }), null)
    expect(gear.length).toBeLessThanOrEqual(MAX_WEAPONS)
    expect(gear.map((g) => g.name)).not.toContain('Unbewaffneter Schlag')
  })

  it('shows equipped weapon notes and the shield by name without an index', () => {
    const gear = portraitGear(character({ attack_entries: ['[[Kampfstab]]'], shield: '[[Turmschild|Schild]]' } as Partial<CharacterFrontmatter>), null)
    expect(gear).toEqual([
      expect.objectContaining({ kind: 'weapon', name: 'Kampfstab' }),
      expect.objectContaining({ kind: 'shield', name: 'Turmschild' }),
    ])
  })

  it('is empty for an unarmed character', () => {
    expect(portraitGear(character({}), null)).toEqual([])
  })
})

describe('paletteFromPixels', () => {
  const fallback = { base: '#000000', accent: '#c9a227' }

  it('finds the vivid accent in a dull picture', () => {
    const pixels: number[] = []
    for (let i = 0; i < 90; i++) pixels.push(60, 60, 64, 255)
    for (let i = 0; i < 10; i++) pixels.push(160, 220, 40, 255)
    const palette = paletteFromPixels(pixels, fallback)
    expect(palette.accent).toBe('#a0dc28')
    expect(palette.base).not.toBe(fallback.base)
  })

  it('keeps the fallback for a transparent picture', () => {
    expect(paletteFromPixels([0, 0, 0, 0, 255, 255, 255, 0], fallback)).toEqual(fallback)
  })
})

describe('drawing', () => {
  it('paints every scene', () => {
    for (const theme of ALL_THEMES) {
      const { ctx, calls } = fakeContext()
      expect(() => drawScene(ctx, 320, 400, theme.scene, { base: '#3a3640', accent: '#a3d63a' }), theme.scene).not.toThrow()
      expect(calls.get('fill') ?? 0, theme.scene).toBeGreaterThan(0)
    }
  })

  it('runs the particles and every signature move of every class', () => {
    for (const theme of ALL_THEMES) {
      const effects = new PortraitEffects(theme, '#a3d63a')
      const { ctx } = fakeContext()
      for (let i = 0; i < 30; i++) effects.step(1 / 30, 320, 400, 2.6)
      expect(effects.particles.length, theme.id).toBeGreaterThan(0)
      effects.trigger(320, 400)
      expect(effects.signatureProgress(), theme.id).not.toBeNull()
      const frames = Math.ceil(signatureSpec(theme.signature).duration * 30) + 2
      for (let i = 0; i < frames; i++) {
        effects.step(1 / 30, 320, 400, 1)
        expect(() => {
          effects.draw(ctx, 320, 400, false)
          effects.draw(ctx, 320, 400, true)
        }, theme.id).not.toThrow()
      }
      expect(effects.signatureProgress(), theme.id).toBeNull()
    }
  })

  it('fades the figure only for the vanishing move', () => {
    const rogue = new PortraitEffects(themeForClass('Rogue'), '#888888')
    rogue.trigger(320, 400)
    expect(rogue.fading).toBe(true)
    const warlock = new PortraitEffects(themeForClass('Warlock'), '#888888')
    warlock.trigger(320, 400)
    expect(warlock.fading).toBe(false)
  })
})

describe('figure', () => {
  const palette = { base: '#3a3640', accent: '#c8e04a', cloth: '#2a2620', skin: '#a07a60' }
  const staff = [{ kind: 'weapon', name: 'Stab', form: 'staff' }] as const

  it('dresses a warlock in a hooded, tattered robe with glowing eyes and the staff in the off hand', () => {
    const look = figureLook(character({ class: [{ name: 'Hexenmeister', level: 3 }] }), themeForClass('Hexenmeister'), palette, staff, '#a3d63a')
    expect(look).toMatchObject({ outfit: 'robe', stance: 'caster', hood: true, cloak: 'tattered', glowingEyes: true, runes: true, offWeapon: 'staff', leadWeapon: undefined, glow: '#c8e04a' })
  })

  it('reads species and appearance', () => {
    const dwarf = figureLook(character({ species: 'Bergzwerg' }), themeForClass('Kämpfer'), palette, [], '#888888')
    expect(dwarf.height).toBeLessThan(0.9)
    expect(dwarf.build).toBeGreaterThan(1.1)
    const old = figureLook(
      character({ biography: { appearance: [{ key: 'age', value: '72 Jahre' }, { key: 'hair', value: 'schwarz' }] } } as Partial<CharacterFrontmatter>),
      themeForClass('Paladin'),
      palette,
      [],
      '#888888',
    )
    expect(old).toMatchObject({ old: true, hair: '#1a1716', outfit: 'plate' })
  })

  it('keeps arm lengths when posing', () => {
    const { elbow, hand } = solveElbow({ x: 0, y: 0 }, { x: -500, y: 0 }, 10, 8, -1)
    expect(Math.hypot(elbow.x, elbow.y)).toBeCloseTo(10)
    expect(Math.hypot(hand.x - elbow.x, hand.y - elbow.y)).toBeCloseTo(8)
    const bent = solveElbow({ x: 0, y: 0 }, { x: 0, y: 12 }, 10, 8, -1)
    expect(bent.elbow.x).toBeLessThan(0)
  })

  it('paints every class with every weapon, a shield and in every mood', () => {
    const forms = ['sword', 'dagger', 'axe', 'mace', 'staff', 'polearm', 'bow', 'crossbow'] as const
    for (const theme of ALL_THEMES) {
      for (const form of forms) {
        const gear = [
          { kind: 'weapon', name: form, form },
          { kind: 'weapon', name: 'Dolch', form: 'dagger' },
          { kind: 'shield', name: 'Schild' },
        ] as const
        const look = figureLook(character({}), theme, palette, gear, '#a3d63a')
        for (const pose of [
          { t: 0, power: 0, cast: 0 },
          { t: 3.7, power: 1, cast: 0.6 },
        ]) {
          const { ctx, calls } = fakeContext()
          expect(() => drawFigure(ctx, 320, 400, look, pose), `${theme.id}/${form}`).not.toThrow()
          expect(calls.get('fill') ?? 0).toBeGreaterThan(5)
        }
      }
    }
  })
})
