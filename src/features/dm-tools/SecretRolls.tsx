import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { rollDamage } from '../../dice/notation'
import { useT, type TranslationKey } from '../../i18n/useI18n'
import { characterSkillBonus, formatModifier, passivePerception } from '../../rules/deriveStats'
import { useVaultStore } from '../../store/vaultStore'
import type { SkillKey } from '../../vault/types'
import { GHOST_BUTTON, INPUT, rollD20 } from './ui'
import { HelpButton } from './HelpButton'

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100]
const SECRET_SKILLS: SkillKey[] = ['perception', 'insight', 'stealth', 'investigation', 'survival']
const MAX_HISTORY = 12

interface SecretRoll {
  id: number
  label: string
  total: number
  detail: string
  /** A natural 20 or 1 on a d20. */
  edge?: 'crit' | 'fumble'
}

interface GroupRoll {
  skill: SkillKey
  results: { name: string; total: number; natural: number; passive: number }[]
}

let nextRollId = 1

/** Rolls only the DM sees — with a veil that hides the results from players glancing at the screen. */
export function SecretRolls() {
  const t = useT()
  const characters = useVaultStore((s) => s.vault.characters)
  const [history, setHistory] = useState<SecretRoll[]>([])
  const [formula, setFormula] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [veiled, setVeiled] = useState(false)
  const [skill, setSkill] = useState<SkillKey>('perception')
  const [group, setGroup] = useState<GroupRoll | null>(null)

  const push = (roll: Omit<SecretRoll, 'id'>) => setHistory((h) => [{ ...roll, id: nextRollId++ }, ...h].slice(0, MAX_HISTORY))

  const rollFormula = (raw: string) => {
    const result = rollDamage(raw)
    if (!result) {
      setInvalid(true)
      return false
    }
    setInvalid(false)
    const single20 = /^\s*(1)?[dw]20\s*([+-]\s*\d+)?\s*$/i.test(raw)
    const natural = result.rolls[0]
    push({
      label: raw.replace(/\s+/g, ''),
      // Unlike damage, a secret check may well end below 0.
      total: result.rolls.reduce((s, r) => s + r, 0) + result.modifier,
      detail: result.rolls.length > 1 || result.modifier ? `[${result.rolls.join(', ')}]${result.modifier ? ` ${formatModifier(result.modifier)}` : ''}` : '',
      edge: single20 ? (natural === 20 ? 'crit' : natural === 1 ? 'fumble' : undefined) : undefined,
    })
    return true
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (formula.trim() && rollFormula(formula)) setFormula('')
  }

  const rollGroup = () =>
    setGroup({
      skill,
      results: characters.map(({ frontmatter: c }) => {
        const natural = rollD20()
        const bonus = characterSkillBonus(c, skill)
        return { name: c.name, natural, total: natural + bonus, passive: skill === 'perception' ? passivePerception(c) : 10 + bonus }
      }),
    })

  const veil = veiled ? 'blur-sm transition hover:blur-none focus-within:blur-none' : ''

  return (
    <Card
      title={t('dm.dice.title')} titleExtra={<HelpButton tool="dice" />}
      aside={
        <button
          type="button"
          onClick={() => setVeiled((v) => !v)}
          aria-pressed={veiled}
          className={`${GHOST_BUTTON} ${veiled ? 'border-trim/70 bg-trim/10 text-trim' : ''}`}
          title={t('dm.dice.veilHint')}
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            {veiled ? <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-2.8 3.3M6.2 7.6C4 9.2 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1" /> : <path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6Zm9 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />}
          </svg>
          {t('dm.dice.veil')}
        </button>
      }
    >
      <div className="mb-2 flex flex-wrap gap-1.5">
        {QUICK_DICE.map((sides) => (
          <button
            key={sides}
            type="button"
            onClick={() => rollFormula(`1d${sides}`)}
            className="min-w-11 rounded-md border border-trim/30 bg-surface-2/60 px-2 py-1.5 font-display text-xs font-bold text-fg transition hover:-translate-y-0.5 hover:border-trim hover:text-trim"
          >
            d{sides}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mb-3 flex gap-2">
        <input
          value={formula}
          onChange={(e) => {
            setFormula(e.target.value)
            setInvalid(false)
          }}
          placeholder={t('dm.dice.formulaPlaceholder')}
          aria-label={t('dm.dice.formula')}
          aria-invalid={invalid}
          className={`${INPUT} flex-1 ${invalid ? 'border-danger/70' : ''}`}
        />
        <button type="submit" className="rpg-button" disabled={!formula.trim()}>
          {t('dm.dice.roll')}
        </button>
      </form>
      {invalid && <p className="-mt-2 mb-2 text-xs text-danger">{t('dm.dice.invalid')}</p>}

      <div className={veil} tabIndex={veiled ? 0 : undefined}>
        {history.length === 0 ? (
          <p className="rounded-lg border border-dashed border-trim/20 px-4 py-4 text-center text-sm text-fg-muted">{t('dm.dice.empty')}</p>
        ) : (
          <ol className="flex max-h-44 flex-col gap-1 overflow-y-auto pr-1">
            {history.map((r, i) => (
              <li key={r.id} className={`flex items-baseline gap-3 rounded-md px-2 py-1 ${i === 0 ? 'bg-trim/10' : ''}`}>
                <span className="w-16 shrink-0 truncate text-xs text-fg-muted">{r.label}</span>
                <span className={`font-display text-lg font-bold tabular-nums ${r.edge === 'crit' ? 'text-success' : r.edge === 'fumble' ? 'text-danger' : 'text-fg'}`}>{r.total}</span>
                <span className="min-w-0 truncate text-xs text-fg-muted">
                  {r.detail}
                  {r.edge && ` ${t(r.edge === 'crit' ? 'dm.dice.nat20' : 'dm.dice.nat1')}`}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {characters.length > 0 && (
        <div className="mt-4 border-t border-trim/15 pt-3">
          <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted">{t('dm.dice.groupTitle')}</p>
          <div className="mb-2 flex flex-wrap gap-2">
            <select value={skill} onChange={(e) => setSkill(e.target.value as SkillKey)} aria-label={t('dm.dice.groupSkill')} className={`${INPUT} flex-1`}>
              {SECRET_SKILLS.map((s) => (
                <option key={s} value={s}>
                  {t(`skill.${s}` as TranslationKey)}
                </option>
              ))}
            </select>
            <button type="button" onClick={rollGroup} className={`${GHOST_BUTTON} border-accent/40 text-accent hover:border-accent hover:bg-accent/10`}>
              {t('dm.dice.groupRoll')}
            </button>
          </div>
          {group && (
            <ul className={`grid grid-cols-1 gap-1 sm:grid-cols-2 ${veil}`} tabIndex={veiled ? 0 : undefined}>
              {[...group.results]
                .sort((a, b) => b.total - a.total)
                .map((r) => (
                  <li key={r.name} className="flex items-baseline gap-2 rounded-md bg-surface-2/50 px-2 py-1">
                    <span className="min-w-0 flex-1 truncate text-sm text-fg">{r.name}</span>
                    <span className={`font-display font-bold tabular-nums ${r.natural === 20 ? 'text-success' : r.natural === 1 ? 'text-danger' : 'text-fg'}`}>{r.total}</span>
                    <span className="text-[0.65rem] text-fg-muted" title={t('dm.dice.passive')}>
                      ({r.passive})
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}
