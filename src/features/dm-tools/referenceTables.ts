/**
 * The DM's cheat sheet: the rules looked up most at the table. Short summaries in this app's own
 * words, `[English, German]` side by side; numbers follow the D&D 2024 rules.
 */
type Entry = readonly [en: string, de: string]

export const REFERENCE_TOPICS = ['dc', 'conditions', 'cover', 'damage'] as const
export type ReferenceTopic = (typeof REFERENCE_TOPICS)[number]

export const DIFFICULTY_CLASSES: readonly { dc: number; label: Entry; example: Entry }[] = [
  { dc: 5, label: ['Very easy', 'Sehr leicht'], example: ['Climb a knotted rope', 'An einem Knotenseil hochklettern'] },
  { dc: 10, label: ['Easy', 'Leicht'], example: ['Force a stuck door', 'Eine klemmende Tür aufdrücken'] },
  { dc: 15, label: ['Medium', 'Mittel'], example: ['Pick a simple lock', 'Ein einfaches Schloss knacken'] },
  { dc: 20, label: ['Hard', 'Schwer'], example: ['Swim against a strong current', 'Gegen eine starke Strömung schwimmen'] },
  { dc: 25, label: ['Very hard', 'Sehr schwer'], example: ['Leap a wide chasm', 'Über eine breite Kluft springen'] },
  { dc: 30, label: ['Nearly impossible', 'Nahezu unmöglich'], example: ['Talk a dragon out of its hoard', 'Einem Drachen seinen Hort ausreden'] },
]

export const CONDITIONS: readonly { name: Entry; effects: readonly Entry[] }[] = [
  {
    name: ['Blinded', 'Blind'],
    effects: [
      ['Can’t see; fails checks that need sight.', 'Kann nicht sehen; Proben, die Sicht brauchen, scheitern.'],
      ['Attacks against it have advantage, its own attacks disadvantage.', 'Angriffe gegen ihn haben Vorteil, seine eigenen Nachteil.'],
    ],
  },
  {
    name: ['Charmed', 'Bezaubert'],
    effects: [
      ['Can’t attack or target the charmer with harmful effects.', 'Kann den Bezauberer nicht angreifen oder mit schädlichen Effekten belegen.'],
      ['The charmer has advantage on social checks against it.', 'Der Bezauberer hat Vorteil auf soziale Proben gegen ihn.'],
    ],
  },
  {
    name: ['Deafened', 'Taub'],
    effects: [['Can’t hear; fails checks that need hearing.', 'Kann nicht hören; Proben, die Gehör brauchen, scheitern.']],
  },
  {
    name: ['Exhaustion', 'Erschöpfung'],
    effects: [
      ['Has levels 1–6. Each level: −2 to every d20 test and −5 ft speed.', 'Hat Stufen 1–6. Jede Stufe: −2 auf jeden W20-Test und −1,5 m Bewegungsrate.'],
      ['A long rest removes one level. At level 6 the creature dies.', 'Eine lange Rast entfernt eine Stufe. Bei Stufe 6 stirbt die Kreatur.'],
    ],
  },
  {
    name: ['Frightened', 'Verängstigt'],
    effects: [
      ['Disadvantage on checks and attacks while the source is in sight.', 'Nachteil auf Proben und Angriffe, solange die Quelle in Sicht ist.'],
      ['Can’t willingly move closer to the source.', 'Kann sich der Quelle nicht freiwillig nähern.'],
    ],
  },
  {
    name: ['Grappled', 'Gepackt'],
    effects: [
      ['Speed 0.', 'Bewegungsrate 0.'],
      ['Disadvantage on attacks against anyone but the grappler; the grappler can drag it along.', 'Nachteil auf Angriffe gegen alle außer den Packenden; der kann ihn mitziehen.'],
    ],
  },
  {
    name: ['Incapacitated', 'Kampfunfähig'],
    effects: [
      ['No actions, bonus actions or reactions; concentration ends.', 'Keine Aktionen, Bonusaktionen oder Reaktionen; Konzentration endet.'],
      ['Can’t speak; disadvantage on initiative.', 'Kann nicht sprechen; Nachteil auf Initiative.'],
    ],
  },
  {
    name: ['Invisible', 'Unsichtbar'],
    effects: [
      ['Advantage on initiative; can’t be targeted by effects that need sight.', 'Vorteil auf Initiative; kann nicht von Effekten erfasst werden, die Sicht brauchen.'],
      ['Its attacks have advantage, attacks against it disadvantage — unless it can be seen.', 'Seine Angriffe haben Vorteil, Angriffe gegen ihn Nachteil – außer man kann ihn sehen.'],
    ],
  },
  {
    name: ['Paralyzed', 'Gelähmt'],
    effects: [
      ['Incapacitated, speed 0; fails Strength and Dexterity saves.', 'Kampfunfähig, Bewegungsrate 0; scheitert bei Stärke- und Geschicklichkeitsrettungswürfen.'],
      ['Attacks against it have advantage; hits from within 5 ft are critical.', 'Angriffe gegen ihn haben Vorteil; Treffer aus 1,5 m sind kritisch.'],
    ],
  },
  {
    name: ['Petrified', 'Versteinert'],
    effects: [
      ['Turned to stone: incapacitated, speed 0, weighs ten times as much.', 'Zu Stein geworden: kampfunfähig, Bewegungsrate 0, zehnmal so schwer.'],
      ['Resistance to all damage, immune to poison; fails Str and Dex saves.', 'Resistenz gegen allen Schaden, immun gegen Gift; scheitert bei Stä- und Ges-Rettungswürfen.'],
    ],
  },
  {
    name: ['Poisoned', 'Vergiftet'],
    effects: [['Disadvantage on attack rolls and ability checks.', 'Nachteil auf Angriffswürfe und Attributsproben.']],
  },
  {
    name: ['Prone', 'Liegend'],
    effects: [
      ['Can only crawl, or stand up for half its speed.', 'Kann nur kriechen oder für die halbe Bewegungsrate aufstehen.'],
      ['Its attacks have disadvantage. Attacks from within 5 ft have advantage, from farther away disadvantage.', 'Seine Angriffe haben Nachteil. Angriffe aus 1,5 m haben Vorteil, aus größerer Entfernung Nachteil.'],
    ],
  },
  {
    name: ['Restrained', 'Festgesetzt'],
    effects: [
      ['Speed 0; disadvantage on its attacks and Dexterity saves.', 'Bewegungsrate 0; Nachteil auf seine Angriffe und Geschicklichkeitsrettungswürfe.'],
      ['Attacks against it have advantage.', 'Angriffe gegen ihn haben Vorteil.'],
    ],
  },
  {
    name: ['Stunned', 'Betäubt'],
    effects: [
      ['Incapacitated; fails Strength and Dexterity saves.', 'Kampfunfähig; scheitert bei Stärke- und Geschicklichkeitsrettungswürfen.'],
      ['Attacks against it have advantage.', 'Angriffe gegen ihn haben Vorteil.'],
    ],
  },
  {
    name: ['Unconscious', 'Bewusstlos'],
    effects: [
      ['Incapacitated and prone, drops what it holds, unaware of its surroundings.', 'Kampfunfähig und liegend, lässt fallen, was er hält, nimmt nichts wahr.'],
      ['Fails Str and Dex saves; attacks have advantage, hits from within 5 ft are critical.', 'Scheitert bei Stä- und Ges-Rettungswürfen; Angriffe haben Vorteil, Treffer aus 1,5 m sind kritisch.'],
    ],
  },
]

