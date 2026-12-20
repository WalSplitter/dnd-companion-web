import { useState } from 'react'
import { Card } from '../../components/Card'
import { useT } from '../../i18n/useI18n'
import { useVaultStore } from '../../store/vaultStore'
import { HelpButton } from './HelpButton'
import { COINS, EMPTY_PURSE, inCoins, splitLoot, type Coin, type Purse } from './loot'
import { GHOST_BUTTON, ICON_BUTTON, NUMBER_INPUT, toNumber } from './ui'

const COIN_TONE: Record<Coin, string> = {
  pp: 'text-fg',
  gp: 'text-trim',
  ep: 'text-accent',
  sp: 'text-fg-muted',
  cp: 'text-warning',
}

/** Copper written out as coins, leaving out the empty ones: "5 gp 3 sp 8 cp". */
function CoinText({ copper }: { copper: number }) {
  const t = useT()
  const coins = inCoins(copper)
  const parts = (['gp', 'sp', 'cp'] as const).filter((c) => coins[c] > 0)
  if (parts.length === 0) return <span className="text-fg-muted">–</span>
  return (
    <span className="tabular-nums">
      {parts.map((c) => (
        <span key={c} className="mr-2 whitespace-nowrap">
          <span className="font-bold text-fg">{coins[c].toLocaleString()}</span> <span className={COIN_TONE[c]}>{t(`dm.loot.coin.${c}`)}</span>
        </span>
      ))}
    </span>
  )
}

/** Splits a hoard of coins fairly between the heroes. */
export function LootSplitter() {
  const t = useT()
  const party = useVaultStore((s) => s.vault.characters.length)
  const [purse, setPurse] = useState<Purse>(EMPTY_PURSE)
  const [heroes, setHeroes] = useState<number | null>(null)
  const n = heroes ?? (party || 4)
  const split = splitLoot(purse, n)

  return (
    <Card title={t('dm.tool.loot')} titleExtra={<HelpButton tool="loot" />}>
      <div className="mb-3 grid grid-cols-5 gap-1.5">
        {COINS.map((c) => (
          <label key={c} className="flex flex-col items-center gap-1">
            <span className={`text-[0.65rem] font-bold uppercase tracking-[0.12em] ${COIN_TONE[c]}`}>{t(`dm.loot.coin.${c}`)}</span>
            <input
              value={purse[c] ? String(purse[c]) : ''}
              onChange={(e) => setPurse((p) => ({ ...p, [c]: Math.max(0, toNumber(e.target.value)) }))}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              placeholder="0"
              aria-label={t(`dm.loot.coinName.${c}`)}
              className={`${NUMBER_INPUT} w-full`}
            />
          </label>
        ))}
      </div>

      <div className="mb-3 flex items-center gap-2">
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-fg-muted">{t('dm.loot.heroes')}</span>
        <button type="button" onClick={() => setHeroes(Math.max(1, n - 1))} className={ICON_BUTTON} aria-label={t('dm.loot.fewer')}>
          −
        </button>
        <span className="w-6 text-center font-display font-bold tabular-nums text-fg">{n}</span>
        <button type="button" onClick={() => setHeroes(Math.min(12, n + 1))} className={ICON_BUTTON} aria-label={t('dm.loot.more')}>
          +
        </button>
        <span className="flex-1" />
        <button type="button" onClick={() => setPurse(EMPTY_PURSE)} disabled={split.total === 0} className={GHOST_BUTTON}>
          {t('dm.loot.clear')}
        </button>
      </div>

      {split.total === 0 ? (
        <p className="rounded-lg border border-dashed border-trim/20 px-4 py-3 text-center text-sm text-fg-muted">{t('dm.loot.empty')}</p>
      ) : (
        <dl className="flex flex-col gap-1.5 rounded-xl border border-trim/40 bg-trim/5 p-3 text-sm">
          <div className="flex gap-3">
            <dt className="w-32 shrink-0 text-fg-muted">{t('dm.loot.total')}</dt>
            <dd>
              <CoinText copper={split.total} />
            </dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-32 shrink-0 font-semibold text-trim">{t('dm.loot.share')}</dt>
            <dd className="text-base">
              <CoinText copper={split.share} />
            </dd>
          </div>
          {split.remainder > 0 && (
            <div className="flex gap-3">
              <dt className="w-32 shrink-0 text-fg-muted">{t('dm.loot.remainder')}</dt>
              <dd>
                <CoinText copper={split.remainder} />
              </dd>
            </div>
          )}
        </dl>
      )}
    </Card>
  )
}
