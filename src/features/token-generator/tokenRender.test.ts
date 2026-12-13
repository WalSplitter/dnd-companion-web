import { describe, expect, it } from 'vitest'
import { CLASS_FRAME_STYLES, drawToken, frameGeometry, clampOffset, classColor, classFrame, coverRect, FRAME_STYLES, isFrameStyle, reachesOut, tokenGeometry, DEFAULT_TOKEN_COLOR, hexToRgb, shade, tokenFileName } from './tokenRender'

describe('classColor', () => {
  it('knows the Endeavour and the 5e classes, in German and English', () => {
    expect(classColor('Hexenmeister')).toBe(classColor('Warlock'))
    expect(classColor('Fluchwirker')).toBe(classColor('warlock'))
    expect(classColor('Kleriker (Lichtträger der Gnade)')).toBe(classColor('Cleric'))
    expect(classColor('Waldläufer')).toBe(classColor('Waldlaufer'))
    expect(classColor('Mönch')).not.toBe(DEFAULT_TOKEN_COLOR)
  })

  it('falls back to the trim gold', () => {
    expect(classColor('Bürokrat')).toBe(DEFAULT_TOKEN_COLOR)
    expect(classColor(undefined)).toBe(DEFAULT_TOKEN_COLOR)
  })
})

describe('classFrame', () => {
  it('suits the class, gilded otherwise', () => {
    expect(classFrame('Hexenmeister')).toBe('pact')
    expect(classFrame('Fluchwirker')).toBe('pact')
    expect(classFrame('Zauberer')).toBe('storm')
    expect(classFrame('Waldläufer')).toBe('hunter')
    expect(classFrame('Taktiker')).toBe('compass')
    expect(classFrame('Bürokrat')).toBe('gilded')
  })

  it('checks stored frames', () => {
    for (const f of FRAME_STYLES) expect(isFrameStyle(f)).toBe(true)
    expect(isFrameStyle('wood')).toBe(false)
    expect(isFrameStyle(undefined)).toBe(false)
  })

  it('leaves frames that reach out room inside the image', () => {
    const plain = tokenGeometry(512, reachesOut('gilded'))
    const flaming = tokenGeometry(512, reachesOut('flames'))
    expect(flaming.outer).toBeLessThan(plain.outer)
    expect(flaming.reach - flaming.outer).toBeGreaterThan(512 * 0.08)
    expect(flaming.reach).toBeLessThanOrEqual(256)
  })
})

describe('colours', () => {
  it('parses hex, falling back for garbage', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0])
    expect(hexToRgb('nope')).toEqual(hexToRgb(DEFAULT_TOKEN_COLOR))
  })

  it('shades towards white and black', () => {
    expect(shade('#808080', 1)).toBe('rgb(255 255 255)')
    expect(shade('#808080', -1)).toBe('rgb(0 0 0)')
    expect(shade('#808080', 0)).toBe('rgb(128 128 128)')
  })
})

describe('coverRect', () => {
  const covers = (r: { x: number; y: number; w: number; h: number }, center: number, diameter: number) =>
    r.x <= center - diameter / 2 + 1e-9 && r.y <= center - diameter / 2 + 1e-9 && r.x + r.w >= center + diameter / 2 - 1e-9 && r.y + r.h >= center + diameter / 2 - 1e-9

  it('fits the short side to the disc at zoom 1, centred', () => {
    const r = coverRect(400, 800, 200, 250, 1, 0, 0)
    expect(r.w).toBe(200)
    expect(r.h).toBe(400)
    expect(r.x).toBe(150)
    expect(r.y).toBe(50)
  })

  it('never pans so far that the disc shows an edge', () => {
    for (const [zoom, ox, oy] of [
      [1, 5, 5],
      [1, -5, 0],
      [2.5, 3, -3],
    ]) {
      expect(covers(coverRect(1000, 600, 300, 256, zoom, ox, oy), 256, 300)).toBe(true)
    }
  })

  it('clamps the stored pan the same way', () => {
    // A square picture at zoom 1 can't move at all; at zoom 2 a quarter of the disc each way.
    expect(clampOffset(500, 500, 1, 0.3, -0.3)).toEqual([0, 0])
    expect(clampOffset(500, 500, 2, 0.9, -0.1)).toEqual([0.5, -0.1])
  })
})

describe('tokenFileName', () => {
  it('makes the name safe for a file', () => {
    expect(tokenFileName('Aldric von Hohenwacht')).toBe('Aldric-von-Hohenwacht-token.png')
    expect(tokenFileName('Ren: "Asche"/Lied')).toBe('Ren-AscheLied-token.png')
    expect(tokenFileName('  ')).toBe('token.png')
  })
})

/** A 2D context that accepts every call and records which methods were used — enough to run the painters. */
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

describe('frames', () => {
  it('every frame paints without errors, with a picture, a monogram and a banner', () => {
    for (const frame of FRAME_STYLES) {
      for (const picture of [{ image: {} as CanvasImageSource, width: 400, height: 600 }, { monogram: 'K' }]) {
        const { ctx, calls } = fakeContext()
        expect(() => drawToken(ctx, 280, picture, { color: '#a3d63a', frame, zoom: 1.4, offsetX: 0.1, offsetY: -0.1, banner: 'Kaelen' }), frame).not.toThrow()
        expect(calls.get('fill') ?? 0, frame).toBeGreaterThan(2)
      }
    }
  })

  it('gives the class frames a thicker ring', () => {
    for (const frame of CLASS_FRAME_STYLES) expect(frameGeometry(512, frame).ring, frame).toBeGreaterThan(frameGeometry(512, 'gilded').ring)
  })
})
