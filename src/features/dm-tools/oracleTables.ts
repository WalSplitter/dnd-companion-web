import type { Lang } from '../../i18n/useI18n'

/**
 * The oracle's tables: quick inspiration for a DM caught off guard ("what's the innkeeper's name?").
 * Every entry is written in both languages side by side — `[English, German]` — so the two stay in
 * step. Written for this app; no published table is copied.
 */
type Entry = readonly [en: string, de: string]

/** Names work in either language. */
export const NPC_NAMES: readonly string[] = [
  'Aldric', 'Brenna', 'Corvin', 'Dagny', 'Elowen', 'Fenwick', 'Grisela', 'Hadrik', 'Isolde', 'Jorund',
  'Kestrel', 'Liesl', 'Marwen', 'Nettle', 'Osric', 'Pell', 'Quilla', 'Rurik', 'Sabine', 'Tamsin',
  'Ulfric', 'Vesna', 'Wendel', 'Yara', 'Zoltan', 'Agna', 'Bartholomew', 'Cressida', 'Dorn', 'Ebba',
  'Fennick', 'Gundra', 'Hobb', 'Ilka', 'Jasper', 'Krummbart', 'Mirella', 'Oswin', 'Rosalind', 'Thaddeus',
]

export const NPC_SURNAMES: readonly string[] = [
  'Ashdown', 'Bramblewick', 'Copperkettle', 'Dunmere', 'Eisenfaust', 'Fairweather', 'Grauwald', 'Hollowell',
  'Ironwood', 'Kesselflick', 'Lindqvist', 'Mossbrook', 'Nachtigall', 'Oakhart', 'Quillfeather', 'Rabenstein',
  'Silberling', 'Thornbury', 'Underhill', 'Weidenbach',
]

export const NPC_LOOKS: readonly Entry[] = [
  ['a nose broken more than once', 'eine mehr als einmal gebrochene Nase'],
  ['ink-stained fingers', 'tintenfleckige Finger'],
  ['one eye milky white', 'ein milchig-weißes Auge'],
  ['a coat two sizes too large', 'einen Mantel, zwei Nummern zu groß'],
  ['braids threaded with copper rings', 'Zöpfe voller Kupferringe'],
  ['a burn scar across one cheek', 'eine Brandnarbe quer über die Wange'],
  ['spotless, expensive boots', 'makellose, teure Stiefel'],
  ['a tame rat on the shoulder', 'eine zahme Ratte auf der Schulter'],
  ['smells faintly of cinnamon', 'einen leichten Zimtduft'],
  ['a laugh far too loud for the room', 'ein viel zu lautes Lachen'],
  ['tattoos of birds on both forearms', 'Vogeltätowierungen auf beiden Unterarmen'],
  ['a constant, nervous cough', 'einen ständigen, nervösen Husten'],
  ['gold teeth, and shows them often', 'Goldzähne – und zeigt sie gern'],
  ['a wooden leg, carved with runes', 'ein Holzbein mit eingeschnitzten Runen'],
  ['hands that never stop fidgeting', 'Hände, die nie stillhalten'],
]

export const NPC_MANNERS: readonly Entry[] = [
  ['speaks only in questions', 'spricht nur in Fragen'],
  ['overly polite, almost sinister', 'übertrieben höflich, fast unheimlich'],
  ['haggles over everything, even favours', 'feilscht um alles, sogar um Gefallen'],
  ['tells the same story again and again', 'erzählt immer wieder dieselbe Geschichte'],
  ['distrusts anyone carrying a weapon', 'misstraut jedem, der eine Waffe trägt'],
  ['hums old soldiers’ songs', 'summt alte Soldatenlieder'],
  ['quotes a holy book, often wrongly', 'zitiert ein heiliges Buch – oft falsch'],
  ['bored and visibly underpaid', 'gelangweilt und sichtbar unterbezahlt'],
  ['flirts with everyone, shamelessly', 'flirtet schamlos mit allen'],
  ['whispers, as if the walls had ears', 'flüstert, als hätten die Wände Ohren'],
  ['eager to please, apologises constantly', 'übereifrig, entschuldigt sich ständig'],
  ['gruff, but has a soft spot for children', 'ruppig, aber hat ein Herz für Kinder'],
]

