import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { ArcaneSigil } from '../../components/ArcaneSigil'
import { useT } from '../../i18n/useI18n'
import type { TranslationKey as Key } from '../../i18n/useI18n'
import { readStoredJson, writeStored } from '../../utils/storage'
import type { CharacterFrontmatter } from '../../vault/types'
import {
  classColor,
  classFrame,
  clampOffset,
  drawToken,
  CLASS_FRAME_STYLES,
  frameGeometry,
  GENERAL_FRAME_STYLES,
  isFrameStyle,
  TOKEN_FONT,
  TOKEN_SIZES,
  tokenFileName,
  ZOOM_MAX,
  ZOOM_MIN,
  type FrameStyle,
  type TokenOptions,
  type TokenPicture,
} from './tokenRender'

/** The preview's own resolution — sharp on high-density screens at its displayed size. */
const PREVIEW_SIZE = 512

const FRAME_LABEL: Record<FrameStyle, Key> = {
  gilded: 'token.frameGilded',
  runes: 'token.frameRunes',
  simple: 'token.frameSimple',
  iron: 'token.frameIron',
  spikes: 'token.frameSpikes',
  blades: 'token.frameBlades',
  chains: 'token.frameChains',
  scales: 'token.frameScales',
  skulls: 'token.frameSkulls',
  horns: 'token.frameHorns',
  obsidian: 'token.frameObsidian',
  oath: 'token.frameOath',
  halo: 'token.frameHalo',
  swords: 'token.frameSwords',
  fangs: 'token.frameFangs',
  daggers: 'token.frameDaggers',
  hunter: 'token.frameHunter',
  antlers: 'token.frameAntlers',
  mala: 'token.frameMala',
  astrolabe: 'token.frameAstrolabe',
  pact: 'token.framePact',
  storm: 'token.frameStorm',
  melody: 'token.frameMelody',
  gears: 'token.frameGears',
  compass: 'token.frameCompass',
  arcane: 'token.frameArcane',
  thorns: 'token.frameThorns',
  flames: 'token.frameFlames',
  frost: 'token.frameFrost',
  radiant: 'token.frameRadiant',
  eldritch: 'token.frameEldritch',
}

/** The two halves of the frame picker. */
const FRAME_GROUPS = [
  ['class', 'token.frameGroupClass'],
  ['general', 'token.frameGroupGeneral'],
] as const satisfies readonly (readonly [string, Key])[]

const SIZE_LABEL: Record<(typeof TOKEN_SIZES)[number], Key> = { 280: 'token.size280', 512: 'token.size512', 1024: 'token.size1024' }

/** Ring colours on offer besides the class's own; any other comes from the colour picker. */
const SWATCHES: { color: string; label: Key }[] = [
  { color: '#c9a227', label: 'token.colorGold' },
  { color: '#c3cad6', label: 'token.colorSilver' },
  { color: '#b02a2a', label: 'token.colorCrimson' },
  { color: '#1f9d6b', label: 'token.colorEmerald' },
  { color: '#2f6fd6', label: 'token.colorAzure' },
  { color: '#7d4fe0', label: 'token.colorViolet' },
  { color: '#3a3a42', label: 'token.colorShadow' },
]

const STORE_KEY = 'dnd-companion-token:'

interface Stored extends TokenOptions {
  size: number
  showBanner: boolean
}

