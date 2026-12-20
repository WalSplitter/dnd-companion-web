import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { useT } from '../../i18n/useI18n'
import { newId, useDmStore } from './dmStore'
import { HelpButton } from './HelpButton'
import {
  advanceTime,
  clearExpired,
  formatClock,
  formatDuration,
  readClock,
  remaining,
  START_TIME,
  startTimer,
  TIMER_LENGTH,
  type DayPart,
  type GameTimer,
} from './timekeeping'
import { GHOST_BUTTON, ICON_BUTTON, INPUT, NUMBER_INPUT, toNumber } from './ui'

const STEPS: { minutes: number; key: 'dm.time.plus1m' | 'dm.time.plus10m' | 'dm.time.plus1h' | 'dm.time.longRest' }[] = [
  { minutes: 1, key: 'dm.time.plus1m' },
  { minutes: 10, key: 'dm.time.plus10m' },
  { minutes: 60, key: 'dm.time.plus1h' },
  { minutes: 8 * 60, key: 'dm.time.longRest' },
]

const PART_GLYPH: Record<DayPart, string> = {
  night: '☾',
  dawn: '◒',
  morning: '☀',
  noon: '☀',
  afternoon: '☀',
  evening: '◓',
}

const LIGHTS = ['torch', 'lantern', 'light'] as const

/** The time in the world, and the light sources and spells burning down with it. */
export function Timekeeper() {
  const t = useT()
  const time = useDmStore((s) => s.time)
  const setTime = useDmStore((s) => s.setTime)
  const [name, setName] = useState('')
  const [minutes, setMinutes] = useState('10')
  const clock = readClock(time.minutes)
  const units = { h: t('dm.time.unitH'), min: t('dm.time.unitMin') }
  const spent = time.timers.some((x) => remaining(x, time.minutes) === 0)

  const timerName = (x: GameTimer) => (x.kind === 'custom' ? x.name || t('dm.time.custom') : t(`dm.time.kind.${x.kind}`))

  const addCustom = (e: FormEvent) => {
    e.preventDefault()
    const length = Math.max(1, toNumber(minutes, 10))
    setTime((s) => startTimer(s, { id: newId(), kind: 'custom', name: name.trim() || undefined, length }))
    setName('')
  }

  return (
    <Card title={t('dm.tool.time')} titleExtra={<HelpButton tool="time" />}>
      <div className="mb-3 flex items-center gap-4 rounded-xl border border-trim/30 bg-surface-2/40 px-4 py-3">
        <span className="text-3xl leading-none text-trim" aria-hidden>
          {PART_GLYPH[clock.part]}
        </span>
        <div className="flex-1">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-fg-muted">
            {t('dm.time.day', { n: clock.day })} · {t(`dm.time.part.${clock.part}`)}
          </p>
          <p className="font-display text-3xl font-bold tabular-nums text-fg">{formatClock(clock)}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t('dm.time.resetConfirm'))) setTime(() => START_TIME)
          }}
          className={`${GHOST_BUTTON} hover:border-danger/60 hover:text-danger`}
        >
          {t('dm.time.reset')}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setTime((s) => advanceTime(s, -10))} className={GHOST_BUTTON} title={t('dm.time.backHint')}>
          {t('dm.time.minus10m')}
        </button>
        {STEPS.map((s) => (
          <button key={s.key} type="button" onClick={() => setTime((st) => advanceTime(st, s.minutes))} className={`${GHOST_BUTTON} ${s.minutes >= 480 ? 'border-accent/40 text-accent hover:border-accent hover:bg-accent/10' : ''}`}>
            {t(s.key)}
          </button>
        ))}
      </div>

      <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted">{t('dm.time.timers')}</p>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {LIGHTS.map((kind) => (
          <button key={kind} type="button" onClick={() => setTime((s) => startTimer(s, { id: newId(), kind, length: TIMER_LENGTH[kind] }))} className={GHOST_BUTTON}>
            + {t(`dm.time.kind.${kind}`)}
          </button>
        ))}
      </div>
      <form onSubmit={addCustom} className="mb-3 flex flex-wrap gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('dm.time.customPlaceholder')} aria-label={t('dm.time.customName')} className={`${INPUT} min-w-32 flex-1`} />
        <input value={minutes} onChange={(e) => setMinutes(e.target.value)} inputMode="numeric" aria-label={t('dm.time.customMinutes')} className={NUMBER_INPUT} />
        <span className="self-center text-xs text-fg-muted">{units.min}</span>
        <button type="submit" className={GHOST_BUTTON}>
          + {t('dm.time.start')}
        </button>
      </form>

      {time.timers.length === 0 ? (
        <p className="rounded-lg border border-dashed border-trim/20 px-4 py-3 text-center text-sm text-fg-muted">{t('dm.time.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {time.timers.map((x) => {
            const left = remaining(x, time.minutes)
            const ratio = x.length > 0 ? left / x.length : 0
            return (
              <li key={x.id} className={`flex items-center gap-3 rounded-md px-2 py-1 ${left === 0 ? 'bg-danger/10' : 'bg-surface-2/40'}`}>
                <span className={`min-w-0 flex-1 truncate text-sm ${left === 0 ? 'text-danger line-through' : 'text-fg'}`}>{timerName(x)}</span>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                  <div className={`h-full transition-[width] ${ratio > 0.25 ? 'bg-warning' : 'bg-danger'}`} style={{ width: `${ratio * 100}%` }} />
                </div>
                <span className={`w-24 text-right text-xs tabular-nums ${left === 0 ? 'font-bold text-danger' : 'text-fg-muted'}`}>
                  {left === 0 ? t('dm.time.spent') : formatDuration(left, units)}
                </span>
                <button
                  type="button"
                  onClick={() => setTime((s) => ({ ...s, timers: s.timers.filter((y) => y.id !== x.id) }))}
                  className={`${ICON_BUTTON} hover:text-danger`}
                  aria-label={t('dm.time.remove', { name: timerName(x) })}
                >
                  ✕
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {spent && (
        <button type="button" onClick={() => setTime(clearExpired)} className={`${GHOST_BUTTON} mt-2`}>
          {t('dm.time.clearSpent')}
        </button>
      )}
    </Card>
  )
}
