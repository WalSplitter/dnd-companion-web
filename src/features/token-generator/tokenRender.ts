/**
 * Draws a round character token — portrait in a framed disc, optional name banner — onto a canvas,
 * for download as a PNG that Owlbear Rodeo (or any VTT) takes as a token image. Everything outside
 * the frame stays transparent.
 */

import { drawFrame, frameGeometry, type FrameStyle } from './tokenFrames'
import { DEFAULT_TOKEN_COLOR, disc, shade } from './tokenPaint'

export { CLASS_FRAME_STYLES } from './tokenClassFrames'
export { FRAME_STYLES, frameGeometry, GENERAL_FRAME_STYLES, isFrameStyle, reachesOut, type FrameStyle } from './tokenFrames'
export { DEFAULT_TOKEN_COLOR, hexToRgb, shade, tokenGeometry } from './tokenPaint'

export interface TokenOptions {
  /** Ring colour, `#rrggbb`. */
  color: string
  frame: FrameStyle
  /** 1 = the portrait just covers the disc; larger zooms in. */
  zoom: number
  /** Pan, as a fraction of the disc's diameter (0 = centred). */
  offsetX: number
  offsetY: number
  /** Text of the name banner; empty = no banner. */
  banner: string
}

/**
 * Export sizes on offer. VTTs scale a token to its grid square, so only sharpness is at stake: 280 px
 * is Roll20's recommendation for one square (4× its 70 px grid, room to zoom in), 512 stays sharp on
 * high-density screens, 1024 is for large creatures or printing.
 */
export const TOKEN_SIZES = [280, 512, 1024] as const

export const ZOOM_MIN = 1
export const ZOOM_MAX = 4

/**
 * A colour and a frame per class — the Endeavour classes and the 5e ones, in German and English.
 * Matched on the start of the name, so "Kleriker (Lichtträger)" still finds the cleric.
 */
const CLASS_STYLES: [RegExp, string, FrameStyle][] = [
  [/^(paladin)/, '#e0b43a', 'oath'],
  [/^(kleriker|cleric)/, '#e9dfb8', 'halo'],
  [/^(krieger|k[äa]mpfer|fighter)/, '#b8763a', 'swords'],
  [/^(taktiker)/, '#b8763a', 'compass'],
  [/^(barbar|berserker)/, '#c2410c', 'fangs'],
  [/^(gauner|schurke|rogue)/, '#8b93a6', 'daggers'],
  [/^(waldl[äa]ufer|ranger)/, '#3f9b54', 'hunter'],
  [/^(druide|druid|naturalist)/, '#7cae3a', 'antlers'],
  [/^(m[öo]nch|monk)/, '#3aa6d8', 'mala'],
  [/^(arkanist|magier|wizard)/, '#6f6ff0', 'astrolabe'],
  [/^(hexenmeister|warlock|fluchwirker)/, '#a3d63a', 'pact'],
  [/^(zauberer|sorcerer)/, '#dc3b3b', 'storm'],
  [/^(barde|bard)/, '#d9468f', 'melody'],
  [/^(magieschmied|artificer)/, '#1fa39a', 'gears'],
]

const classStyle = (className: string | undefined) => {
  const name = (className ?? '').trim().toLowerCase()
  return CLASS_STYLES.find(([pattern]) => pattern.test(name))
}

/** The ring colour for a character's (first) class. */
export function classColor(className: string | undefined): string {
  return classStyle(className)?.[1] ?? DEFAULT_TOKEN_COLOR
}

/** The frame that suits a character's (first) class — gilded when nothing does. */
export function classFrame(className: string | undefined): FrameStyle {
  return classStyle(className)?.[2] ?? 'gilded'
}

/**
 * Where to draw an image of `width`×`height` so it covers a disc of `diameter` around `center`,
 * zoomed and panned. The pan is clamped so the image always covers the whole disc.
 */
export function coverRect(width: number, height: number, diameter: number, center: number, zoom: number, offsetX: number, offsetY: number) {
  const scale = (diameter / Math.min(width, height)) * Math.max(ZOOM_MIN, zoom)
  const w = width * scale
  const h = height * scale
  const maxX = (w - diameter) / 2
  const maxY = (h - diameter) / 2
  const dx = clamp(offsetX * diameter, -maxX, maxX)
  const dy = clamp(offsetY * diameter, -maxY, maxY)
  return { x: center - w / 2 + dx, y: center - h / 2 + dy, w, h }
}

