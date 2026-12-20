import type { TranslationKey } from '../../i18n/useI18n'
import type { AppearanceKey } from '../../vault/types'

/** The labels of the appearance fields the app knows; any other key is shown as the note wrote it. */
export const APPEARANCE_LABEL: Record<AppearanceKey, TranslationKey> = {
  gender: 'bio.appearance.gender',
  age: 'bio.appearance.age',
  size: 'bio.appearance.size',
  height: 'bio.appearance.height',
  weight: 'bio.appearance.weight',
  eyes: 'bio.appearance.eyes',
  hair: 'bio.appearance.hair',
  skin: 'bio.appearance.skin',
}

/** An appearance field's label: translated when the app knows the key, else the key itself. */
export function appearanceLabel(t: (key: TranslationKey) => string, key: string): string {
  return key in APPEARANCE_LABEL ? t(APPEARANCE_LABEL[key as AppearanceKey]) : key
}
