import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { DM_TOOLS, toolTitleKey } from '../../features/dm-tools/guideContent'
import { useT } from '../../i18n/useI18n'
import { loadDmTools } from '../lazyPages'
import { DM_ROUTE } from '../paths'
import { ScreenIcon } from './portalIcons'
import { CardHead, Emblem, PortalCard } from './PortalCard'

const prefetchDmTools = () => void loadDmTools().catch(() => {})

/** The way behind the DM's screen — open with or without a vault. */
export function DmPortal() {
  const t = useT()
  const navigate = useNavigate()
  const tools = DM_TOOLS.map((tool) => t(toolTitleKey(tool)))

  return (
    <div className="rise-in" style={{ '--i': 8 } as CSSProperties}>
      <PortalCard accent="var(--color-danger)" onActivate={() => navigate(DM_ROUTE)} onIntent={prefetchDmTools} className="w-full text-left">
        <CardHead
          emblem={
            <Emblem>
              <ScreenIcon />
            </Emblem>
          }
          eyebrow={t('dm.portalEyebrow')}
          eyebrowClass="text-danger"
          title={<h2 className="font-display text-xl font-bold tracking-wide text-fg">{t('dm.portalTitle')}</h2>}
        />
        <ul className="mt-3 flex flex-wrap gap-1.5 short:hidden" aria-label={t('dm.portalTools')}>
          {tools.map((tool) => (
            <li key={tool} className="rounded-full border border-danger/30 bg-danger/5 px-2.5 py-0.5 text-[0.7rem] text-fg-muted">
              {tool}
            </li>
          ))}
        </ul>
        <span className="mt-3 inline-flex items-center gap-2 self-start rounded-md border border-danger/50 bg-danger/10 px-3.5 py-1.5 font-display text-[0.72rem] font-bold uppercase tracking-[0.1em] text-danger transition group-hover:bg-danger/20">
          {t('dm.portalAction')}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      </PortalCard>
    </div>
  )
}