/** The pan, clamped to what `coverRect` would allow — so dragging past an edge doesn't build up slack. */
export function clampOffset(width: number, height: number, zoom: number, offsetX: number, offsetY: number): [number, number] {
  const scale = Math.max(ZOOM_MIN, zoom) / Math.min(width, height)
  const maxX = (width * scale - 1) / 2
  const maxY = (height * scale - 1) / 2
  // `+ 0` turns a -0 (a picture that can't move) into a plain 0.
  return [clamp(offsetX, -maxX, maxX) + 0, clamp(offsetY, -maxY, maxY) + 0]
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** What to draw inside the disc: an image (any size), or a monogram when there is none. */
export type TokenPicture = { image: CanvasImageSource; width: number; height: number } | { monogram: string }

/** The font of the banner and the monogram — the app's display font, with fallbacks. */
export const TOKEN_FONT = "'Cinzel', 'Palatino Linotype', Georgia, serif"

export function drawToken(ctx: CanvasRenderingContext2D, size: number, picture: TokenPicture, options: TokenOptions) {
  const geometry = frameGeometry(size, options.frame)
  const { center, outer, inner } = geometry
  const { color } = options
  ctx.clearRect(0, 0, size, size)

  // Drop shadow under the whole disc.
  ctx.save()
  ctx.shadowColor = 'rgb(0 0 0 / 0.55)'
  ctx.shadowBlur = size * 0.025
  ctx.shadowOffsetY = size * 0.008
  disc(ctx, center, outer)
  ctx.fillStyle = shade(color, -0.7)
  ctx.fill()
  ctx.restore()

  // The picture, clipped to the inner disc.
  ctx.save()
  disc(ctx, center, inner)
  ctx.clip()
  const backdrop = ctx.createRadialGradient(center, center * 0.8, 0, center, center, inner)
  backdrop.addColorStop(0, shade(color, -0.55))
  backdrop.addColorStop(1, shade(color, -0.85))
  ctx.fillStyle = backdrop
  ctx.fillRect(0, 0, size, size)
  if ('image' in picture) {
    const r = coverRect(picture.width, picture.height, inner * 2, center, options.zoom, options.offsetX, options.offsetY)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(picture.image, r.x, r.y, r.w, r.h)
  } else {
    ctx.fillStyle = shade(color, 0.35)
    ctx.font = `700 ${Math.round(inner * 1.05)}px ${TOKEN_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(picture.monogram, center, center + inner * 0.06)
  }
  // Vignette, so the portrait sinks into the frame.
  const vignette = ctx.createRadialGradient(center, center, inner * 0.62, center, center, inner)
  vignette.addColorStop(0, 'rgb(0 0 0 / 0)')
  vignette.addColorStop(1, 'rgb(0 0 0 / 0.42)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, size, size)
  ctx.restore()

  drawFrame(ctx, geometry, size, options.frame, color)
  if (options.banner.trim()) drawBanner(ctx, size, geometry.center, geometry.outer, options.banner.trim(), color)
}

/** A ribbon across the lower part of the token, with the name in the display font. */
function drawBanner(ctx: CanvasRenderingContext2D, size: number, center: number, outer: number, text: string, color: string) {
  const height = size * 0.13
  const width = outer * 1.72
  const top = center + outer * 0.66
  const left = center - width / 2
  const notch = height * 0.35

  ctx.save()
  ctx.shadowColor = 'rgb(0 0 0 / 0.5)'
  ctx.shadowBlur = size * 0.015
  ctx.shadowOffsetY = size * 0.006
  ctx.beginPath()
  ctx.moveTo(left, top)
  ctx.lineTo(left + width, top)
  ctx.lineTo(left + width - notch, top + height / 2)
  ctx.lineTo(left + width, top + height)
  ctx.lineTo(left, top + height)
  ctx.lineTo(left + notch, top + height / 2)
  ctx.closePath()
  const cloth = ctx.createLinearGradient(0, top, 0, top + height)
  cloth.addColorStop(0, shade(color, -0.35))
  cloth.addColorStop(1, shade(color, -0.65))
  ctx.fillStyle = cloth
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineWidth = Math.max(1, size * 0.005)
  ctx.strokeStyle = shade(color, 0.3)
  ctx.stroke()

  // Shrink the text until it fits between the notches.
  const room = width - notch * 2 - height * 0.3
  let fontSize = height * 0.56
  ctx.font = `700 ${fontSize}px ${TOKEN_FONT}`
  while (ctx.measureText(text).width > room && fontSize > height * 0.25) {
    fontSize *= 0.92
    ctx.font = `700 ${fontSize}px ${TOKEN_FONT}`
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fbf6e9'
  ctx.shadowColor = 'rgb(0 0 0 / 0.7)'
  ctx.shadowBlur = size * 0.006
  ctx.fillText(text, center, top + height * 0.54, room)
  ctx.restore()
}

/** A file name for the download: the character's name, filesystem-safe. */
export function tokenFileName(name: string): string {
  const safe = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
  return safe ? `${safe}-token.png` : 'token.png'
}
