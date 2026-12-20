import { useContext } from 'react'
import { useT } from '../../i18n/useI18n'
import { DmGuideContext, toolTitleKey, type DmTool } from './guideContent'

/** The little "?" beside a tool's title that opens its entry in the manual. */
export function HelpButton({ tool }: { tool: DmTool }) {
  const t = useT()
  const show = useContext(DmGuideContext)
  const label = t('dm.help.about', { tool: t(toolTitleKey(tool)) })
  return (
    <button
      type="button"
      onClick={() => show(tool)}
      title={label}
      aria-label={label}
      className="ml-1 inline-flex size-4.5 items-center justify-center rounded-full border border-trim/40 font-sans text-[0.62rem] font-bold normal-case tracking-normal text-trim/80 transition hover:border-trim hover:bg-trim/15 hover:text-trim"
    >
      ?
    </button>
  )
}
