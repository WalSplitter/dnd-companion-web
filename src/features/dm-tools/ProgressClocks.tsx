import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { useT } from '../../i18n/useI18n'
import { CLOCK_SIZES, clickSegment, isComplete, setFilled, type ProgressClock } from './clocks'
import { newId, useDmStore } from './dmStore'
import { HelpButton } from './HelpButton'
import { GHOST_BUTTON, ICON_BUTTON, INPUT } from './ui'

const R = 40
const C = 50

/** The point on the clock's rim at `fraction` of a full turn, starting at 12 o'clock. */
function rim(fraction: number): string {
  const a = fraction * 2 * Math.PI - Math.PI / 2
  return `${C + R * Math.cos(a)} ${C + R * Math.sin(a)}`
}

function ClockFace({ clock, onClick }: { clock: ProgressClock; onClick: (index: number) => void }) {
  const t = useT()
  const done = isComplete(clock)
  return (
    <svg viewBox="0 0 100 100" className={`size-20 shrink-0 ${done ? 'drop-shadow-[0_0_10px_var(--color-danger)]' : ''}`}>
      {Array.from({ length: clock.segments }, (_, i) => {
        const filled = i < clock.filled
        return (
          <path
            key={i}
            d={`M ${C} ${C} L ${rim(i / clock.segments)} A ${R} ${R} 0 0 1 ${rim((i + 1) / clock.segments)} Z`}
            onClick={() => onClick(i)}
            role="button"
            aria-label={t('dm.clocks.segment', { n: i + 1, name: clock.name })}
            className={`cursor-pointer stroke-surface stroke-[2.5] transition-colors ${
              filled ? (done ? 'fill-danger' : 'fill-trim') : 'fill-surface-2 hover:fill-trim/30'
            }`}
          />
        )
      })}
      <circle cx={C} cy={C} r={R} className="pointer-events-none fill-none stroke-trim/60 stroke-[1.5]" />
    </svg>
  )
}

/** Clocks for what moves on behind the scenes: fill a segment, and when it's full, it happens. */
export function ProgressClocks() {
  const t = useT()
  const clocks = useDmStore((s) => s.clocks)
  const setClocks = useDmStore((s) => s.setClocks)
  const [name, setName] = useState('')
  const [segments, setSegments] = useState<number>(6)

  const update = (c: ProgressClock) => setClocks((list) => list.map((x) => (x.id === c.id ? c : x)))

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setClocks((list) => [...list, { id: newId(), name: name.trim(), segments, filled: 0 }])
    setName('')
  }

  return (
    <Card title={t('dm.tool.clocks')} titleExtra={<HelpButton tool="clocks" />}>
      {clocks.length === 0 ? (
        <p className="mb-3 rounded-lg border border-dashed border-trim/20 px-4 py-4 text-center text-sm text-fg-muted">{t('dm.clocks.empty')}</p>
      ) : (
        <ul className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {clocks.map((c) => (
            <li key={c.id} className={`flex items-center gap-3 rounded-lg border px-2.5 py-2 ${isComplete(c) ? 'border-danger/60 bg-danger/5' : 'border-trim/15 bg-surface-2/40'}`}>
              <ClockFace clock={c} onClick={(i) => update(clickSegment(c, i))} />
              <div className="min-w-0 flex-1">
                <input
                  value={c.name}
                  onChange={(e) => update({ ...c, name: e.target.value })}
                  aria-label={t('dm.clocks.name')}
                  className="w-full truncate bg-transparent font-semibold text-fg focus:outline-none"
                />
                <p className={`text-xs tabular-nums ${isComplete(c) ? 'font-bold text-danger' : 'text-fg-muted'}`}>
                  {isComplete(c) ? t('dm.clocks.complete') : `${c.filled} / ${c.segments}`}
                </p>
                <div className="mt-1 flex items-center gap-1">
                  <button type="button" onClick={() => update(setFilled(c, c.filled - 1))} disabled={c.filled === 0} className={ICON_BUTTON} aria-label={t('dm.clocks.less')}>
                    −
                  </button>
                  <button type="button" onClick={() => update(setFilled(c, c.filled + 1))} disabled={isComplete(c)} className={ICON_BUTTON} aria-label={t('dm.clocks.more')}>
                    +
                  </button>
                  <span className="flex-1" />
                  <button
                    type="button"
                    onClick={() => setClocks((list) => list.filter((x) => x.id !== c.id))}
                    className={`${ICON_BUTTON} hover:text-danger`}
                    aria-label={t('dm.clocks.remove', { name: c.name })}
                    title={t('dm.clocks.remove', { name: c.name })}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('dm.clocks.placeholder')} aria-label={t('dm.clocks.name')} className={`${INPUT} min-w-36 flex-1`} />
        <select value={segments} onChange={(e) => setSegments(Number(e.target.value))} aria-label={t('dm.clocks.segments')} className={INPUT}>
          {CLOCK_SIZES.map((n) => (
            <option key={n} value={n}>
              {t('dm.clocks.segmentCount', { n })}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!name.trim()} className={GHOST_BUTTON}>
          + {t('dm.clocks.add')}
        </button>
      </form>
    </Card>
  )
}
