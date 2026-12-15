import { useContext, useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { useT } from '../../i18n/useI18n'
import { VaultIndexContext } from '../../components/obsidian/useVaultIndex'
import { readStoredJson, writeStored } from '../../utils/storage'
import { prefersReducedMotion } from '../../utils/viewport'
import type { CharacterFrontmatter } from '../../vault/types'
import { classColor } from '../token-generator/tokenRender'
import { mixHex } from '../token-generator/tokenPaint'
import { PortraitEffects } from './effects'
import { CutoutDialog } from './cutout/CutoutDialog'
import { fingerprint, loadMask, maskCanvas, workSize } from './cutout/cutout'
import { drawFigure, figureLook, RimRenderer } from './figure'
import { buildSprite, drawSpriteBody, drawSpriteGlow, type Sprite } from './sprite'
import { portraitGear } from './gear'
import { paletteFromImage, type Palette } from './palette'
import { drawScene } from './scenes'
import { themeForClass } from './theme'

type Mode = 'rest' | 'power'

interface Framing {
  /** `object-position` in percent. */
  x: number
  y: number
  zoom: number
}

const FRAMING_KEY = 'dnd-companion-portrait-framing:'
const DEFAULT_FRAMING: Framing = { x: 50, y: 20, zoom: 1.5 }

function storedFraming(name: string): Framing {
  const raw = readStoredJson(FRAMING_KEY + name) as Partial<Framing> | undefined
  const num = (v: unknown, fallback: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback)
  const d = DEFAULT_FRAMING
  return { x: num(raw?.x, d.x, 0, 100), y: num(raw?.y, d.y, 0, 100), zoom: num(raw?.zoom, d.zoom, 1, 4) }
}

/** The largest stage size (CSS px) the canvases are drawn for. */
const MAX_STAGE = 640

/** Pixel density of the canvases: sharp, but capped — on a phone 3× would triple the work. */
const dpr = () => Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.5 : 2)

/** The signature move's swing for the figure: quick up, slow down. */
const castCurve = (p: number | null) => (p === null ? 0 : p < 0.18 ? p / 0.18 : Math.max(0, 1 - (p - 0.18) / 0.6))

/** The portrait with soft edges, filling the stage — before the character is cut out. */
function drawPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight)
  const iw = image.naturalWidth * scale
  const ih = image.naturalHeight * scale
  ctx.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih)
  ctx.globalCompositeOperation = 'destination-in'
  const fade = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h * 0.45, Math.max(w, h) * 0.62)
  fade.addColorStop(0, '#000')
  fade.addColorStop(1, 'rgb(0 0 0 / 0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
}

/**
 * The Biography tab's living portrait: the character, cut out of their portrait (see `cutout/`),
 * standing in a scene that suits their class and coloured after the picture, with particles drifting
 * before and behind them. The figure breathes, its lower half moves in the wind, and its glowing
 * parts — magic, runes, eyes — pulse. Three moods: at rest, gathering power (the glow swells) and
 * the class's signature move, played once. Before the cut-out, the whole picture stands in the
 * scene with a button to make one; without a picture, a drawn figure stands in (see `figure.ts`).
 * The cut-out shows the original picture in a medallion — drag to move it, scroll to zoom.
 * Pointer movement adds a little parallax. Respects reduced motion: then it stands still until a
 * button is pressed.
 */
