import { useEffect, useRef } from 'react'
import { Card } from '../../components/Card'
import { useI18n } from '../../i18n/useI18n'
import { DM_TOOLS, guideAnchor, guideEntry, toolTitleKey, type DmTool } from './guideContent'
import { ICON_BUTTON } from './ui'

/**
 * The DM screen's manual: what each tool is for and how to use it. `focus` is the entry a "?" button
 * asked for — scrolled to and highlighted; `nonce` changes with every ask, so asking twice scrolls twice.
 */
export function DmGuide({ focus, nonce, onClose }: { focus?: DmTool; nonce: number; onClose: () => void }) {
  const { t, lang } = useI18n()
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const target = focus ? document.getElementById(guideAnchor(focus)) : top.current
    target?.scrollIntoView({ behavior: 'smooth', block: focus ? 'center' : 'start' })
  }, [focus, nonce])

  const jump = (tool: DmTool) => document.getElementById(guideAnchor(tool))?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  return (
    <div ref={top} className="scroll-mt-4">
      <Card
        title={t('dm.help.title')}
        aside={
          <button type="button" onClick={onClose} className={ICON_BUTTON} aria-label={t('dm.help.close')} title={t('dm.help.close')}>
            ✕
          </button>
        }
      >
        <p className="mb-2 max-w-3xl text-sm text-fg-muted">{t('dm.help.intro')}</p>
        <ul className="mb-4 flex max-w-3xl list-disc flex-col gap-0.5 pl-5 text-sm text-fg-muted marker:text-trim/60">
          <li>{t('dm.help.general.device')}</li>
          <li>{t('dm.help.general.vault')}</li>
          <li>{t('dm.help.general.help')}</li>
        </ul>

        <nav aria-label={t('dm.help.nav')} className="mb-4 flex flex-wrap gap-1.5">
          {DM_TOOLS.map((tool) => (
            <button
              key={tool}
              type="button"
              onClick={() => jump(tool)}
              className="rounded-full border border-trim/30 bg-surface-2/50 px-2.5 py-0.5 text-xs text-fg-muted transition hover:border-trim hover:text-fg"
            >
              {t(toolTitleKey(tool))}
            </button>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DM_TOOLS.map((tool) => {
            const entry = guideEntry(tool, lang)
            const focused = tool === focus
            return (
              <article
                key={tool}
                id={guideAnchor(tool)}
                className={`scroll-mt-4 rounded-xl border p-4 transition ${focused ? 'border-trim/80 bg-trim/10 shadow-[0_0_18px_color-mix(in_srgb,var(--color-trim)_22%,transparent)]' : 'border-trim/20 bg-surface-2/30'}`}
              >
                <h3 className="mb-1 font-display text-lg font-bold text-fg">{t(toolTitleKey(tool))}</h3>
                <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-trim">{t('dm.help.what')}</p>
                <p className="mb-3 text-sm text-fg">{entry.what}</p>
                <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-trim">{t('dm.help.how')}</p>
                <ol className="mb-3 flex list-decimal flex-col gap-1 pl-5 text-sm text-fg-muted marker:font-bold marker:text-trim/80">
                  {entry.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <p className="rounded-md border-l-2 border-accent/60 bg-accent/5 px-3 py-1.5 text-xs text-fg-muted">
                  <span className="font-bold text-accent">{t('dm.help.tip')}</span> {entry.tip}
                </p>
              </article>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
