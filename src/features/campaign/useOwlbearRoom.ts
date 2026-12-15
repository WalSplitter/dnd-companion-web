import { useCanEdit } from '../../store/canEdit'
import { useVaultStore } from '../../store/vaultStore'

/** The party's Owlbear Rodeo room link (`owlbear:` on the campaign note), and whether the player may
 * set, change or clear it: anyone who may write the vault, once it has a campaign note. */
export function useOwlbearRoom(): { url: string | undefined; canEdit: boolean } {
  const url = useVaultStore((s) => s.vault.campaign?.owlbear)
  const hasCampaign = useVaultStore((s) => s.vault.campaign !== undefined)
  const canEdit = useCanEdit() && hasCampaign
  return { url, canEdit }
}

/** Whether the party page shows the Owlbear room pill at all: a link to open, or the means to add one. */
export function useHasOwlbearRoomLink(): boolean {
  const { url, canEdit } = useOwlbearRoom()
  return Boolean(url) || canEdit
}