export function LivingPortrait({ character }: { character: CharacterFrontmatter }) {
  const t = useT()
  const index = useContext(VaultIndexContext)
  const className = character.class[0]?.name
  const theme = useMemo(() => themeForClass(className), [className])
  const tint = classColor(className)
  const gear = useMemo(() => portraitGear(character, index), [character, index])

  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLCanvasElement>(null)
  const backRef = useRef<HTMLCanvasElement>(null)
  const figureRef = useRef<HTMLCanvasElement>(null)
  const frontRef = useRef<HTMLCanvasElement>(null)
  const medallionRef = useRef<HTMLDivElement>(null)

  const [palette, setPalette] = useState<Palette>({ base: '#3a3640', accent: tint })
  const [mode, setMode] = useState<Mode>('rest')
  const [paused, setPaused] = useState(() => prefersReducedMotion())
  const [framing, setFraming] = useState(() => storedFraming(character.name))
  const [picture, setPicture] = useState<{ url: string; image: HTMLImageElement; key: string | null } | null>(null)
  const [mask, setMask] = useState<{ url: string; canvas: HTMLCanvasElement } | null>(null)
  const [editing, setEditing] = useState(false)
  const effectColor = mixHex(tint, palette.accent, 0.35)
  const look = useMemo(() => figureLook(character, theme, palette, gear, tint), [character, theme, palette, gear, tint])

  // The portrait, once loaded: its colours, its fingerprint and a stored cut-out.
  const url = character.portrait_url
  const image = picture?.url === url ? picture : null
  useEffect(() => {
    if (!url) return
    let cancelled = false
    const img = new Image()
    if (/^https?:/i.test(url)) img.crossOrigin = 'anonymous'
    img.src = url
    img
      .decode()
      .then(async () => {
        if (cancelled) return
        const key = fingerprint(img)
        setPalette(paletteFromImage(img, { base: '#3a3640', accent: tint }))
        setPicture({ url, image: img, key })
        const blob = key ? await loadMask(key) : undefined
        if (blob && !cancelled) setMask({ url, canvas: await maskCanvas(blob, workSize(img)) })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [url, tint])
  const currentMask = mask && mask.url === url ? mask.canvas : null
  const sprite = useMemo<Sprite | null>(() => (image && currentMask ? buildSprite(image.image, currentMask, palette.accent) : null), [image, currentMask, palette.accent])

  // One effects engine per class; its colour follows the palette.
  const effects = useMemo(() => new PortraitEffects(theme, tint), [theme, tint])
  useEffect(() => effects.setColor(effectColor), [effects, effectColor])
  const rim = useMemo(() => new RimRenderer(() => document.createElement('canvas')), [])

  // The loop's view of the controls and the figure, without restarting it on every change.
  const live = useRef({ mode, paused, look, sprite, photo: image?.image ?? null, glow: palette.accent, power: 0, clock: 0 })
  const redraw = useRef<() => void>(() => undefined)
  useEffect(() => {
    Object.assign(live.current, { mode, paused, look, sprite, photo: image?.image ?? null, glow: palette.accent })
    redraw.current()
  }, [mode, paused, look, sprite, image, palette.accent])

  // Sizes the canvases to the stage and repaints the scene.
  const size = useRef({ w: 0, h: 0, ratio: 1 })
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let painted = ''
    const fit = () => {
      const ratio = dpr()
      // Capped, and only when the size really changed: the canvases must never grow the stage
      // they are measured from (a ResizeObserver loop, e.g. while the stylesheet is missing).
      const w = Math.min(MAX_STAGE, stage.clientWidth)
      const h = Math.min(MAX_STAGE * 1.25, stage.clientHeight)
      const key = `${w}×${h}×${ratio}`
      if (key === painted) return
      painted = key
      size.current = { w, h, ratio }
      for (const canvas of [sceneRef.current, backRef.current, figureRef.current, frontRef.current]) {
        if (!canvas) continue
        canvas.width = Math.round(w * ratio * (canvas === sceneRef.current ? 1.08 : 1))
        canvas.height = Math.round(h * ratio * (canvas === sceneRef.current ? 1.08 : 1))
      }
      const ctx = sceneRef.current?.getContext('2d')
      if (ctx && w > 0) {
        ctx.setTransform(ratio * 1.08, 0, 0, ratio * 1.08, 0, 0)
        drawScene(ctx, w, h, theme.scene, palette)
      }
      redraw.current()
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [theme, palette])

  // The animation loop: runs while the stage is on screen and not paused, or a signature plays.
  const startLoop = useRef<() => void>(() => undefined)
  useEffect(() => {
    const stage = stageRef.current
    const back = backRef.current?.getContext('2d')
    const body = figureRef.current?.getContext('2d')
    const front = frontRef.current?.getContext('2d')
    if (!stage || !back || !body || !front) return
    let frame = 0
    let last = 0
    let visible = true

    const render = () => {
      const { w, h, ratio } = size.current
      if (w <= 0 || h <= 0) return
      for (const [ctx, isFront] of [
        [back, false],
        [front, true],
      ] as const) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        ctx.clearRect(0, 0, w, h)
        effects.draw(ctx, w, h, isFront)
      }
      const p = effects.signatureProgress()
      const state = live.current
      const pose = { t: state.clock, power: state.power, cast: castCurve(p) }
      const strength = 0.35 + pose.power * 0.25 + pose.cast * 0.3
      if (state.sprite) {
        const sprite = state.sprite
        rim.render(body, w, h, ratio, (ctx) => drawSpriteBody(ctx, sprite, w, h, pose), state.glow, strength * 0.7, 0.0016)
        body.setTransform(ratio, 0, 0, ratio, 0, 0)
        drawSpriteGlow(body, sprite, w, h, pose)
      } else if (state.photo) {
        body.setTransform(1, 0, 0, 1, 0, 0)
        body.clearRect(0, 0, body.canvas.width, body.canvas.height)
        body.setTransform(ratio, 0, 0, ratio, 0, 0)
        drawPhoto(body, state.photo, w, h)
      } else {
        rim.render(body, w, h, ratio, (ctx) => drawFigure(ctx, w, h, state.look, pose), state.look.glow, strength + 0.2)
      }
      // Vanishing: gone at the middle of the move, back at its end.
      if (figureRef.current) figureRef.current.style.opacity = effects.fading && p !== null ? String(Math.max(0, 1 - Math.sin(p * Math.PI) * 1.25)) : ''
    }
    redraw.current = render

    const running = () => visible && !document.hidden && (!live.current.paused || effects.signatureProgress() !== null)

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const { w, h } = size.current
      const state = live.current
      state.clock += dt
      state.power += ((state.mode === 'power' ? 1 : 0) - state.power) * Math.min(1, dt * 2.5)
      effects.step(dt, w, h, 1 + state.power * 1.6)
      render()
      frame = running() ? requestAnimationFrame(tick) : 0
      if (!frame) last = 0
    }

    const start = () => {
      if (!frame && running()) frame = requestAnimationFrame(tick)
    }
    startLoop.current = start

    // A still picture to begin with: let the particles spread out first.
    const { w, h } = size.current
    for (let i = 0; i < 90; i++) effects.step(1 / 15, w, h, 1)
    render()
    start()

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    io.observe(stage)
    const onVisibility = () => start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      redraw.current = () => undefined
    }
  }, [effects, rim])

  useEffect(() => startLoop.current(), [paused, mode])

  const playSignature = () => {
    const { w, h } = size.current
    effects.trigger(w, h)
    startLoop.current()
  }

  // Parallax: the layers shift a little against the pointer.
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current
    if (!stage || e.pointerType === 'touch') return
    const rect = stage.getBoundingClientRect()
    stage.style.setProperty('--lp-px', (((e.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3))
    stage.style.setProperty('--lp-py', (((e.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3))
  }
  const onPointerLeave = () => {
    stageRef.current?.style.setProperty('--lp-px', '0')
    stageRef.current?.style.setProperty('--lp-py', '0')
  }

  // The medallion's framing: drag to move the picture, wheel to zoom.
  const drag = useRef<{ x: number; y: number } | null>(null)
  const onMedallionDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const onMedallionMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = ((e.clientX - drag.current.x) / rect.width) * 100
    const dy = ((e.clientY - drag.current.y) / rect.height) * 100
    drag.current = { x: e.clientX, y: e.clientY }
    setFraming((f) => ({ ...f, x: Math.min(100, Math.max(0, f.x - dx / f.zoom)), y: Math.min(100, Math.max(0, f.y - dy / f.zoom)) }))
  }
  const onMedallionUp = () => {
    if (!drag.current) return
    drag.current = null
    writeStored(FRAMING_KEY + character.name, JSON.stringify(framing))
  }
  const showMedallion = !!sprite && !!url
  useEffect(() => {
    const medallion = medallionRef.current
    if (!medallion) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setFraming((f) => {
        const next = { ...f, zoom: Math.min(4, Math.max(1, f.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))) }
        writeStored(FRAMING_KEY + character.name, JSON.stringify(next))
        return next
      })
    }
    medallion.addEventListener('wheel', onWheel, { passive: false })
    return () => medallion.removeEventListener('wheel', onWheel)
  }, [showMedallion, character.name])

  const canCut = !!image?.key
  const wand: ReactNode = (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20 15 9M14 4v2M19 9h2M17.5 5.5 16 7M18 13l-1.5-1.5M10 4.5 11 6" />
    </svg>
  )

  return (
    <figure data-tour="bio.portrait" className="living-portrait" aria-label={t('portrait.label', { name: character.name })} style={{ '--lp-accent': effectColor } as CSSProperties}>
      <div ref={stageRef} className={`lp-stage ${mode === 'power' ? 'is-power' : ''} ${paused ? 'is-paused' : ''}`} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <canvas ref={sceneRef} className="lp-scene" aria-hidden />
        <canvas ref={backRef} className="lp-layer lp-back" aria-hidden />
        <div className="lp-aura" aria-hidden />
        <canvas ref={figureRef} className="lp-layer lp-figure" aria-hidden />
        <canvas ref={frontRef} className="lp-layer lp-front" aria-hidden />

        {showMedallion && (
          <div
            ref={medallionRef}
            className="lp-medallion"
            title={t('portrait.adjust')}
            onPointerDown={onMedallionDown}
            onPointerMove={onMedallionMove}
            onPointerUp={onMedallionUp}
            onPointerCancel={onMedallionUp}
          >
            <img
              src={url}
              alt=""
              draggable={false}
              style={{ objectPosition: `${framing.x}% ${framing.y}%`, transform: `scale(${framing.zoom})`, transformOrigin: `${framing.x}% ${framing.y}%` }}
            />
          </div>
        )}
        {canCut && !sprite && (
          <button type="button" className="lp-cta" onClick={() => setEditing(true)}>
            {wand}
            {t('portrait.cutout.cta')}
          </button>
        )}

        {gear.length > 0 && (
          <ul className="sr-only" aria-label={t('portrait.gear')}>
            {gear.map((g, i) => (
              <li key={i}>{g.name}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="lp-controls">
        <div role="radiogroup" aria-label={t('portrait.mood')} className="lp-moods">
          <button type="button" role="radio" aria-checked={mode === 'rest'} onClick={() => setMode('rest')}>
            {t('portrait.rest')}
          </button>
          <button type="button" role="radio" aria-checked={mode === 'power'} onClick={() => setMode('power')}>
            {t('portrait.power')}
          </button>
        </div>
        <button type="button" className="lp-signature" onClick={playSignature} title={t('portrait.signatureHint')}>
          ✦ {t(theme.signatureLabel)}
        </button>
        <div className="ml-auto flex items-center gap-1">
          {canCut && (
            <button type="button" className="lp-icon-btn" onClick={() => setEditing(true)} title={t(sprite ? 'portrait.cutout.edit' : 'portrait.cutout.cta')} aria-label={t(sprite ? 'portrait.cutout.edit' : 'portrait.cutout.cta')}>
              {wand}
            </button>
          )}
          <button
            type="button"
            className="lp-icon-btn"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
            title={paused ? t('portrait.play') : t('portrait.pause')}
            aria-label={paused ? t('portrait.play') : t('portrait.pause')}
          >
            {paused ? (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {editing && image?.key && url && (
        <CutoutDialog
          image={image.image}
          storageKey={image.key}
          initialMask={currentMask}
          onClose={() => setEditing(false)}
          onSaved={(canvas) => {
            setMask(canvas ? { url, canvas } : null)
            setEditing(false)
          }}
        />
      )}
    </figure>
  )
}