export const NPC_SECRETS: readonly Entry[] = [
  ['owes a dangerous gang a lot of money', 'schuldet einer gefährlichen Bande viel Geld'],
  ['is secretly of noble blood', 'ist heimlich von adligem Blut'],
  ['works as an informant for the city watch', 'ist Spitzel der Stadtwache'],
  ['has a dead relative’s ghost following them', 'wird vom Geist eines toten Verwandten begleitet'],
  ['stole the very thing the party is looking for', 'hat genau das gestohlen, was die Gruppe sucht'],
  ['is not who they claim — the real one is dead', 'ist nicht, wer er vorgibt – das Original ist tot'],
  ['is a member of a forbidden cult', 'gehört einem verbotenen Kult an'],
  ['knows a hidden way into the old keep', 'kennt einen geheimen Weg in die alte Burg'],
  ['dreams of the same stranger every night', 'träumt jede Nacht vom selben Fremden'],
  ['wants desperately to leave town, but cannot', 'will dringend die Stadt verlassen, kann aber nicht'],
  ['is a shapechanger, and tired of hiding', 'ist ein Gestaltwandler und das Verstecken leid'],
  ['saw the murder last week and told no one', 'hat letzte Woche den Mord gesehen und schweigt'],
]

export const TAVERNS: readonly Entry[] = [
  ['The Drowsy Wyvern', 'Zum Schläfrigen Lindwurm'],
  ['The Gilded Turnip', 'Zur Goldenen Rübe'],
  ['The Last Lantern', 'Die Letzte Laterne'],
  ['The Three-Legged Goat', 'Zur Dreibeinigen Ziege'],
  ['The Rusty Gauntlet', 'Zum Rostigen Panzerhandschuh'],
  ['The Weeping Barrel', 'Zum Weinenden Fass'],
  ['The Crooked Crown', 'Zur Schiefen Krone'],
  ['The Hungry Owlbear', 'Zum Hungrigen Eulenbären'],
  ['The Salt & Sorrow', 'Salz & Kummer'],
  ['The Dancing Gnome', 'Zum Tanzenden Gnom'],
  ['The Silver Herring', 'Zum Silbernen Hering'],
  ['The Sleeping Giant', 'Zum Schlafenden Riesen'],
  ['The Broken Wand', 'Zum Zerbrochenen Zauberstab'],
  ['The Lucky Copper', 'Zum Glückskupfer'],
  ['The Thirsty Troll', 'Zum Durstigen Troll'],
]

export const TAVERN_SPECIALS: readonly Entry[] = [
  ['mushroom stew that makes you see colours', 'Pilzeintopf, nach dem man Farben sieht'],
  ['honey mead brewed by a retired adventurer', 'Honigmet, gebraut von einem Abenteurer im Ruhestand'],
  ['an arm-wrestling champion nobody has beaten', 'einen Armdrück-Champion, den noch keiner besiegt hat'],
  ['a bard who only knows sad songs', 'einen Barden, der nur traurige Lieder kennt'],
  ['rooms that are suspiciously cheap', 'verdächtig billige Zimmer'],
  ['a notice board full of odd jobs', 'ein Anschlagbrett voller seltsamer Aufträge'],
  ['a cellar nobody is allowed into', 'einen Keller, den niemand betreten darf'],
  ['dice games with a dwarf who cheats', 'Würfelspiele mit einem Zwerg, der schummelt'],
  ['roast boar the size of a pony', 'Wildschweinbraten so groß wie ein Pony'],
  ['a parrot that repeats secrets', 'einen Papagei, der Geheimnisse ausplaudert'],
]

