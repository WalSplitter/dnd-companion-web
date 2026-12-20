import { useState, type FormEvent } from 'react'
import { Card } from '../../components/Card'
import { useT } from '../../i18n/useI18n'
import { useVaultStore } from '../../store/vaultStore'
import { newId, useDmStore } from './dmStore'
import { applyHpChange, nextTurn, previousTurn, removeCombatant, resetFight, sortByInitiative, type Combatant } from './initiative'
import { heroCombatant } from './party'
import { GHOST_BUTTON, ICON_BUTTON, INPUT, NUMBER_INPUT, rollD20, toNumber } from './ui'
import { HelpButton } from './HelpButton'

/** Small caps above each field; the input itself sets its own type (regular weight). */
const FIELD_LABEL = 'flex flex-col gap-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted [&>input]:font-normal'

function signed(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`
}

/** Adds monsters or NPCs: a name, how many, their initiative bonus and (optional) HP and AC. */
function AddForm({ onAdd }: { onAdd: (combatants: Combatant[]) => void }) {
  const t = useT()
  const [name, setName] = useState('')
  const [count, setCount] = useState('1')
  const [bonus, setBonus] = useState('0')
  const [hp, setHp] = useState('')
  const [ac, setAc] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const base = name.trim()
    if (!base) return
    const n = Math.min(20, Math.max(1, toNumber(count, 1)))
    const b = toNumber(bonus)
    const maxHp = hp.trim() ? Math.max(1, toNumber(hp, 1)) : undefined
    const armor = ac.trim() ? toNumber(ac) : undefined
    onAdd(
      Array.from({ length: n }, (_, i) => ({
        id: newId(),
        name: n > 1 ? `${base} ${i + 1}` : base,
        initiative: rollD20() + b,
        bonus: b,
        hp: maxHp !== undefined ? { current: maxHp, max: maxHp } : undefined,
        ac: armor,
        hero: false,
      })),
    )
    setName('')
    setCount('1')
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2 rounded-lg border border-dashed border-trim/25 p-2.5">
      <label className={`${FIELD_LABEL} min-w-32 flex-1`}>
        {t('dm.init.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('dm.init.namePlaceholder')} className={INPUT} />
      </label>
      <label className={FIELD_LABEL}>
        {t('dm.init.count')}
        <input value={count} onChange={(e) => setCount(e.target.value)} inputMode="numeric" className={`${NUMBER_INPUT} w-12`} />
      </label>
      <label className={FIELD_LABEL}>
        {t('dm.init.bonus')}
        <input value={bonus} onChange={(e) => setBonus(e.target.value)} inputMode="numeric" className={`${NUMBER_INPUT} w-14`} />
      </label>
      <label className={FIELD_LABEL}>
        {t('dm.init.hp')}
        <input value={hp} onChange={(e) => setHp(e.target.value)} inputMode="numeric" placeholder="–" className={NUMBER_INPUT} />
      </label>
      <label className={FIELD_LABEL}>
        {t('dm.init.ac')}
        <input value={ac} onChange={(e) => setAc(e.target.value)} inputMode="numeric" placeholder="–" className={`${NUMBER_INPUT} w-14`} />
      </label>
      <button type="submit" disabled={!name.trim()} className="rpg-button">
        {t('dm.init.add')}
      </button>
    </form>
  )
}

function HpControl({ combatant, onChange }: { combatant: Combatant; onChange: (c: Combatant) => void }) {
  const t = useT()
  const [amount, setAmount] = useState('')
  const hp = combatant.hp
  if (!hp) return null
  const ratio = hp.max > 0 ? hp.current / hp.max : 0
  const tone = ratio <= 0 ? 'bg-danger/70' : ratio <= 0.25 ? 'bg-danger' : ratio <= 0.5 ? 'bg-warning' : 'bg-success'

  function apply(sign: 1 | -1) {
    const n = Math.abs(toNumber(amount))
    if (!n) return
    onChange(applyHpChange(combatant, sign * n))
    setAmount('')
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="w-20">
        <p className="text-right text-xs tabular-nums text-fg">
          <span className="font-bold">{hp.current}</span>
          <span className="text-fg-muted">/{hp.max}</span>
        </p>
        <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-surface-2">
          <div className={`h-full ${tone} transition-[width]`} style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }} />
        </div>
      </div>
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') apply(e.shiftKey ? -1 : 1)
        }}
        inputMode="numeric"
        placeholder="±"
        aria-label={t('dm.init.hpAmount', { name: combatant.name })}
        title={t('dm.init.hpAmountHint')}
        className={`${NUMBER_INPUT} w-12 py-1`}
      />
      <button type="button" onClick={() => apply(1)} className={`${ICON_BUTTON} hover:text-danger`} title={t('dm.init.damage')} aria-label={t('dm.init.damage')}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="m14.5 4.5 5 5M4 20l9-9m-2-6 8 8-3 3-8-8Z" />
        </svg>
      </button>
      <button type="button" onClick={() => apply(-1)} className={`${ICON_BUTTON} hover:text-success`} title={t('dm.init.heal')} aria-label={t('dm.init.heal')}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>
  )
}

function CombatantRow({ combatant, active, onChange, onRemove }: { combatant: Combatant; active: boolean; onChange: (c: Combatant) => void; onRemove: () => void }) {
  const t = useT()
  const down = combatant.hp !== undefined && combatant.hp.current <= 0
  return (
    <li
      aria-current={active ? 'step' : undefined}
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 transition ${
        active ? 'border-trim/80 bg-trim/10 shadow-[0_0_18px_color-mix(in_srgb,var(--color-trim)_22%,transparent)]' : 'border-trim/15 bg-surface-2/40'
      } ${down ? 'opacity-50' : ''}`}
    >
      <span className={`w-3 text-trim ${active ? '' : 'invisible'}`} aria-hidden>
        ▶
      </span>
      <input
        value={String(combatant.initiative)}
        onChange={(e) => onChange({ ...combatant, initiative: toNumber(e.target.value) })}
        onFocus={(e) => e.target.select()}
        inputMode="numeric"
        aria-label={t('dm.init.initiativeOf', { name: combatant.name })}
        className={`${NUMBER_INPUT} w-12 py-1 font-display font-bold`}
      />
      <div className="min-w-28 flex-1">
        <p className={`truncate font-semibold ${down ? 'line-through' : ''} ${combatant.hero ? 'text-accent' : 'text-fg'}`}>{combatant.name}</p>
        <input
          value={combatant.note ?? ''}
          onChange={(e) => onChange({ ...combatant, note: e.target.value || undefined })}
          placeholder={t('dm.init.notePlaceholder')}
          aria-label={t('dm.init.noteOf', { name: combatant.name })}
          className="w-full bg-transparent text-xs text-fg-muted placeholder:text-fg-muted/40 focus:text-fg focus:outline-none"
        />
      </div>
      <span className="text-xs tabular-nums text-fg-muted" title={t('dm.init.bonus')}>
        {signed(combatant.bonus)}
      </span>
      {combatant.ac !== undefined && (
        <span className="flex items-center gap-1 text-xs tabular-nums text-fg-muted" title={t('dm.init.ac')}>
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" />
          </svg>
          {combatant.ac}
        </span>
      )}
      <HpControl combatant={combatant} onChange={onChange} />
      <button type="button" onClick={onRemove} className={`${ICON_BUTTON} hover:text-danger`} title={t('dm.init.remove')} aria-label={t('dm.init.removeName', { name: combatant.name })}>
        ✕
      </button>
    </li>
  )
}

