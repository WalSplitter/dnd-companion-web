/** Shared classes of the DM tools' small controls. */

export const INPUT =
  'min-w-0 rounded-md border border-trim/25 bg-surface-2 px-2.5 py-1.5 text-sm normal-case tracking-normal text-fg placeholder:text-fg-muted/60 focus:border-trim/70 focus:outline-none'

export const NUMBER_INPUT = `${INPUT} w-16 text-center tabular-nums`

export const GHOST_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-trim/30 px-2.5 py-1.5 text-xs font-semibold text-fg-muted transition hover:border-trim/70 hover:bg-trim/10 hover:text-fg disabled:pointer-events-none disabled:opacity-40'

export const ICON_BUTTON =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-fg-muted transition hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-40'

export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20)
}

/** Parses a number typed into a field; `fallback` for anything that isn't one. */
export function toNumber(raw: string, fallback = 0): number {
  const n = Number(raw.replace(',', '.').replace('−', '-'))
  return Number.isFinite(n) ? Math.round(n) : fallback
}