export const COVER: readonly { name: Entry; bonus: Entry; example: Entry }[] = [
  { name: ['Half cover', 'Halbe Deckung'], bonus: ['+2 AC and Dex saves', '+2 auf RK und Ges-Rettungswürfe'], example: ['A low wall, a table, another creature', 'Eine niedrige Mauer, ein Tisch, eine andere Kreatur'] },
  { name: ['Three-quarters cover', 'Dreivierteldeckung'], bonus: ['+5 AC and Dex saves', '+5 auf RK und Ges-Rettungswürfe'], example: ['An arrow slit, a thick tree trunk', 'Eine Schießscharte, ein dicker Baumstamm'] },
  { name: ['Total cover', 'Volle Deckung'], bonus: ['Can’t be targeted directly', 'Kann nicht direkt anvisiert werden'], example: ['Completely behind a wall', 'Vollständig hinter einer Mauer'] },
]

/** Improvised damage by the heroes' level: a setback, dangerous, deadly. */
export const IMPROVISED_DAMAGE: readonly { levels: string; setback: string; dangerous: string; deadly: string }[] = [
  { levels: '1–4', setback: '1d10', dangerous: '2d10', deadly: '4d10' },
  { levels: '5–10', setback: '2d10', dangerous: '4d10', deadly: '10d10' },
  { levels: '11–16', setback: '4d10', dangerous: '10d10', deadly: '18d10' },
  { levels: '17–20', setback: '10d10', dangerous: '18d10', deadly: '24d10' },
]

export const DAMAGE_EXAMPLES: readonly { dice: string; text: Entry }[] = [
  { dice: '1d10', text: ['Burned by coals, hit by a falling bookshelf', 'Von Glut verbrannt, von einem umstürzenden Regal getroffen'] },
  { dice: '2d10', text: ['Struck by lightning, stumbling into a fire pit', 'Vom Blitz getroffen, in eine Feuergrube gestolpert'] },
  { dice: '4d10', text: ['Hit by falling rubble in a collapsing tunnel', 'Von Geröll in einem einstürzenden Stollen getroffen'] },
  { dice: '10d10', text: ['Crushed by compacting walls', 'Von sich schließenden Wänden zerquetscht'] },
  { dice: '18d10', text: ['Wading through lava', 'Durch Lava waten'] },
]

/** In metres in German, as the German rules count them. */
export const FALLING: Entry = ['Falling: 1d6 bludgeoning per 10 ft, at most 20d6.', 'Sturz: 1W6 Wuchtschaden je 3 m, höchstens 20W6.']

export function pick(entry: Entry, lang: 'en' | 'de'): string {
  return entry[lang === 'de' ? 1 : 0]
}