export const LOOT: readonly Entry[] = [
  ['a pouch of 3d6 gold pieces and one glass eye', 'ein Beutel mit 3W6 Goldmünzen und einem Glasauge'],
  ['a map with one corner torn off', 'eine Karte, an der eine Ecke fehlt'],
  ['a silver locket with a stranger’s portrait', 'ein silbernes Medaillon mit dem Bild eines Fremden'],
  ['a dagger that is always slightly warm', 'ein Dolch, der immer ein wenig warm ist'],
  ['a letter sealed with the duke’s crest', 'ein Brief mit dem Siegel des Herzogs'],
  ['a key that fits no lock in town', 'ein Schlüssel, der in kein Schloss der Stadt passt'],
  ['a vial of glowing blue liquid', 'ein Fläschchen mit leuchtend blauer Flüssigkeit'],
  ['a tiny clockwork beetle, still ticking', 'ein winziger Uhrwerkkäfer, der noch tickt'],
  ['a gemstone worth about 50 gp', 'ein Edelstein im Wert von etwa 50 GM'],
  ['a spellbook page with half a spell', 'eine Zauberbuchseite mit einem halben Zauber'],
  ['a ring that hums when goblins are near', 'ein Ring, der summt, wenn Goblins in der Nähe sind'],
  ['a wanted poster showing one of the heroes', 'ein Steckbrief, der einen der Helden zeigt'],
  ['a deck of cards with one card missing', 'ein Kartenspiel, dem eine Karte fehlt'],
  ['a potion of healing, label smudged', 'ein Heiltrank mit verwischtem Etikett'],
  ['a carved bone flute that plays itself at night', 'eine Knochenflöte, die nachts von selbst spielt'],
]

export const WEATHER: readonly Entry[] = [
  ['Clear sky, merciless sun — water runs short.', 'Klarer Himmel, gnadenlose Sonne – das Wasser wird knapp.'],
  ['Thick fog: you see barely 30 feet ahead.', 'Dichter Nebel: Sicht kaum 9 Meter weit.'],
  ['Drizzle that seeps into every pack.', 'Nieselregen, der in jeden Rucksack kriecht.'],
  ['A thunderstorm rolls in by evening.', 'Gegen Abend zieht ein Gewitter auf.'],
  ['Biting wind from the north; fires struggle.', 'Beißender Nordwind; Feuer brennen schlecht.'],
  ['First snow, soft and silent.', 'Der erste Schnee, weich und still.'],
  ['Hail, short and painful.', 'Hagel, kurz und schmerzhaft.'],
  ['A warm, golden day — suspiciously perfect.', 'Ein warmer, goldener Tag – verdächtig perfekt.'],
  ['Heavy clouds, the air smells of iron.', 'Schwere Wolken, die Luft riecht nach Eisen.'],
  ['A red moon rises tonight.', 'Heute Nacht geht ein roter Mond auf.'],
  ['Mist on the ground, stars bright above.', 'Bodennebel, darüber hell funkelnde Sterne.'],
  ['Pouring rain; rivers burst their banks.', 'Strömender Regen; Flüsse treten über die Ufer.'],
]

export const HOOKS: readonly Entry[] = [
  ['A child offers the party a single copper to find her missing cat — which was last seen entering the crypt.', 'Ein Kind bietet der Gruppe eine Kupfermünze, um seine Katze zu finden – zuletzt gesehen, wie sie in die Gruft lief.'],
  ['Every bell in town rang at midnight. Nobody pulled the ropes.', 'Um Mitternacht läuteten alle Glocken der Stadt. Niemand zog an den Seilen.'],
  ['A merchant pays triple to have a sealed crate delivered — no questions, no opening.', 'Ein Händler zahlt das Dreifache für die Lieferung einer versiegelten Kiste – keine Fragen, nicht öffnen.'],
  ['The local well now gives wine instead of water. The villagers are thrilled; the priest is not.', 'Der Dorfbrunnen gibt jetzt Wein statt Wasser. Die Dörfler sind begeistert, der Priester nicht.'],
  ['A stranger collapses at the party’s feet, pressing a bloody key into a hero’s hand.', 'Ein Fremder bricht vor der Gruppe zusammen und drückt einem Helden einen blutigen Schlüssel in die Hand.'],
  ['The harvest festival’s scarecrow walked off in the night.', 'Die Vogelscheuche des Erntefests ist in der Nacht davongelaufen.'],
  ['A noble wants a portrait of a dragon — painted from life.', 'Ein Adliger will ein Porträt eines Drachen – nach dem lebenden Modell gemalt.'],
  ['Ships keep vanishing in calm water, always at the same spot.', 'Bei ruhiger See verschwinden Schiffe – immer an derselben Stelle.'],
  ['A heroes’ statue in the square suddenly looks exactly like one of the party.', 'Eine Heldenstatue auf dem Marktplatz sieht plötzlich genau aus wie ein Mitglied der Gruppe.'],
  ['The thieves’ guild asks the party for help. Someone is stealing from them.', 'Die Diebesgilde bittet die Gruppe um Hilfe. Jemand bestiehlt sie.'],
  ['A wizard’s tower appeared overnight on the hill. Its door is open.', 'Über Nacht steht ein Zauberturm auf dem Hügel. Die Tür ist offen.'],
  ['Wolves were seen carrying something shiny into the old mine.', 'Wölfe wurden gesehen, wie sie etwas Glänzendes in die alte Mine trugen.'],
  ['A tax collector arrives demanding a tax no one has ever heard of.', 'Ein Steuereintreiber verlangt eine Steuer, von der noch nie jemand gehört hat.'],
  ['The party’s favourite tavern burned down. The owner insists it was a ghost.', 'Die Lieblingstaverne der Gruppe ist abgebrannt. Der Wirt schwört, es war ein Geist.'],
]

