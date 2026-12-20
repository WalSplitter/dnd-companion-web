import { useState } from 'react'
import { Card } from '../../components/Card'
import { useI18n } from '../../i18n/useI18n'
import { consultOracle, ORACLE_KINDS, type OracleKind, type OracleResult } from './oracleTables'
import { HelpButton } from './HelpButton'

const GLYPH: Record<OracleKind, string> = {
  npc: '☺',
  tavern: '⚱',
  loot: '◆',
  weather: '☁',
  hook: '✉',
  twist: '⚡',
}

const MAX_KEPT = 4

/** Inspiration on demand: a name for the innkeeper, what's in the dead goblin's pocket, a twist. */
export function Oracle() {
  const { t, lang } = useI18n()
  const [results, setResults] = useState<(OracleResult & { id: number })[]>([])
  const [nextId, setNextId] = useState(1)

  const ask = (kind: OracleKind) => {
    setResults((r) => [{ ...consultOracle(kind, lang), id: nextId }, ...r].slice(0, MAX_KEPT + 1))
    setNextId((n) => n + 1)
  }

  const [current, ...earlier] = results

  return (
    <Card title={t('dm.oracle.title')} titleExtra={<HelpButton tool="oracle" />}>
      <div className="mb-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
        {ORACLE_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => ask(kind)}
            className="group flex flex-col items-center gap-1 rounded-lg border border-trim/25 bg-surface-2/50 px-1 py-2 text-[0.7rem] font-semibold text-fg-muted transition hover:-translate-y-0.5 hover:border-trim hover:text-fg"
          >
            <span className="text-lg leading-none text-trim transition group-hover:scale-110" aria-hidden>
              {GLYPH[kind]}
            </span>
            {t(`dm.oracle.kind.${kind}`)}
          </button>
        ))}
      </div>

      {current ? (
        <div key={current.id} className="rise-in rounded-xl border border-trim/40 bg-trim/5 p-4">
          <p className="mb-1 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-trim">{t(`dm.oracle.kind.${current.kind}`)}</p>
          <p className={`font-display font-bold text-fg ${current.title.length > 60 ? 'text-base leading-snug' : 'text-xl'}`}>{current.title}</p>
          {current.details.length > 0 && (
            <dl className="mt-2 flex flex-col gap-1 text-sm">
              {current.details.map((d) => (
                <div key={d.label} className="flex gap-2">
                  <dt className="w-24 shrink-0 text-fg-muted">{t(`dm.oracle.${d.label}`)}</dt>
                  <dd className="text-fg">{d.text}</dd>
                </div>
              ))}
            </dl>
          )}
          <button type="button" onClick={() => ask(current.kind)} className="mt-3 text-xs font-semibold text-trim transition hover:underline">
            ↻ {t('dm.oracle.again')}
          </button>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-trim/20 px-4 py-6 text-center text-sm text-fg-muted">{t('dm.oracle.empty')}</p>
      )}

      {earlier.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1">
          {earlier.map((r) => (
            <li key={r.id} className="flex gap-2 text-xs text-fg-muted">
              <span className="text-trim/70" aria-hidden>
                {GLYPH[r.kind]}
              </span>
              <span className="min-w-0 truncate">{r.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
