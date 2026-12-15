import { useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { characterNameFromPath, characterRoute, PARTY_ROUTE } from '../routes/paths'
import { useVaultStore } from '../store/vaultStore'
import { hasBiography } from '../vault/adapters/biography'
import type { CharacterFrontmatter, VaultFile } from '../vault/types'
import { questById, type Quest } from './questCatalog'
import { nextQuest } from './questProgress'
import { useQuestStore, type QuestPageKey } from './questStore'

/** Which quest page a route is, if any. */
export function questPageOf(pathname: string): QuestPageKey | null {
  if (pathname === '/') return 'start'
  if (pathname === PARTY_ROUTE) return 'party'
  if (characterNameFromPath(pathname) !== undefined) return 'sheet'
  return null
}

/** What a sheet quest may ask of the character whose sheet it runs on. */
const CHARACTER_NEEDS = ['spells', 'biography', 'knives'] as const
type CharacterNeed = (typeof CHARACTER_NEEDS)[number]

function isCharacterNeed(need: Quest['needs']): need is CharacterNeed {
  return (CHARACTER_NEEDS as readonly string[]).includes(need ?? '')
}

/** Whether a character casts spells, has a Biography tab, or has knives on it. */
function characterMeets(need: CharacterNeed, character: VaultFile<CharacterFrontmatter>): boolean {
  const c = character.frontmatter
  if (need === 'spells') return Boolean(c.spellcasting)
  // The same story the sheet gives its Biography tab (`CharacterSheetPage`).
  if (need === 'biography') return hasBiography(c, c.backstory ?? character.body)
  return (c.biography?.knives?.length ?? 0) > 0
}

/** Which of the character needs a character meets, as one string (`'spells knives'`): a primitive, so a store
 * selector that returns it doesn't re-render its caller on every vault edit. */
export function metNeeds(character: VaultFile<CharacterFrontmatter> | undefined): string {
  return character ? CHARACTER_NEEDS.filter((need) => characterMeets(need, character)).join(' ') : ''
}

/** The `metNeeds` of the character a sheet shows, by name. */
export function useMetNeeds(name: string | undefined): string {
  return useVaultStore((s) => metNeeds(s.vault.characters.find((c) => c.frontmatter.name === name)))
}

/** Whether a sheet quest can run on the sheet of a character who meets `met` (see `metNeeds`). */
export function fitsQuest(quest: Quest, met: string): boolean {
  return !isCharacterNeed(quest.needs) || met.split(' ').includes(quest.needs)
}

/** The quest page the player is on, and its next open quest — on a sheet, one that suits the character. */
export function usePageQuest(): { page: QuestPageKey | null; quest: Quest | undefined } {
  const { pathname } = useLocation()
  const page = questPageOf(pathname)
  // Only what `fitsQuest` asks of the character, so edits to the vault don't re-render the caller.
  const met = useMetNeeds(characterNameFromPath(pathname))
  const completed = useQuestStore((s) => s.completed)
  const quest = useMemo(
    () => (page ? nextQuest(completed, page, (q) => page !== 'sheet' || fitsQuest(q, met)) : undefined),
    [page, completed, met],
  )
  return { page, quest }
}

/**
 * Starts a quest wherever the player is: goes to its page first — the party page fresh on its first
 * tab, or the sheet of a character it suits (the one open, else the one last visited, else the first
 * that fits). A quest beyond the start page with no vault open opens the sample vault, the arena.
 */
export function useStartQuest() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  return useCallback(
    async (questId: string) => {
      const quest = questById(questId)
      if (!quest) return
      const vault = useVaultStore.getState()
      if ((quest.page === 'party' || quest.page === 'sheet') && vault.source === 'none') {
        if (!(await vault.loadSampleVault())) return
      }

      if (quest.page === 'start' && pathname !== '/') navigate('/')
      if (quest.page === 'party' && (pathname !== PARTY_ROUTE || search)) navigate(PARTY_ROUTE)
      if (quest.page === 'sheet') {
        const characters = useVaultStore.getState().vault.characters
        const byName = (name: string | undefined) => characters.find((c) => c.frontmatter.name === name)
        const current = byName(characterNameFromPath(pathname))
        const pick = [current, byName(useQuestStore.getState().lastCharacter), ...characters].find((c) => c && fitsQuest(quest, metNeeds(c)))
        if (pick && pick !== current) navigate(characterRoute(pick.frontmatter.name))
      }
      const store = useQuestStore.getState()
      // Its page has had its tour now: closing it shouldn't make Splitter offer the next one right away.
      if (quest.page !== 'any') store.markPrompted(quest.page)
      store.start(questId)
    },
    [navigate, pathname, search],
  )
}
