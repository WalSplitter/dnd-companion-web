import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Toggle } from '../components/Toggle'
import { useT, type TranslationKey } from '../i18n/useI18n'
import { PrintSheet } from '../features/print-sheet/PrintSheet'
import { PRINT_OPTION_KEYS, usePrintOptions, type PrintOptions } from '../features/print-sheet/printOptions'
import { useVaultStore } from '../store/vaultStore'
import { characterRoute } from './paths'

const OPTION_LABEL: Record<keyof PrintOptions, TranslationKey> = {
  prefill: 'print.option.prefill',
  portrait: 'print.option.portrait',
  features: 'print.option.features',
  spells: 'print.option.spells',
  spellText: 'print.option.spellText',
  inventory: 'print.option.inventory',
  biography: 'print.option.biography',
  notes: 'print.option.notes',
}

/** The browser names a saved PDF after the page title, so it carries the character's name while this page is open. */
function usePrintTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])
}

/**
 * The printable sheet with its options: on screen a paper preview under a toolbar, on paper (or as
 * a PDF, through the browser's print dialog) only the sheet — see `styles/print.css`.
 */
export function CharacterPrintPage() {
  const t = useT()
  const { characterName } = useParams<{ characterName: string }>()
  const character = useVaultStore((s) => s.vault.characters.find((c) => c.frontmatter.name === characterName))
  const index = useVaultStore((s) => s.index)
  const [options, setOptions] = usePrintOptions()
  usePrintTitle(character ? t('print.documentTitle', { name: character.frontmatter.name }) : undefined)

  if (!character) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-fg-muted">
        {t('characterSheet.notFound')}{' '}
        <Link to="/characters" className="text-primary hover:underline">
          {t('characterSheet.backToList')}
        </Link>
      </div>
    )
  }

  const fm = character.frontmatter
  const hasSpells = Boolean(fm.spellcasting) && (fm.spells_known?.length ?? 0) > 0
  const shown = PRINT_OPTION_KEYS.filter((key) => (key === 'spells' || key === 'spellText' ? hasSpells : true)).filter(
    (key) => key !== 'spellText' || options.spells,
  )

  return (
    <div className="space-y-5">
      <div className="rpg-panel space-y-3 p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={characterRoute(fm.name)} className="text-sm text-fg-muted hover:text-fg">
            ← {t('print.back', { name: fm.name })}
          </Link>
          <h1 className="font-display text-xl font-bold tracking-wide text-fg">{t('print.title')}</h1>
          <button type="button" onClick={() => window.print()} className="rpg-button ml-auto cursor-pointer">
            {t('print.print')}
          </button>
        </div>
        <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
          <legend className="sr-only">{t('print.options')}</legend>
          {shown.map((key) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 rounded text-sm text-fg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-trim">
              <input
                type="checkbox"
                className="sr-only"
                checked={options[key]}
                onChange={(event) => setOptions({ ...options, [key]: event.target.checked })}
              />
              <Toggle on={options[key]} />
              {t(OPTION_LABEL[key])}
            </label>
          ))}
        </fieldset>
        <p className="text-xs text-fg-muted">{t('print.hint')}</p>
      </div>

      <div className="ps-preview">
        <PrintSheet character={fm} index={index} options={options} story={fm.backstory ?? character.body} />
      </div>
    </div>
  )
}
