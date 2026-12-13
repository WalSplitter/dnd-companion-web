import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { ArcaneSigil } from '../../../components/ArcaneSigil'
import { useT } from '../../../i18n/useI18n'
import { clampCrop, cutOut, deleteMask, deleteModel, FULL_CROP, makeCanvas, modelCached, saveMask, workSize, type Crop, type CutoutProgress } from './cutout'
import { maskCoverage, MODEL } from './segmentMath'

type Stage = 'intro' | 'working' | 'edit' | 'error'
type Brush = 'add' | 'erase'

const UNDO_STEPS = 12
/** Below this share of the picture, the model found nothing worth erasing from. */
const EMPTY = 0.01

function coverageOf(mask: HTMLCanvasElement): number {
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  return ctx ? maskCoverage(ctx.getImageData(0, 0, mask.width, mask.height).data) : 1
}
const mb = (bytes: number) => Math.round(bytes / 1_000_000)

/**
 * Cuts the character out of the portrait: the model runs (in the browser, see `segmentWorker.ts`),
 * then a brush touches up the mask — paint parts back in, erase what doesn't belong (a collage's
 * other panels, background the model kept). Saved per picture; `onSaved(null)` when removed.
 */
export function CutoutDialog({
  image,
  storageKey,
  initialMask,
  onClose,
  onSaved,
}: {
  image: HTMLImageElement
  storageKey: string
  initialMask: HTMLCanvasElement | null
  onClose: () => void
  onSaved: (mask: HTMLCanvasElement | null) => void
}) {
  const t = useT()
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const viewRef = useRef<HTMLCanvasElement>(null)
  const size = workSize(image)
  const mask = useRef<HTMLCanvasElement | null>(initialMask ? copy(initialMask) : null)
  const undo = useRef<ImageData[]>([])
  const [stage, setStage] = useState<Stage>(initialMask ? 'edit' : 'intro')
  const [progress, setProgress] = useState<CutoutProgress | null>(null)
  const [error, setError] = useState('')
  const [brush, setBrush] = useState<Brush>(() => (initialMask && coverageOf(initialMask) < EMPTY ? 'add' : 'erase'))
  const [empty, setEmpty] = useState(false)
  const [cached, setCached] = useState<boolean | null>(null)
  const [brushSize, setBrushSize] = useState(48)
  const [undoCount, setUndoCount] = useState(0)
  const [cursor, setCursor] = useState<{ x: number; y: number; r: number } | null>(null)
  const [crop, setCrop] = useState<Crop>(FULL_CROP)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  useEffect(() => {
    if (stage === 'working') return
    let live = true
    void modelCached().then((c) => live && setCached(c))
    return () => {
      live = false
    }
  }, [stage])

  function copy(source: HTMLCanvasElement) {
    const c = makeCanvas(size.w, size.h)
    c.getContext('2d')?.drawImage(source, 0, 0, size.w, size.h)
    return c
  }

  /** The editor view: the picture faint, the cut-out on top. */
  const paint = () => {
    const view = viewRef.current
    const m = mask.current
    const ctx = view?.getContext('2d')
    if (!view || !ctx || !m) return
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, view.width, view.height)
    ctx.globalAlpha = 0.22
    ctx.drawImage(image, 0, 0, view.width, view.height)
    ctx.globalAlpha = 1
    const cut = makeCanvas(view.width, view.height)
    const cctx = cut.getContext('2d')
    if (!cctx) return
    cctx.drawImage(image, 0, 0, view.width, view.height)
    cctx.globalCompositeOperation = 'destination-in'
    cctx.drawImage(m, 0, 0, view.width, view.height)
    ctx.drawImage(cut, 0, 0)
  }

  useEffect(() => {
    if (stage === 'edit') paint()
  })

  const run = async () => {
    setStage('working')
    setProgress(null)
    try {
      mask.current = await cutOut(image, crop, setProgress)
      undo.current = []
      setUndoCount(0)
      // Nothing found: paint the figure in rather than erase.
      const nothing = coverageOf(mask.current) < EMPTY
      setEmpty(nothing)
      setBrush(nothing ? 'add' : 'erase')
      setStage('edit')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setStage('error')
    }
  }

  // Brush strokes, in work pixels.
  const last = useRef<{ x: number; y: number } | null>(null)
  const toWork = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) / rect.width) * size.w, y: ((e.clientY - rect.top) / rect.height) * size.h, scale: rect.width / size.w }
  }
  const stroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const ctx = mask.current?.getContext('2d')
    if (!ctx) return
    ctx.globalCompositeOperation = brush === 'erase' ? 'destination-out' : 'source-over'
    ctx.strokeStyle = ctx.fillStyle = '#ffffff'
    ctx.lineWidth = brushSize
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x + 0.01, to.y)
    ctx.stroke()
    paint()
  }
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = mask.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    undo.current = [...undo.current.slice(-(UNDO_STEPS - 1)), ctx.getImageData(0, 0, size.w, size.h)]
    setUndoCount(undo.current.length)
    const p = toWork(e)
    last.current = p
    stroke(p, p)
  }
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = toWork(e)
    const rect = e.currentTarget.getBoundingClientRect()
    setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: (brushSize * p.scale) / 2 })
    if (!last.current) return
    stroke(last.current, p)
    last.current = p
  }
  const onUp = () => {
    last.current = null
  }
  const undoStep = () => {
    const snapshot = undo.current.pop()
    setUndoCount(undo.current.length)
    if (snapshot) mask.current?.getContext('2d')?.putImageData(snapshot, 0, 0)
    paint()
  }

  const save = async () => {
    if (!mask.current) return
    try {
      await saveMask(storageKey, mask.current)
    } catch {
      // Not stored (private mode, quota) — still used for this visit.
    }
    onSaved(mask.current)
  }
  const remove = async () => {
    await deleteMask(storageKey).catch(() => undefined)
    onSaved(null)
  }

  const progressText = () => {
    if (!progress) return t('portrait.cutout.phaseStart')
    if (progress.phase === 'download') return t('portrait.cutout.phaseDownload', { done: mb(progress.loaded), total: mb(progress.total) })
    return t(progress.phase === 'prepare' ? 'portrait.cutout.phasePrepare' : progress.phase === 'fallback' ? 'portrait.cutout.phaseFallback' : 'portrait.cutout.phaseRun')
  }
  const fraction = progress?.phase === 'download' ? progress.loaded / progress.total : progress ? 1 : 0

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault()
        if (stage !== 'working') onClose()
      }}
      className="token-dialog rpg-panel m-auto w-[min(48rem,calc(100vw-1.5rem))] bg-surface p-0 text-fg"
    >
      <div className="token-scroll">
        <header className="licenses-head">
          <ArcaneSigil className="licenses-sigil" />
          <div className="min-w-0 flex-1">
            <p className="licenses-kicker">{t('portrait.cutout.kicker')}</p>
            <h2 id={`${id}-title`} className="font-display text-xl font-bold tracking-wide text-fg sm:text-2xl">
              {t('portrait.cutout.title')}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t(stage === 'edit' ? 'portrait.cutout.editHint' : 'portrait.cutout.intro')}</p>
          </div>
          <button type="button" className="licenses-close" onClick={onClose} disabled={stage === 'working'} aria-label={t('common.close')} title={t('common.close')}>
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        {stage === 'intro' && (
          <div className="cutout-intro">
            <CropPicker image={image} crop={crop} onChange={setCrop} label={t('portrait.cutout.cropLabel')} />
            <p className="token-hint">{t('portrait.cutout.cropHint')}</p>
            <p>{t('portrait.cutout.download', { mb: mb(MODEL.bytes) })}</p>
            <p className="token-hint">{t('portrait.cutout.privacy')}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="rpg-button token-download" onClick={() => void run()}>
                {t('portrait.cutout.start')}
              </button>
              <button type="button" className="token-chip" onClick={() => setCrop(FULL_CROP)} disabled={crop === FULL_CROP}>
                {t('portrait.cutout.cropReset')}
              </button>
            </div>
          </div>
        )}

        {stage === 'working' && (
          <div className="cutout-intro" aria-live="polite">
            <p>{progressText()}</p>
            <div className="cutout-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction * 100)}>
              <span style={{ transform: `scaleX(${fraction})` }} />
            </div>
          </div>
        )}

        {stage === 'error' && (
          <div className="cutout-intro">
            <p className="text-danger">{t('portrait.cutout.failed', { error })}</p>
            <button type="button" className="rpg-button token-download" onClick={() => void run()}>
              {t('portrait.cutout.retry')}
            </button>
          </div>
        )}

        {stage === 'edit' && (
          <div className="cutout-editor">
            {empty && <p className="cutout-note">{t('portrait.cutout.nothingFound')}</p>}
            <div className="cutout-view" onPointerLeave={() => setCursor(null)}>
              <canvas
                ref={viewRef}
                width={size.w}
                height={size.h}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label={t('portrait.cutout.canvas')}
              />
              {cursor && <span className="cutout-cursor" style={{ left: cursor.x, top: cursor.y, width: cursor.r * 2, height: cursor.r * 2 }} />}
            </div>
            <div className="cutout-tools">
              <div role="radiogroup" aria-label={t('portrait.cutout.brush')} className="flex flex-wrap gap-1.5">
                <button type="button" role="radio" aria-checked={brush === 'erase'} className="token-chip" onClick={() => setBrush('erase')}>
                  {t('portrait.cutout.erase')}
                </button>
                <button type="button" role="radio" aria-checked={brush === 'add'} className="token-chip" onClick={() => setBrush('add')}>
                  {t('portrait.cutout.add')}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-fg-muted">
                {t('portrait.cutout.brushSize')}
                <input type="range" min={6} max={200} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="token-range w-28" />
              </label>
              <button type="button" className="token-chip" onClick={undoStep} disabled={undoCount === 0}>
                {t('portrait.cutout.undo')}
              </button>
              <button type="button" className="token-chip" onClick={() => setStage('intro')}>
                {t('portrait.cutout.rerun')}
              </button>
              {initialMask && (
                <button type="button" className="token-chip" onClick={() => void remove()}>
                  {t('portrait.cutout.remove')}
                </button>
              )}
              <button type="button" className="rpg-button ml-auto px-4 py-1.5" onClick={() => void save()}>
                {t('portrait.cutout.save')}
              </button>
            </div>
          </div>
        )}
        {cached && stage !== 'working' && (
          <p className="cutout-storage">
            {t('portrait.cutout.stored', { mb: mb(MODEL.bytes) })}
            <button
              type="button"
              className="token-link"
              onClick={() => {
                void deleteModel().then(() => setCached(false))
              }}
            >
              {t('portrait.cutout.deleteModel')}
            </button>
          </p>
        )}
      </div>
    </dialog>
  )
}

/**
 * Picks the part of the picture the model looks at: drag a frame around the character. Keyboard:
 * the arrow keys move the frame, with Shift they resize it.
 */
function CropPicker({ image, crop, onChange, label }: { image: HTMLImageElement; crop: Crop; onChange: (c: Crop) => void; label: string }) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)), y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)) }
  }
  const frame = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) })
  return (
    <div
      className="cutout-crop"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={`${Math.round(crop.x * 100)}% ${Math.round(crop.y * 100)}%, ${Math.round(crop.w * 100)}% × ${Math.round(crop.h * 100)}%`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = at(e)
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        const f = frame(start.current, at(e))
        if (f.w > 0.03 && f.h > 0.03) onChange(clampCrop(f))
      }}
      onPointerUp={() => {
        start.current = null
      }}
      onKeyDown={(e) => {
        const step = 0.02
        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
        if (!d) return
        e.preventDefault()
        onChange(clampCrop(e.shiftKey ? { ...crop, w: crop.w + d[0], h: crop.h + d[1] } : { ...crop, x: crop.x + d[0], y: crop.y + d[1] }))
      }}
    >
      <img src={image.src} alt="" draggable={false} />
      <span className="cutout-frame" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} />
    </div>
  )
}
