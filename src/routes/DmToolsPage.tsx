import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { EncounterScale } from '../features/dm-tools/EncounterScale'
import { InitiativeTracker } from '../features/dm-tools/InitiativeTracker'
import { Oracle } from '../features/dm-tools/Oracle'
import { SecretRolls } from '../features/dm-tools/SecretRolls'
import { useT } from '../i18n/useI18n'
import { useShellWidth } from '../layout/shell'
import { useVaultStore } from '../store/vaultStore'

/** The DM's screen: tools for running a session, usable with or without a vault. With one open,
 * they know the party (initiative, levels, secret checks). */
export function DmToolsPage() {
  const t = useT()
  const vaultOpen = useVaultStore((s) => s.source !== 'none')
  const heroes = useVaultStore((s) => s.vault.characters.length)
  useShellWidth('party')

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-trim">{t('dm.eyebrow')}</p>
          <h1 className="font-display text-3xl font-bold tracking-wide text-fg">{t('dm.title')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-fg-muted">{vaultOpen && heroes > 0 ? t('dm.introParty', { n: heroes }) : t('dm.intro')}</p>
        </div>
        <Link to="/" className="rounded-md px-3 py-1.5 text-sm text-fg-muted transition hover:bg-surface-2 hover:text-fg">
          ← {t('dm.back')}
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="rise-in" style={{ '--i': 1 } as CSSProperties}>
            <InitiativeTracker />
          </div>
          <div className="rise-in" style={{ '--i': 3 } as CSSProperties}>
            <EncounterScale />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="rise-in" style={{ '--i': 2 } as CSSProperties}>
            <SecretRolls />
          </div>
          <div className="rise-in" style={{ '--i': 4 } as CSSProperties}>
            <Oracle />
          </div>
        </div>
      </div>
    </div>
  )
}
