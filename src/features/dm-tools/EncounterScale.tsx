import { useState } from 'react'
import { Card } from '../../components/Card'
import { useT } from '../../i18n/useI18n'
import { useVaultStore } from '../../store/vaultStore'
import { newId, useDmStore } from './dmStore'
import { budgetFill, CHALLENGE_RATINGS, clampLevel, partyBudget, rateEncounter, xpForChallenge, type Difficulty } from './encounter'
import { characterLevel } from './party'
import { GHOST_BUTTON, ICON_BUTTON, INPUT, NUMBER_INPUT, rollD20, toNumber } from './ui'
import { HelpButton } from './HelpButton'

const TONE: Record<Difficulty, string> = {
  trivial: 'text-fg-muted',
  low: 'text-success',
  moderate: 'text-warning',
  high: 'text-danger',
  deadly: 'text-danger',
}

const BAR: Record<Difficulty, string> = {
  trivial: 'bg-fg-muted/50',
  low: 'bg-success',
  moderate: 'bg-warning',
  high: 'bg-danger/80',
  deadly: 'bg-danger',
}

const fmt = (n: number) => n.toLocaleString()

/** Weighs the monsters' XP against the party's budget (DMG 2024) — and hands the fight to the tracker. */
export function EncounterScale() {
  const t = useT()
  const plan = useDmStore((s) => s.encounter)
  const setEncounter = useDmStore((s) => s.setEncounter)
  const setInitiative = useDmStore((s) => s.setInitiative)
  const characters = useVaultStore((s) => s.vault.characters)
  const [sent, setSent] = useState(false)

  const budget = partyBudget(plan.levels)
  const xp = plan.monsters.reduce((sum, m) => sum + xpForChallenge(m.cr) * m.count, 0)
  const difficulty = rateEncounter(xp, budget)
  const fill = budgetFill(xp, budget)
  const marks = budget.high > 0 ? [budget.low, budget.moderate, budget.high].map((v) => v / (budget.high * 1.5)) : []

  const setLevel = (index: number, level: number) => setEncounter((p) => ({ ...p, levels: p.levels.map((l, i) => (i === index ? clampLevel(level) : l)) }))

  const sendToTracker = () => {
    const combatants = plan.monsters.flatMap((m) =>
      Array.from({ length: m.count }, (_, i) => ({
        id: newId(),
        name: m.count > 1 ? `${m.name || t('dm.enc.monster')} ${i + 1}` : m.name || t('dm.enc.monster'),
        initiative: rollD20(),
        bonus: 0,
        hero: false,
      })),
    )
    setInitiative((s) => ({ ...s, combatants: [...s.combatants, ...combatants] }))
    setSent(true)
    window.setTimeout(() => setSent(false), 2000)
  }

  return (
    <Card title={t('dm.enc.title')} titleExtra={<HelpButton tool="encounter" />}>
      <div className="mb-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted">{t('dm.enc.party', { n: plan.levels.length })}</p>
          <span className="flex-1" />
          {characters.length > 0 && (
            <button
              type="button"
              onClick={() => setEncounter((p) => ({ ...p, levels: characters.map((c) => characterLevel(c.frontmatter)) }))}
              className={`${GHOST_BUTTON} border-accent/40 text-accent hover:border-accent hover:bg-accent/10`}
            >
              {t('dm.enc.fromVault')}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {/* Heroes have no identity here, only a level: the index is the key. */}
          {plan.levels.map((level, i) => (
            <div key={i} className="flex items-center rounded-full border border-trim/25 bg-surface-2/60 pl-1">
              <button type="button" onClick={() => setLevel(i, level - 1)} className={`${ICON_BUTTON} size-6 rounded-full`} aria-label={t('dm.enc.levelDown')}>
                −
              </button>
              <span className="min-w-12 text-center text-xs tabular-nums text-fg">{t('dm.enc.level', { n: level })}</span>
              <button type="button" onClick={() => setLevel(i, level + 1)} className={`${ICON_BUTTON} size-6 rounded-full`} aria-label={t('dm.enc.levelUp')}>
                +
              </button>
              <button
                type="button"
                onClick={() => setEncounter((p) => ({ ...p, levels: p.levels.filter((_, j) => j !== i) }))}
                className={`${ICON_BUTTON} size-6 rounded-full text-[0.65rem] hover:text-danger`}
                aria-label={t('dm.enc.removeHero')}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setEncounter((p) => ({ ...p, levels: [...p.levels, p.levels.at(-1) ?? 1] }))}
            className="rounded-full border border-dashed border-trim/30 px-3 py-1 text-xs text-fg-muted transition hover:border-trim hover:text-fg"
          >
            + {t('dm.enc.addHero')}
          </button>
        </div>
      </div>

      <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted">{t('dm.enc.monsters')}</p>
      <ul className="mb-2 flex flex-col gap-1.5">
        {plan.monsters.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-2">
            <input
              value={m.name}
              onChange={(e) => setEncounter((p) => ({ ...p, monsters: p.monsters.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)) }))}
              placeholder={t('dm.enc.monsterPlaceholder')}
              aria-label={t('dm.init.name')}
              className={`${INPUT} min-w-28 flex-1`}
            />
            <label className="flex items-center gap-1 text-xs text-fg-muted">
              ×
              <input
                value={String(m.count)}
                onChange={(e) =>
                  setEncounter((p) => ({ ...p, monsters: p.monsters.map((x) => (x.id === m.id ? { ...x, count: Math.min(99, Math.max(1, toNumber(e.target.value, 1))) } : x)) }))
                }
                inputMode="numeric"
                aria-label={t('dm.init.count')}
                className={`${NUMBER_INPUT} w-12`}
              />
            </label>
            <label className="flex items-center gap-1 text-xs text-fg-muted">
              {t('dm.enc.cr')}
              <select
                value={m.cr}
                onChange={(e) => setEncounter((p) => ({ ...p, monsters: p.monsters.map((x) => (x.id === m.id ? { ...x, cr: e.target.value } : x)) }))}
                className={`${INPUT} py-1.5`}
              >
                {CHALLENGE_RATINGS.map((r) => (
                  <option key={r.cr} value={r.cr}>
                    {r.cr}
                  </option>
                ))}
              </select>
            </label>
            <span className="w-20 text-right text-xs tabular-nums text-fg-muted">{fmt(xpForChallenge(m.cr) * m.count)} XP</span>
            <button
              type="button"
              onClick={() => setEncounter((p) => ({ ...p, monsters: p.monsters.filter((x) => x.id !== m.id) }))}
              className={`${ICON_BUTTON} hover:text-danger`}
              aria-label={t('dm.init.remove')}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setEncounter((p) => ({ ...p, monsters: [...p.monsters, { id: newId(), name: '', cr: '1', count: 1 }] }))}
        className="mb-4 rounded-full border border-dashed border-trim/30 px-3 py-1 text-xs text-fg-muted transition hover:border-trim hover:text-fg"
      >
        + {t('dm.enc.addMonster')}
      </button>

      <div className="rounded-xl border border-trim/20 bg-surface-2/40 p-3">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <p className={`font-display text-lg font-bold uppercase tracking-[0.12em] ${TONE[difficulty]}`}>{t(`dm.enc.difficulty.${difficulty}`)}</p>
          <p className="text-sm tabular-nums text-fg">
            {fmt(xp)} <span className="text-fg-muted">XP</span>
          </p>
        </div>
        <div className="relative mb-1.5 h-2.5 rounded-full bg-surface-2">
          <div className={`h-full rounded-full ${BAR[difficulty]} transition-[width] duration-300`} style={{ width: `${fill * 100}%` }} />
          {marks.map((m, i) => (
            <span key={i} className="absolute top-[-3px] h-[calc(100%+6px)] w-px bg-fg/40" style={{ left: `${m * 100}%` }} aria-hidden />
          ))}
        </div>
        <div className="mb-2 grid grid-cols-3 gap-2 text-center text-[0.7rem] text-fg-muted">
          <span>
            {t('dm.enc.difficulty.low')} ≤ {fmt(budget.low)}
          </span>
          <span>
            {t('dm.enc.difficulty.moderate')} ≤ {fmt(budget.moderate)}
          </span>
          <span>
            {t('dm.enc.difficulty.high')} ≤ {fmt(budget.high)}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-fg-muted">{t(`dm.enc.verdict.${difficulty}`)}</p>
        {plan.monsters.length > 0 && (
          <button type="button" onClick={sendToTracker} className={`${GHOST_BUTTON} mt-3`}>
            {sent ? `✓ ${t('dm.enc.sent')}` : t('dm.enc.toTracker')}
          </button>
        )}
      </div>
      <p className="mt-2 text-[0.65rem] text-fg-muted/70">{t('dm.enc.source')}</p>
    </Card>
  )
}