/** Who acts when: add monsters, pull in the party from the open vault, roll, and step through the turns. */
export function InitiativeTracker() {
  const t = useT()
  const state = useDmStore((s) => s.initiative)
  const setInitiative = useDmStore((s) => s.setInitiative)
  const characters = useVaultStore((s) => s.vault.characters)
  const order = sortByInitiative(state.combatants)
  const fighting = state.round > 0
  const active = order.find((c) => c.id === state.activeId)

  const present = new Set(state.combatants.filter((c) => c.hero).map((c) => c.name))
  const missingHeroes = characters.filter((c) => !present.has(c.frontmatter.name))

  const update = (c: Combatant) => setInitiative((s) => ({ ...s, combatants: s.combatants.map((x) => (x.id === c.id ? c : x)) }))

  const addHeroes = () => {
    const heroes = missingHeroes.map((c) => {
      const hero = heroCombatant(c.frontmatter, newId())
      return { ...hero, initiative: rollD20() + hero.bonus }
    })
    setInitiative((s) => ({ ...s, combatants: [...s.combatants, ...heroes] }))
  }

  const rollAll = () => setInitiative((s) => ({ ...s, combatants: s.combatants.map((c) => ({ ...c, initiative: rollD20() + c.bonus })) }))

  return (
    <Card
      title={t('dm.init.title')} titleExtra={<HelpButton tool="initiative" />}
      aside={
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-trim/30 px-3 py-0.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-trim">
            {fighting ? t('dm.init.round', { n: state.round }) : t('dm.init.setup')}
          </span>
        </div>
      }
    >
      <p className="mb-3 text-sm text-fg-muted">{active ? t('dm.init.turnOf', { name: active.name }) : t('dm.init.intro')}</p>

      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setInitiative(nextTurn)} disabled={order.length === 0} className="rpg-button">
          {fighting ? t('dm.init.next') : t('dm.init.start')} →
        </button>
        {fighting && (
          <button type="button" onClick={() => setInitiative(previousTurn)} className={GHOST_BUTTON}>
            ← {t('dm.init.previous')}
          </button>
        )}
        <button type="button" onClick={rollAll} disabled={order.length === 0} className={GHOST_BUTTON} title={t('dm.init.rollAllHint')}>
          {t('dm.init.rollAll')}
        </button>
        {missingHeroes.length > 0 && (
          <button type="button" onClick={addHeroes} className={`${GHOST_BUTTON} border-accent/40 text-accent hover:border-accent hover:bg-accent/10`}>
            {t('dm.init.addParty', { n: missingHeroes.length })}
          </button>
        )}
        <span className="flex-1" />
        {fighting && (
          <button type="button" onClick={() => setInitiative(resetFight)} className={GHOST_BUTTON}>
            {t('dm.init.end')}
          </button>
        )}
        {order.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t('dm.init.clearConfirm'))) setInitiative(() => ({ combatants: [], round: 0 }))
            }}
            className={`${GHOST_BUTTON} hover:border-danger/60 hover:text-danger`}
          >
            {t('dm.init.clear')}
          </button>
        )}
      </div>

      {order.length === 0 ? (
        <p className="mb-3 rounded-lg border border-dashed border-trim/20 px-4 py-6 text-center text-sm text-fg-muted">{t('dm.init.empty')}</p>
      ) : (
        <ol className="mb-3 flex flex-col gap-1.5">
          {order.map((c) => (
            <CombatantRow
              key={c.id}
              combatant={c}
              active={c.id === state.activeId}
              onChange={update}
              onRemove={() => setInitiative((s) => removeCombatant(s, c.id))}
            />
          ))}
        </ol>
      )}

      <AddForm onAdd={(added) => setInitiative((s) => ({ ...s, combatants: [...s.combatants, ...added] }))} />
    </Card>
  )
}
