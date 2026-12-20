import { useCallback, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DmGuide } from '../features/dm-tools/DmGuide'
import { EncounterScale } from '../features/dm-tools/EncounterScale'
import { DmGuideContext, type DmTool } from '../features/dm-tools/guideContent'
import { InitiativeTracker } from '../features/dm-tools/InitiativeTracker'
import { LootSplitter } from '../features/dm-tools/LootSplitter'
import { Oracle } from '../features/dm-tools/Oracle'
import { ProgressClocks } from '../features/dm-tools/ProgressClocks'
import { QuickReference } from '../features/dm-tools/QuickReference'
import { SecretRolls } from '../features/dm-tools/SecretRolls'
import { Timekeeper } from '../features/dm-tools/Timekeeper'
import { useT } from '../i18n/useI18n'
import { useShellWidth } from '../layout/shell'
import { useVaultStore } from '../store/vaultStore'

function Rise({ i, children }: { i: number; children: ReactNode }) {
  return (
    <div className="rise-in" style={{ '--i': i } as CSSProperties}>
      {children}
    </div>
  )
}

/** The DM's screen: tools for running a session, usable with or without a vault. With one open,
 * they know the party (initiative, levels, secret checks). A manual explains every tool. */
export function DmToolsPage() {
  const t = useT()
  const vaultOpen = useVaultStore((s) => s.source !== 'none')
  const heroes = useVaultStore((s) => s.vault.characters.length)
  const [guide, setGuide] = useState<{ focus?: DmTool; nonce: number } | null>(null)
  useShellWidth('party')

  const showGuide = useCallback((focus?: DmTool) => setGuide((g) => ({ focus, nonce: (g?.nonce ?? 0) + 1 })), [])

  return (
    <DmGuideContext.Provider value={showGuide}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-trim">{t('dm.eyebrow')}</p>
          <h1 className="font-display text-3xl font-bold tracking-wide text-fg">{t('dm.title')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-fg-muted">{vaultOpen && heroes > 0 ? t('dm.introParty', { n: heroes }) : t('dm.intro')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (guide ? setGuide(null) : showGuide())}
            aria-expanded={!!guide}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition ${
              guide ? 'border-trim/70 bg-trim/10 text-trim' : 'border-trim/30 text-fg-muted hover:border-trim/70 hover:text-fg'
            }`}
          >
            <span className="inline-flex size-4.5 items-center justify-center rounded-full border border-current text-[0.65rem] font-bold" aria-hidden>
              ?
            </span>
            {t('dm.help.button')}
          </button>
          <Link to="/" className="rounded-md px-3 py-1.5 text-sm text-fg-muted transition hover:bg-surface-2 hover:text-fg">
            ← {t('dm.back')}
          </Link>
        </div>
      </div>

      {guide && (
        <div className="rise-in mb-4">
          <DmGuide focus={guide.focus} nonce={guide.nonce} onClose={() => setGuide(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Rise i={1}>
            <InitiativeTracker />
          </Rise>
          <Rise i={3}>
            <EncounterScale />
          </Rise>
          <Rise i={5}>
            <QuickReference />
          </Rise>
          <Rise i={8}>
            <LootSplitter />
          </Rise>
        </div>
        <div className="flex flex-col gap-4">
          <Rise i={2}>
            <SecretRolls />
          </Rise>
          <Rise i={4}>
            <Oracle />
          </Rise>
          <Rise i={6}>
            <Timekeeper />
          </Rise>
          <Rise i={7}>
            <ProgressClocks />
          </Rise>
        </div>
      </div>
    </DmGuideContext.Provider>
  )
}
