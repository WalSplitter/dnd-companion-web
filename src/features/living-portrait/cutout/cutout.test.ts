import { describe, expect, it } from 'vitest'
import { keepGlow, maskBounds, spriteStrips } from '../sprite'
import { clampCrop, fingerprintPixels, workSize } from './cutout'
import { hex, maskCoverage, MODEL, normalizePixels, sigmoidMask, usableLogits } from './segmentMath'

describe('model input and output', () => {
  it('normalizes pixels into planar ImageNet channels', () => {
    const out = normalizePixels([255, 0, 128, 255, 0, 255, 0, 255])
    expect(out).toHaveLength(6)
    expect(out[0]).toBeCloseTo((1 - 0.485) / 0.229) // R of pixel 0
    expect(out[3]).toBeCloseTo((1 - 0.456) / 0.224) // G of pixel 1
  })

  it('turns logits into a byte mask', () => {
    expect([...sigmoidMask([-20, 0, 20], 3)]).toEqual([0, 128, 255])
  })

  it('distrusts NaN and empty results (and the graphics card that gave them)', () => {
    const some = new Float32Array(1000).fill(-5)
    some.fill(4, 0, 50)
    expect(usableLogits(some)).toBe(true)
    expect(usableLogits(new Float32Array(1000).fill(-5))).toBe(false)
    expect(usableLogits(Float32Array.from([...some.slice(0, 999), NaN]))).toBe(false)
  })

  it('measures how much of a mask is the character', () => {
    expect(maskCoverage([0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 200, 0, 0, 0, 10])).toBe(0.5)
  })

  it('pins the model to one revision and its hash', () => {
    expect(MODEL.url).toMatch(/^https:\/\/huggingface\.co\/[^/]+\/[^/]+\/resolve\/[0-9a-f]{40}\/onnx\/model_fp16\.onnx$/)
    expect(MODEL.sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(hex(new Uint8Array([0, 15, 255]).buffer)).toBe('000fff')
  })
})

describe('cut-out helpers', () => {
  it('keeps a crop inside the picture', () => {
    expect(clampCrop({ x: 0.9, y: -0.2, w: 0.3, h: 0.5 })).toEqual({ x: 0.7, y: 0, w: 0.3, h: 0.5 })
    expect(clampCrop({ x: 0.5, y: 0.5, w: 0, h: 2 })).toEqual({ x: 0.5, y: 0, w: 0.05, h: 1 })
  })

  it('scales the work picture to at most 1280 px', () => {
    expect(workSize({ naturalWidth: 2560, naturalHeight: 1280 })).toEqual({ w: 1280, h: 640 })
    expect(workSize({ naturalWidth: 400, naturalHeight: 600 })).toEqual({ w: 400, h: 600 })
  })

  it('fingerprints the same picture the same way', () => {
    const grey = Array.from({ length: 256 }, (_, i) => i)
    expect(fingerprintPixels(grey, 10, 20)).toBe(fingerprintPixels(grey, 10, 20))
    expect(fingerprintPixels(grey, 10, 20)).not.toBe(fingerprintPixels(grey.reverse(), 10, 20))
  })

  it('finds the box around the mask', () => {
    const w = 4
    const h = 3
    const rgba = new Uint8ClampedArray(w * h * 4)
    rgba[(1 * w + 2) * 4 + 3] = 255
    rgba[(2 * w + 1) * 4 + 3] = 200
    expect(maskBounds(rgba, w, h)).toEqual({ x: 1, y: 1, w: 2, h: 2 })
    expect(maskBounds(new Uint8ClampedArray(16), 2, 2)).toBeNull()
  })

  it('keeps glowing pixels of the accent colour and drops dull or other ones', () => {
    const rgba = new Uint8ClampedArray([
      200, 235, 60, 255, // bright yellow-green: glows
      60, 60, 60, 255, // grey: no
      220, 40, 40, 255, // bright red: wrong hue
      40, 50, 15, 255, // dark green: too dark
    ])
    keepGlow(rgba, '#c8e04a')
    expect(rgba[3]).toBeGreaterThan(200)
    expect([rgba[7], rgba[11], rgba[15]]).toEqual([0, 0, 0])
  })

  it('stands the sprite on the ground and keeps it on the stage', () => {
    for (const pose of [
      { t: 0, power: 0, cast: 0 },
      { t: 2.3, power: 1, cast: 1 },
    ]) {
      const strips = spriteStrips(500, 1000, 320, 400, pose)
      const last = strips[strips.length - 1]
      expect(last.y + last.h).toBeGreaterThan(390)
      expect(last.y + last.h).toBeLessThan(400)
      expect(strips[0].y).toBeGreaterThan(0)
      for (const s of strips) {
        expect(s.x).toBeGreaterThan(-20)
        expect(s.x + s.w).toBeLessThan(340)
      }
    }
  })
})
