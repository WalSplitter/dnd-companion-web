import { useState } from 'react'
import { Card } from '../../components/Card'
import { useI18n } from '../../i18n/useI18n'
import { HelpButton } from './HelpButton'
import { CONDITIONS, COVER, DAMAGE_EXAMPLES, DIFFICULTY_CLASSES, FALLING, IMPROVISED_DAMAGE, pick, REFERENCE_TOPICS, type ReferenceTopic } from './referenceTables'

const TH = 'pb-1.5 text-left text-[0.62rem] font-bold uppercase tracking-[0.14em] text-fg-muted'
const ROW = 'border-t border-trim/10'

/** The rules looked up most at the table: DCs, conditions, cover, improvised damage. */
export function QuickReference() {
  const { t, lang } = useI18n()
  const [topic, setTopic] = useState<ReferenceTopic>('dc')
  const [open, setOpen] = useState<number | null>(null)
  // German D&D writes dice as W, not d.
  const dice = (d: string) => (lang === 'de' ? d.replace('d', 'W') : d)

  return (
    <Card title={t('dm.tool.reference')} titleExtra={<HelpButton tool="reference" />}>
      <div role="tablist" className="mb-3 flex flex-wrap gap-1">
        {REFERENCE_TOPICS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={topic === k}
            onClick={() => setTopic(k)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${topic === k ? 'bg-trim/15 text-trim' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'}`}
          >
            {t(`dm.ref.topic.${k}`)}
          </button>
        ))}
      </div>

      {topic === 'dc' && (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={`${TH} w-12`}>{t('dm.ref.dc')}</th>
              <th className={TH}>{t('dm.ref.difficulty')}</th>
              <th className={TH}>{t('dm.ref.example')}</th>
            </tr>
          </thead>
          <tbody>
            {DIFFICULTY_CLASSES.map((d) => (
              <tr key={d.dc} className={ROW}>
                <td className="py-1.5 font-display font-bold tabular-nums text-trim">{d.dc}</td>
                <td className="py-1.5 pr-2 text-fg">{pick(d.label, lang)}</td>
                <td className="py-1.5 text-xs text-fg-muted">{pick(d.example, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {topic === 'conditions' && (
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {CONDITIONS.map((c, i) => {
            const expanded = open === i
            return (
              <li key={c.name[0]} className={expanded ? 'sm:col-span-2' : ''}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : i)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition ${expanded ? 'bg-trim/10 text-trim' : 'text-fg hover:bg-surface-2'}`}
                >
                  <span className={`text-[0.6rem] text-trim/70 transition ${expanded ? 'rotate-90' : ''}`} aria-hidden>
                    ▶
                  </span>
                  {pick(c.name, lang)}
                </button>
                {expanded && (
                  <ul className="mb-1 ml-6 mt-1 flex list-disc flex-col gap-0.5 pl-3 text-xs text-fg-muted marker:text-trim/60">
                    {c.effects.map((e) => (
                      <li key={e[0]}>{pick(e, lang)}</li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {topic === 'cover' && (
        <ul className="flex flex-col gap-1.5">
          {COVER.map((c) => (
            <li key={c.name[0]} className="rounded-md bg-surface-2/40 px-3 py-2">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-semibold text-fg">{pick(c.name, lang)}</span>
                <span className="font-semibold text-trim">{pick(c.bonus, lang)}</span>
              </p>
              <p className="text-xs text-fg-muted">{pick(c.example, lang)}</p>
            </li>
          ))}
        </ul>
      )}

      {topic === 'damage' && (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className={TH}>{t('dm.ref.levels')}</th>
                <th className={TH}>{t('dm.ref.setback')}</th>
                <th className={TH}>{t('dm.ref.dangerous')}</th>
                <th className={TH}>{t('dm.ref.deadly')}</th>
              </tr>
            </thead>
            <tbody>
              {IMPROVISED_DAMAGE.map((r) => (
                <tr key={r.levels} className={`${ROW} tabular-nums`}>
                  <td className="py-1.5 text-fg-muted">{r.levels}</td>
                  <td className="py-1.5 text-fg">{dice(r.setback)}</td>
                  <td className="py-1.5 text-warning">{dice(r.dangerous)}</td>
                  <td className="py-1.5 text-danger">{dice(r.deadly)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 flex flex-col gap-0.5 border-t border-trim/15 pt-2 text-xs text-fg-muted">
            {DAMAGE_EXAMPLES.map((d) => (
              <li key={d.dice} className="flex gap-2">
                <span className="w-12 shrink-0 font-semibold tabular-nums text-fg">{dice(d.dice)}</span>
                {pick(d.text, lang)}
              </li>
            ))}
            <li className="mt-1 text-fg">{pick(FALLING, lang)}</li>
          </ul>
        </>
      )}
    </Card>
  )
}