/** The last settings for this character, if they were saved and still make sense. */
function storedSettings(name: string): Partial<Stored> {
  const raw = readStoredJson(STORE_KEY + name)
  return raw && typeof raw === 'object' ? (raw as Partial<Stored>) : {}
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

/** Loads an image and tells its size — SVGs without one count as square. */
async function loadPicture(url: string): Promise<TokenPicture & { image: HTMLImageElement }> {
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  await image.decode()
  const width = image.naturalWidth || 512
  const height = image.naturalHeight || width
  return { image, width, height }
}

/**
 * Token generator: the character's portrait (or an uploaded picture) in a round frame, coloured after
 * their class, with an optional name banner — downloaded as a transparent PNG for Owlbear Rodeo.
 * Drag the preview to move the picture, scroll or use the slider to zoom. The settings are remembered
 * per character on this device.
 */
export function TokenGeneratorDialog({ character, onClose }: { character: CharacterFrontmatter; onClose: () => void }) {
  const t = useT()
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const classTint = classColor(character.class[0]?.name)
  const [initial] = useState(() => storedSettings(character.name))
  const ownClassFrame = classFrame(character.class[0]?.name)
  const [frame, setFrame] = useState<FrameStyle>(isFrameStyle(initial.frame) ? initial.frame : ownClassFrame)
  // The picker opens on the half that holds the current frame.
  const [frameGroup, setFrameGroup] = useState<'class' | 'general'>(() =>
    (CLASS_FRAME_STYLES as readonly string[]).includes(isFrameStyle(initial.frame) ? initial.frame : ownClassFrame) ? 'class' : 'general',
  )
  const [color, setColor] = useState(initial.color ?? classTint)
  const [zoom, setZoom] = useState(initial.zoom ?? 1)
  const [offset, setOffset] = useState<[number, number]>([initial.offsetX ?? 0, initial.offsetY ?? 0])
  const [showBanner, setShowBanner] = useState(initial.showBanner ?? true)
  const [bannerText, setBannerText] = useState(initial.banner || firstName(character.name))
  const [size, setSize] = useState<number>(TOKEN_SIZES.includes(initial.size as never) ? initial.size! : 512)

  const [upload, setUpload] = useState<string | null>(null)
  // The loaded picture, for the source it was loaded from — a stale one counts as not loaded yet.
  const [loaded, setLoaded] = useState<{ source: string; picture: TokenPicture | null }>({ source: '', picture: null })
  // Only to redraw once the font is there.
  const [, setFontsReady] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const source = upload ?? character.portrait_url
  const current = source && loaded.source === source ? loaded : null
  const picture = current?.picture ?? null
  const loadFailed = current !== null && current.picture === null
  const monogram = useMemo<TokenPicture>(() => ({ monogram: character.name.trim().charAt(0).toUpperCase() || '?' }), [character.name])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // The canvas only draws with a font that is already loaded.
  useEffect(() => {
    let cancelled = false
    document.fonts
      .load(`700 48px ${TOKEN_FONT}`)
      .catch(() => undefined)
      .then(() => !cancelled && setFontsReady(true))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!source) return
    let cancelled = false
    loadPicture(source)
      .then((p) => !cancelled && setLoaded({ source, picture: p }))
      .catch(() => !cancelled && setLoaded({ source, picture: null }))
    return () => {
      cancelled = true
    }
  }, [source])

  // An uploaded picture lives as an object URL until it's replaced or the dialog closes.
  useEffect(() => () => void (upload && URL.revokeObjectURL(upload)), [upload])

  const options: TokenOptions = { color, frame, zoom, offsetX: offset[0], offsetY: offset[1], banner: showBanner ? bannerText : '' }
  const shown = picture ?? monogram

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) drawToken(ctx, PREVIEW_SIZE, shown, options)
  })

  const save = () => {
    const stored: Stored = { ...options, banner: bannerText, showBanner, size }
    writeStored(STORE_KEY + character.name, JSON.stringify(stored))
  }

  const close = () => {
    save()
    onClose()
  }

  /** Pan by a fraction of the disc, kept within what still covers it. */
  const pan = (dx: number, dy: number, z = zoom) =>
    setOffset(([x, y]) => ('image' in shown ? clampOffset(shown.width, shown.height, z, x + dx, y + dy) : [0, 0]))

  const changeZoom = (next: number) => {
    const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next))
    setZoom(z)
    pan(0, 0, z)
  }

  // Dragging the preview moves the picture with the pointer.
  const drag = useRef<{ x: number; y: number } | null>(null)
  const discPixels = () => {
    const canvas = canvasRef.current
    return canvas ? (canvas.clientWidth * frameGeometry(PREVIEW_SIZE, frame).inner * 2) / PREVIEW_SIZE : 1
  }
  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!('image' in shown)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return
    const d = discPixels()
    pan((e.clientX - drag.current.x) / d, (e.clientY - drag.current.y) / d)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const step = e.shiftKey ? 0.05 : 0.01
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (moves[e.key]) pan(...moves[e.key])
    else if (e.key === '+' || e.key === '=') changeZoom(zoom + 0.1)
    else if (e.key === '-') changeZoom(zoom - 0.1)
    else return
    e.preventDefault()
  }

  // Wheel zoom: React's wheel listener is passive, so the page would scroll along.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !('image' in shown)) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)))
      setZoom(z)
      setOffset(([x, y]) => clampOffset(shown.width, shown.height, z, x, y))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [zoom, shown])

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    setUpload(URL.createObjectURL(file))
    setZoom(1)
    setOffset([0, 0])
  }

  const download = async () => {
    setDownloading(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      drawToken(ctx, size, shown, options)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = tokenFileName(character.name)
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      save()
    } finally {
      setDownloading(false)
    }
  }

  const resetView = () => {
    setZoom(1)
    setOffset([0, 0])
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="token-dialog rpg-panel m-auto w-[min(64rem,calc(100vw-1.5rem))] bg-surface p-0 text-fg"
    >
      <div className="token-scroll">
        <header className="licenses-head">
          <ArcaneSigil className="licenses-sigil" />
          <div className="min-w-0 flex-1">
            <p className="licenses-kicker">{t('token.kicker')}</p>
            <h2 id={`${id}-title`} className="font-display text-xl font-bold tracking-wide text-fg sm:text-2xl">
              {t('token.title', { name: character.name })}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t('token.intro')}</p>
          </div>
          <button type="button" className="licenses-close" onClick={close} aria-label={t('common.close')} title={t('common.close')}>
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="token-body">
          <div className="token-stage-wrap">
            <div className="token-stage">
              <canvas
                ref={canvasRef}
                width={PREVIEW_SIZE}
                height={PREVIEW_SIZE}
                role="img"
                tabIndex={0}
                aria-label={t('token.previewLabel')}
                title={'image' in shown ? t('token.dragHint') : undefined}
                className={'image' in shown ? 'cursor-grab active:cursor-grabbing' : ''}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onKeyDown}
              />
            </div>
            {'image' in shown && (
              <div className="flex w-full max-w-80 items-center gap-2">
                <label htmlFor={`${id}-zoom`} className="text-xs font-semibold text-fg-muted">
                  {t('token.zoom')}
                </label>
                <input
                  id={`${id}-zoom`}
                  type="range"
                  min={ZOOM_MIN}
                  max={ZOOM_MAX}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => changeZoom(Number(e.target.value))}
                  className="token-range flex-1"
                />
                <button type="button" onClick={resetView} className="token-link" title={t('token.resetHint')}>
                  {t('token.reset')}
                </button>
              </div>
            )}
            <p className="text-center text-xs text-fg-muted">{'image' in shown ? t('token.dragHint') : t('token.noPortrait')}</p>
          </div>

          <div className="token-controls">
            <div className="token-row">
              <fieldset>
                <legend>{t('token.picture')}</legend>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => fileRef.current?.click()} className="token-chip">
                    {t('token.upload')}
                  </button>
                  {upload && character.portrait_url && (
                    <button type="button" onClick={() => {
                        setUpload(null)
                        resetView()
                      }} className="token-chip">
                      {t('token.usePortrait')}
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
                </div>
                {loadFailed && (
                  <p role="alert" className="mt-1.5 text-xs text-danger">
                    {t('token.loadFailed')}
                  </p>
                )}
              </fieldset>
              <fieldset>
                <legend>{t('token.banner')}</legend>
                <label className="flex items-center gap-2 text-sm text-fg">
                  <input type="checkbox" checked={showBanner} onChange={(e) => setShowBanner(e.target.checked)} className="accent-trim" />
                  {t('token.bannerShow')}
                </label>
                {showBanner && (
                  <input
                    type="text"
                    value={bannerText}
                    maxLength={32}
                    onChange={(e) => setBannerText(e.target.value)}
                    aria-label={t('token.bannerText')}
                    placeholder={firstName(character.name)}
                    className="rpg-input mt-2 w-full px-2 py-1.5 text-base text-fg sm:text-sm"
                  />
                )}
              </fieldset>
            </div>

            <fieldset>
              <legend>{t('token.frame')}</legend>
              <div role="tablist" aria-label={t('token.frame')} className="token-tabs">
                {FRAME_GROUPS.map(([group, label]) => (
                  <button key={group} type="button" role="tab" aria-selected={frameGroup === group} onClick={() => setFrameGroup(group)}>
                    {t(label)}
                  </button>
                ))}
              </div>
              <div role="radiogroup" aria-label={t('token.frame')} className="flex flex-wrap gap-1.5">
                {(frameGroup === 'class' ? CLASS_FRAME_STYLES : GENERAL_FRAME_STYLES).map((f) => (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={frame === f}
                    onClick={() => setFrame(f)}
                    className="token-chip"
                    title={f === ownClassFrame ? t('token.frameOwnClass') : undefined}
                  >
                    {f === ownClassFrame && (
                      <span aria-hidden className="text-trim">
                        ★
                      </span>
                    )}
                    {t(FRAME_LABEL[f])}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>{t('token.color')}</legend>
              <div role="radiogroup" aria-label={t('token.color')} className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  role="radio"
                  aria-checked={color === classTint}
                  onClick={() => setColor(classTint)}
                  className="token-chip"
                  title={t('token.colorClassHint')}
                >
                  <span className="token-dot" style={{ background: classTint }} aria-hidden />
                  {t('token.colorClass')}
                </button>
                {SWATCHES.filter((s) => s.color !== classTint).map((s) => (
                  <button
                    key={s.color}
                    type="button"
                    role="radio"
                    aria-checked={color === s.color}
                    aria-label={t(s.label)}
                    title={t(s.label)}
                    onClick={() => setColor(s.color)}
                    className="token-swatch"
                    style={{ background: s.color }}
                  />
                ))}
                <label className="token-swatch token-picker" title={t('token.colorCustom')}>
                  <span className="sr-only">{t('token.colorCustom')}</span>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
                </label>
              </div>
            </fieldset>

            <div className="token-export">
              <fieldset>
                <legend>{t('token.size')}</legend>
                <div role="radiogroup" aria-label={t('token.size')} className="flex flex-wrap gap-1.5">
                  {TOKEN_SIZES.map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={size === s} onClick={() => setSize(s)} className="token-chip token-size">
                      <b className="tabular-nums">{s} px</b>
                      <span>{t(SIZE_LABEL[s])}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <button type="button" onClick={() => void download()} disabled={downloading} className="rpg-button token-download flex items-center justify-center gap-2">
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />
                </svg>
                {t('token.download')}
              </button>
              <p className="token-hint">{t('token.owlbearHint')}</p>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
