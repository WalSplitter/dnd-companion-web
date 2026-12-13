import { useId, useState, type FormEvent } from 'react'
import { useT } from '../../i18n/useI18n'
import { useCanEdit } from '../../store/canEdit'
import { useVaultStore } from '../../store/vaultStore'
import { Icon, type IconProps } from '../../theme/topicIcons'
import { parseRoomLink } from '../../vault/adapters/campaignJournal'
import { CheckIcon, PencilIcon } from '../journal/journalKinds'

/** A box with an arrow leaving it: opens in a new tab. */
function ExternalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13.5 4.5h6v6M19.5 4.5 11 13" />
      <path d="M17.5 14v5.5h-13v-13H10" />
    </Icon>
  )
}

/** A folded map: the table's battle map. */
function MapIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </Icon>
  )
}

/** The pill the link sits in — the same chrome as the view switch on the other side of the header. */
const PILL = 'flex h-9 items-center gap-0.5 rounded-full border border-trim/25 bg-surface p-1'
/** One round segment inside the pill. */
const SEGMENT = 'flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition'
const ICON_SEGMENT = `${SEGMENT} w-7 !px-0 text-fg-muted hover:bg-surface-2 hover:text-fg`

/**
 * The party's Owlbear Rodeo room (`owlbear:` on the campaign note): a button that opens it in a new
 * tab, and — for anyone who may write the vault, player or DM — a pencil to set, change or clear it.
 */
export function OwlbearRoomLink() {
  const t = useT()
  const url = useVaultStore((s) => s.vault.campaign?.owlbear)
  const hasCampaign = useVaultStore((s) => s.vault.campaign !== undefined)
  const setOwlbear = useVaultStore((s) => s.setCampaignOwlbear)
  const canEdit = useCanEdit() && hasCampaign
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const inputId = useId()

  const startEditing = () => {
    setDraft(url ?? '')
    setInvalid(false)
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    // A link pasted without its scheme (`www.owlbear.rodeo/room/…`) gets `https://`.
    const typed = (draft ?? '').trim()
    const text = typed && !/^[a-z][a-z\d+.-]*:/i.test(typed) ? `https://${typed}` : typed
    const next = text ? parseRoomLink(text) : undefined
    if (text && !next) {
      setInvalid(true)
      return
    }
    void setOwlbear(next)
    setDraft(null)
  }

  if (draft !== null) {
    return (
      <div className="flex flex-col gap-1 max-sm:w-full">
        <form onSubmit={save} noValidate className={`${PILL} focus-within:border-trim/60 ${invalid ? '!border-danger/60' : ''}`}>
          <MapIcon className="ml-2 size-4 shrink-0 text-trim" />
          <label htmlFor={inputId} className="sr-only">
            {t('owlbear.roomLabel')}
          </label>
          {/* 16px on phones: iOS Safari zooms into any smaller input when it is focused. */}
          <input
            id={inputId}
            type="url"
            inputMode="url"
            autoFocus
            value={draft}
            placeholder="https://www.owlbear.rodeo/room/…"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${inputId}-error` : undefined}
            onChange={(e) => {
              setDraft(e.target.value)
              setInvalid(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setDraft(null)
            }}
            className="h-7 w-56 min-w-0 bg-transparent px-1.5 text-base text-fg max-sm:flex-1 sm:w-72 sm:text-sm outline-none placeholder:text-fg-muted/60"
          />
          <button type="submit" className={`${ICON_SEGMENT} !text-trim hover:!bg-trim/15`} title={t('owlbear.roomSave')} aria-label={t('owlbear.roomSave')}>
            <CheckIcon className="size-4" />
          </button>
          <button type="button" onClick={() => setDraft(null)} className={ICON_SEGMENT} title={t('owlbear.roomCancel')} aria-label={t('owlbear.roomCancel')}>
            <span aria-hidden className="text-base leading-none">×</span>
          </button>
        </form>
        {invalid && (
          <span id={`${inputId}-error`} role="alert" className="max-w-sm px-3 text-xs text-danger">
            {t('owlbear.roomInvalid')}
          </span>
        )}
      </div>
    )
  }

  if (!url) {
    if (!canEdit) return null
    return (
      <button
        type="button"
        onClick={startEditing}
        title={t('owlbear.roomAddHint')}
        className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-trim/30 px-3 text-xs font-semibold text-fg-muted transition hover:border-trim/60 hover:text-trim"
      >
        <MapIcon className="size-4" />
        {t('owlbear.roomAdd')}
      </button>
    )
  }

  return (
    <div className={PILL}>
      <a href={url} target="_blank" rel="noopener noreferrer" title={url} className={`${SEGMENT} text-trim hover:bg-trim/15`}>
        <MapIcon className="size-4" />
        {t('owlbear.roomOpen')}
        <ExternalIcon className="size-3 opacity-60" />
      </a>
      {canEdit && (
        <>
          <span aria-hidden className="h-4 w-px bg-trim/20" />
          <button type="button" onClick={startEditing} className={ICON_SEGMENT} title={t('owlbear.roomEdit')} aria-label={t('owlbear.roomEdit')}>
            <PencilIcon className="size-3.5" />
          </button>
        </>
      )}
    </div>
  )
}
