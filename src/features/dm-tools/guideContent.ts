import { createContext } from 'react'
import type { Lang, TranslationKey } from '../../i18n/useI18n'

/**
 * The DM screen's manual: what each tool is for and how to use it. Written side by side in both
 * languages — `[English, German]` — like the oracle's tables, so the two stay in step.
 */
type Entry = readonly [en: string, de: string]

export const DM_TOOLS = ['initiative', 'encounter', 'dice', 'oracle', 'clocks', 'time', 'loot', 'reference'] as const
export type DmTool = (typeof DM_TOOLS)[number]

interface GuideEntry {
  what: Entry
  steps: readonly Entry[]
  tip: Entry
}

export const DM_GUIDE: Record<DmTool, GuideEntry> = {
  initiative: {
    what: [
      'Keeps track of who acts when in a fight, counts the rounds and follows the monsters’ hit points and notes. The fight stays saved on this device — even overnight.',
      'Hält fest, wer im Kampf wann an der Reihe ist, zählt die Runden und verfolgt Trefferpunkte und Notizen der Monster. Der Kampf bleibt auf diesem Gerät gespeichert – auch über Nacht.',
    ],
    steps: [
      [
        'Enter a name, how many, the initiative bonus and (optionally) HP and AC at the bottom, then click “Add”. Several of the same monster are numbered and rolled one by one.',
        'Trag unten Name, Anzahl, Initiativebonus und (optional) TP und RK ein und klicke „Hinzufügen“. Mehrere gleiche Monster werden durchnummeriert und einzeln gewürfelt.',
      ],
      [
        'With a vault open, “+ Party” brings in every hero with their initiative bonus.',
        'Mit offenem Vault holt „+ Gruppe“ alle Helden samt Initiativebonus dazu.',
      ],
      [
        'The initiative number on the left is a field: type in what your players rolled themselves. The list sorts itself.',
        'Die Initiative-Zahl links ist ein Feld: Tipp dort ein, was deine Spieler selbst gewürfelt haben. Die Liste sortiert sich von allein.',
      ],
      [
        '“Start fight” begins round 1, “Next turn” moves on. Monsters at 0 HP are skipped.',
        '„Kampf beginnen“ startet Runde 1, „Nächster Zug“ geht weiter. Monster mit 0 TP werden übersprungen.',
      ],
      [
        'Damage and healing: type a number into the ± field, then click the sword (damage) or the plus (healing). Enter deals damage, Shift+Enter heals.',
        'Schaden und Heilung: Zahl ins ±-Feld tippen, dann das Schwert (Schaden) oder das Plus (Heilung) klicken. Enter macht Schaden, Umschalt+Enter heilt.',
      ],
    ],
    tip: [
      'Use the note field for conditions and concentration (“poisoned until round 3”).',
      'Nutze das Notizfeld für Zustände und Konzentration („vergiftet bis Runde 3“).',
    ],
  },
  encounter: {
    what: [
      'Estimates how dangerous a planned fight is for your party, using the XP budget of the 2024 Dungeon Master’s Guide.',
      'Schätzt, wie gefährlich ein geplanter Kampf für deine Gruppe ist – nach dem EP-Budget des Spielleiterhandbuchs 2024.',
    ],
    steps: [
      [
        'Set up the party: one chip per hero with their level. − and + change it, “+ Hero” adds one, “Use vault party” takes your heroes’ levels.',
        'Stell die Gruppe ein: ein Chip pro Held mit seiner Stufe. − und + ändern sie, „+ Held“ fügt einen hinzu, „Gruppe aus dem Vault“ übernimmt die Stufen deiner Helden.',
      ],
      [
        'Add monsters: a name (optional), how many, and their challenge rating (CR).',
        'Füge Monster hinzu: einen Namen (optional), die Anzahl und ihren Herausforderungsgrad (HG).',
      ],
      [
        'The bar weighs the total XP against the limits for low, moderate and high. The verdict below says what that means at the table.',
        'Der Balken wiegt die Summe der EP gegen die Grenzen für leicht, mittel und schwer. Die Einschätzung darunter sagt, was das am Tisch bedeutet.',
      ],
      [
        '“Add monsters to initiative” puts them into the initiative tracker with rolled initiative.',
        '„Monster in die Initiative“ schickt sie mit gewürfelter Initiative in den Initiative-Tracker.',
      ],
    ],
    tip: [
      'It is a rule of thumb. Terrain, surprise and monsters with strong abilities tip the scale.',
      'Es ist eine Faustregel. Gelände, Überraschung und Monster mit starken Fähigkeiten verschieben die Waage.',
    ],
  },
  dice: {
    what: [
      'Rolls only you see — for traps, hidden checks or monster rolls whose result the players shouldn’t know.',
      'Würfe, die nur du siehst – für Fallen, versteckte Proben oder Monsterwürfe, deren Ergebnis die Spieler nicht kennen sollen.',
    ],
    steps: [
      [
        'Click a die (d4 to d100) for a quick roll, or type a formula like 2d6+3 and click “Roll”.',
        'Klick einen Würfel (W4 bis W100) für einen schnellen Wurf, oder tipp eine Formel wie 2W6+3 und klick „Würfeln“.',
      ],
      [
        'Your last rolls are listed below, the newest highlighted. A natural 20 shows green, a natural 1 red.',
        'Darunter stehen deine letzten Würfe, der neueste hervorgehoben. Eine natürliche 20 ist grün, eine natürliche 1 rot.',
      ],
      [
        '“Veil” blurs the results until you point at them — against curious glances at your screen.',
        '„Sichtschutz“ macht die Ergebnisse unscharf, bis du darauf zeigst – gegen neugierige Blicke auf deinen Bildschirm.',
      ],
      [
        'With a vault open: pick a skill under “Secret party check” and roll for every hero at once. The number in brackets is the passive score.',
        'Mit offenem Vault: Wähl unter „Verdeckte Gruppenprobe“ eine Fertigkeit und würfle für alle Helden auf einmal. Die Zahl in Klammern ist der passive Wert.',
      ],
    ],
    tip: [
      'Roll secretly now and then for no reason — then a roll alone doesn’t give away that something is lurking.',
      'Würfle ab und zu ohne Grund verdeckt – dann verrät nicht schon der Wurf, dass etwas lauert.',
    ],
  },
  oracle: {
    what: [
      'Ideas on the spot when the party goes off script: an NPC with a look, a manner and a secret, a tavern, loot, weather, an adventure hook or a twist.',
      'Spontane Ideen, wenn die Gruppe vom Plan abweicht: ein NSC mit Aussehen, Art und Geheimnis, eine Taverne, Beute, Wetter, ein Abenteueraufhänger oder eine Wendung.',
    ],
    steps: [
      ['Click a category; the answer appears large below.', 'Klick eine Kategorie; die Antwort erscheint groß darunter.'],
      ['“Ask again” rolls the same category anew.', '„Nochmal fragen“ würfelt dieselbe Kategorie neu.'],
      ['The last answers stay listed below, in short.', 'Die letzten Antworten bleiben darunter kurz aufgelistet.'],
    ],
    tip: [
      'Take the answer as a nudge, not a law — if it doesn’t fit, ask again or turn it on its head.',
      'Nimm die Antwort als Anstoß, nicht als Gesetz – passt sie nicht, frag nochmal oder dreh sie um.',
    ],
  },
  clocks: {
    what: [
      'Progress clocks show how far something has moved on behind the scenes: the cult’s ritual, the watch hunting the heroes, the party building its own ship. When the clock is full, it happens.',
      'Fortschrittsuhren zeigen, wie weit etwas im Hintergrund vorangekommen ist: das Ritual des Kults, die Stadtwache auf der Jagd nach den Helden, das eigene Schiff der Gruppe. Ist die Uhr voll, tritt es ein.',
    ],
    steps: [
      [
        'Name the clock, pick its segments (4 = soon, 8 or 12 = a long way) and click “Add clock”.',
        'Gib der Uhr einen Namen, wähl die Segmente (4 = bald, 8 oder 12 = ein langer Weg) und klick „Uhr anlegen“.',
      ],
      [
        'Click a segment to fill the clock up to it; clicking the last filled one takes it back. − and + move one segment.',
        'Klick ein Segment, um die Uhr bis dorthin zu füllen; ein Klick auf das zuletzt gefüllte nimmt es zurück. − und + gehen je ein Segment.',
      ],
      ['A full clock lights up — now what it stands for happens.', 'Eine volle Uhr leuchtet auf – jetzt passiert, wofür sie steht.'],
    ],
    tip: [
      'Fill a segment when the heroes dawdle, fail or make noise. Feel free to show the clock — visible pressure drives the party on.',
      'Füll ein Segment, wenn die Helden trödeln, scheitern oder Lärm machen. Zeig die Uhr ruhig her – sichtbarer Druck treibt die Gruppe an.',
    ],
  },
  time: {
    what: [
      'Keeps the time in the game world — day, hour and part of the day — and burns torches, lanterns and spells down with it.',
      'Hält die Zeit in der Spielwelt fest – Tag, Uhrzeit und Tageszeit – und lässt Fackeln, Laternen und Zauber mit ihr herunterbrennen.',
    ],
    steps: [
      [
        'Move time on with the buttons: +1 min, +10 min, +1 h, or +8 h for a long rest. “−10 min” undoes a slip.',
        'Rück die Zeit mit den Knöpfen vor: +1 Min., +10 Min., +1 Std. oder +8 Std. für eine lange Rast. „−10 Min.“ macht einen Fehlgriff rückgängig.',
      ],
      [
        'Light a torch (1 h), a lantern (6 h) or a Light spell (1 h) — or set your own timer with a name and minutes, say for a spell held with concentration.',
        'Zünd eine Fackel (1 Std.), eine Laterne (6 Std.) oder einen Licht-Zauber (1 Std.) an – oder leg mit Name und Minuten einen eigenen Zeitgeber an, etwa für einen Zauber mit Konzentration.',
      ],
      [
        'The bars show how much time is left. Spent timers turn red; “Remove spent” clears them away.',
        'Die Balken zeigen, wie viel Zeit bleibt. Abgelaufene werden rot; „Erloschene entfernen“ räumt sie weg.',
      ],
    ],
    tip: [
      'A round of combat lasts 6 seconds — 10 rounds make a minute.',
      'Eine Kampfrunde dauert 6 Sekunden – 10 Runden sind eine Minute.',
    ],
  },
  loot: {
    what: [
      'Splits a hoard of coins fairly between the heroes and pays each share out in as few coins as possible.',
      'Teilt einen Münzschatz gerecht unter den Helden auf und zahlt jeden Anteil in möglichst wenigen Münzen aus.',
    ],
    steps: [
      [
        'Enter how many platinum, gold, electrum, silver and copper pieces were found.',
        'Trag ein, wie viele Platin-, Gold-, Elektrum-, Silber- und Kupfermünzen gefunden wurden.',
      ],
      ['Set the number of heroes; with a vault open it is filled in already.', 'Stell die Zahl der Helden ein; mit offenem Vault ist sie schon vorbelegt.'],
      [
        'Below you see the total value, each hero’s share in gold, silver and copper, and what is left for the party’s purse.',
        'Darunter stehen der Gesamtwert, der Anteil je Held in Gold, Silber und Kupfer und was für die Gruppenkasse übrig bleibt.',
      ],
    ],
    tip: ['Exchange: 1 pp = 10 gp, 1 gp = 2 ep = 10 sp = 100 cp.', 'Wechselkurs: 1 PM = 10 GM, 1 GM = 2 EM = 10 SM = 100 KM.'],
  },
  reference: {
    what: [
      'The rules you look up most at the table, at a glance: difficulty classes, conditions, cover and improvised damage.',
      'Die Regeln, die man am Tisch am häufigsten nachschlägt, auf einen Blick: Schwierigkeitsgrade, Zustände, Deckung und improvisierter Schaden.',
    ],
    steps: [
      ['Pick a topic at the top.', 'Wähl oben ein Thema.'],
      ['Under conditions, click one to see what it does.', 'Bei den Zuständen öffnet ein Klick, was der Zustand bewirkt.'],
    ],
    tip: [
      'Not sure? Decide quickly and look it up after the session — the flow of the game matters more than the exact rule.',
      'Unsicher? Entscheide schnell und schau nach der Sitzung nach – der Spielfluss ist wichtiger als die exakte Regel.',
    ],
  },
}

export interface LocalGuideEntry {
  what: string
  steps: string[]
  tip: string
}

export function guideEntry(tool: DmTool, lang: Lang): LocalGuideEntry {
  const i = lang === 'de' ? 1 : 0
  const e = DM_GUIDE[tool]
  return { what: e.what[i], steps: e.steps.map((s) => s[i]), tip: e.tip[i] }
}

export const toolTitleKey = (tool: DmTool): TranslationKey => `dm.tool.${tool}` as TranslationKey

export const guideAnchor = (tool: DmTool) => `dm-help-${tool}`

/** Opens the DM screen's manual, at one tool's entry or at the top. */
export const DmGuideContext = createContext<(tool?: DmTool) => void>(() => {})