export const TWISTS: readonly Entry[] = [
  ['Reinforcements arrive — but for whom?', 'Verstärkung trifft ein – aber für wen?'],
  ['The ground gives way beneath someone.', 'Der Boden gibt unter jemandem nach.'],
  ['An old enemy steps out of the shadows.', 'Ein alter Feind tritt aus den Schatten.'],
  ['The quest giver lied about something important.', 'Der Auftraggeber hat bei etwas Wichtigem gelogen.'],
  ['A fire breaks out nearby.', 'In der Nähe bricht ein Feuer aus.'],
  ['The enemy surrenders and begs for help.', 'Der Gegner ergibt sich und fleht um Hilfe.'],
  ['A heavy door slams shut and locks.', 'Eine schwere Tür fällt ins Schloss und verriegelt sich.'],
  ['Someone innocent is caught in the middle.', 'Ein Unschuldiger gerät zwischen die Fronten.'],
  ['The treasure is a fake.', 'Der Schatz ist eine Fälschung.'],
  ['A storm or tremor changes the battlefield.', 'Ein Sturm oder Beben verändert das Schlachtfeld.'],
  ['An ally’s equipment fails at the worst moment.', 'Die Ausrüstung eines Verbündeten versagt im schlimmsten Moment.'],
  ['A mysterious figure is watching from afar.', 'Eine geheimnisvolle Gestalt beobachtet aus der Ferne.'],
]

export type OracleKind = 'npc' | 'tavern' | 'loot' | 'weather' | 'hook' | 'twist'
export const ORACLE_KINDS: readonly OracleKind[] = ['npc', 'tavern', 'loot', 'weather', 'hook', 'twist']

export interface OracleResult {
  kind: OracleKind
  /** The headline: an NPC's or a tavern's name, or the whole result. */
  title: string
  /** Further lines, each with the translation key of its label. */
  details: { label: 'look' | 'manner' | 'secret' | 'special'; text: string }[]
}

export type Pick = <T>(list: readonly T[]) => T

export const pickRandom: Pick = (list) => list[Math.floor(Math.random() * list.length)]

/** Draws one result of `kind`; `pick` chooses from a list (random by default, fixed in tests). */
export function consultOracle(kind: OracleKind, lang: Lang, pick: Pick = pickRandom): OracleResult {
  const text = (entry: Entry) => (lang === 'de' ? entry[1] : entry[0])
  switch (kind) {
    case 'npc':
      return {
        kind,
        title: `${pick(NPC_NAMES)} ${pick(NPC_SURNAMES)}`,
        details: [
          { label: 'look', text: text(pick(NPC_LOOKS)) },
          { label: 'manner', text: text(pick(NPC_MANNERS)) },
          { label: 'secret', text: text(pick(NPC_SECRETS)) },
        ],
      }
    case 'tavern':
      return { kind, title: text(pick(TAVERNS)), details: [{ label: 'special', text: text(pick(TAVERN_SPECIALS)) }] }
    case 'loot':
      return { kind, title: text(pick(LOOT)), details: [] }
    case 'weather':
      return { kind, title: text(pick(WEATHER)), details: [] }
    case 'hook':
      return { kind, title: text(pick(HOOKS)), details: [] }
    case 'twist':
      return { kind, title: text(pick(TWISTS)), details: [] }
  }
}
