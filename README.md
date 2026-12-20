<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo-light.svg" alt="" width="110">
</picture>

# D&D Companion

**A D&D character sheet that lives inside your Obsidian vault, at your Owlbear Rodeo table and behind the DM's screen.**

Point it at your vault, a folder on your device or your group's GitHub repository,<br>
and your characters, items and spells turn into an interactive sheet.<br>
No server · no database · no account.

[![Open the app](https://img.shields.io/badge/Open_the_app-walsplitter.github.io-d4af5f?style=for-the-badge&logo=googlechrome&logoColor=white)](https://walsplitter.github.io/dnd-companion-web/)
[![Wiki](https://img.shields.io/badge/Read_the-wiki-5b6cff?style=for-the-badge&logo=github&logoColor=white)](https://github.com/WalSplitter/dnd-companion-web/wiki)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)

<img src="docs/media/theme-dark.webp" width="540" alt="The D&D Companion start page: continue with the last vault, open a vault folder, explore the sample vault, or step behind the DM screen" />

[Features](#features) · [Quick start](#quick-start) · [Owlbear Rodeo](#owlbear-rodeo) · [Privacy](#privacy) · [Documentation](#documentation) · [Development](#development)

</div>

## Features

### For players

- **A living sheet.** Modifiers, saves, skills and spell DC are derived, never duplicated, and their tooltips show how each number adds up. Click any value like `1d8` or `2d6+3` to roll it; a roll log keeps the session's rolls and sets advantage on touch screens.
- **Slot-grid inventory.** Drag items between backpacks and pouches, track charges, and equip gear on a character screen with body slots.
- **Spells and resources.** Slots, mana, class pools, luck points, exhaustion and rests.
- **Skill tree.** The class from level 1 to 20 as a talent board, built from the class table in your vault.
- **Biography with a living portrait.** The portrait is cut out by an AI model that runs in your browser and set in a scene for the character's class: breathing, cloak in the wind, magic pulsing, and a signature move per class. Story hooks for the DM can be kept as *knives* (after the Knife Theory by jimbaby on Reddit), sheathed, drawn or healed.
- **Journal.** Notes per character, written in the app and saved into the vault.
- **On paper, too.** A printable sheet, or a PDF through the browser's print dialog, for tables without devices: black on white, with tick boxes for slots, dice and pools, and optional pages for spells, inventory, biography and notes.
- **A mentor for newcomers.** Splitter guides first-time players through the app with short tours and a quest log; runes explain the rules words. Optional, and off with one click.

### For the DM

- **DM tools.** One click from the start page, with or without a vault: an initiative tracker with rounds, HP and notes; an encounter balance after the 2024 rules; secret rolls with a veil against curious glances, including hidden checks for the whole party; an oracle for NPCs, taverns, loot, weather, hooks and twists; game time with burning torches, lanterns and spell timers; progress clocks for threats that grow behind the scenes; a loot splitter; and a cheat sheet for DCs, conditions, cover and improvised damage. A built-in manual explains every tool, and a “?” beside each title opens its entry.
- **Campaign log.** Quests, people and places for the whole party, written by the DM and read by everyone in their journal.
- **The whole party at a glance.** Cards, a compact list or a front/middle/back lineup, a side-by-side comparison, and a chronicle of every session.

### At the table

- **Owlbear Rodeo extension.** HP, temp HP, resilience and AC of linked tokens are live for the whole group, in sync with the Clash! tracker; rolls show up on the token.
- **Tokens from the portrait.** The token workshop turns a portrait into a round, framed PNG with a name banner, ready for Owlbear.
- **The party's room link.** Pin the Owlbear room to the party overview, so nobody has to search the chat for it.

### Under the hood

- **Reads your vault directly.** Frontmatter and `[[Wikilinks]]`, with hover previews like in Obsidian.
- **Writes back safely.** Edits are patched into the exact YAML key; formatting and comments stay. Failed writes are rolled back.
- **Straight from GitHub.** On any device, phones included, saved as tidy commits.
- **Works offline.** Installable as a PWA; edits wait and are committed once you're back online.
- **Yours to style.** Colour palettes, class and animated topic themes; English and German.
- **From phone to ultra-wide.** On very wide monitors the sheet's tabs lay their cards side by side, and the whole party fits a row.

## Quick start

Open **<https://walsplitter.github.io/dnd-companion-web/>**. There is nothing to install. Then pick a card on the start page:

| Card | Where the vault is | Saving changes |
| --- | --- | --- |
| **Explore the sample vault** | bundled demo party of seven | tried in memory, never saved |
| **Choose folder…** | a folder on your device | into the files (Chrome, Edge, Opera) |
| **Open from a repository** | a GitHub repository | as commits, in any browser |
| **Step behind the DM screen** | no vault needed; uses the open one's party | kept in this browser |

Your vault is read in the browser and not uploaded anywhere. Saving to a folder needs the [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API), so Firefox and Safari open folders read-only; GitHub vaults work everywhere.

> [!NOTE]
> **Browser support:** current Chrome, Edge, Firefox and Safari: Chrome/Edge 111+, Firefox 128+ and Safari 16.4+ (iOS too). Older browsers are missing CSS features the app is built on.

## Owlbear Rodeo

In Owlbear Rodeo, open **Extensions → Manage Extensions → Add custom extension**, enter

```
https://walsplitter.github.io/dnd-companion-web/owlbear-manifest.json
```

and turn it on for your room. A **d20** in the toolbar opens the companion next to the map. Linking tokens, live values, Clash!, the token workshop and the room link are covered in the [wiki](https://github.com/WalSplitter/dnd-companion-web/wiki/Owlbear-Rodeo).

## Privacy

The app runs entirely in your browser. Your vault, characters and settings stay on your device; there is no server of our own, no account, no tracking and no analytics.

<details>
<summary>What is stored, and who receives what</summary>

<br>

- Settings (theme, language), your recent vaults and the DM tools' initiative, encounter plan, progress clocks and game time are kept in your browser's storage. A GitHub token you enter is stored with its vault, so you don't have to paste it every time; it is sent only to `api.github.com`. Removing the vault from the recent list forgets the token, and so does clearing the site data.
- A GitHub vault is read and written through GitHub's API, directly from your browser, with your token. GitHub's [privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) applies to those requests.
- The app is hosted on GitHub Pages. Like any web host, GitHub receives your IP address when you load it; see the same privacy statement.
- Portraits that a vault links by web address are loaded from wherever they point.
- The living portrait's cut-out downloads its AI model (about 100 MB, once) from [Hugging Face](https://huggingface.co/privacy), which receives your IP address for that download. The picture itself is processed in your browser and never uploaded. The model and your cut-outs stay in the browser's storage; the cut-out dialog can delete the model again.
- Tokens from the token workshop are drawn in your browser; the picture never leaves your device.

</details>

## Documentation

The [wiki](https://github.com/WalSplitter/dnd-companion-web/wiki) has step-by-step guides for players and DMs:

| Guide | What's in it |
| --- | --- |
| [Getting Started](https://github.com/WalSplitter/dnd-companion-web/wiki/Getting-Started) | from zero to your character sheet in a few minutes |
| [Quest Log](https://github.com/WalSplitter/dnd-companion-web/wiki/Quest-Log) | Splitter's tours, the quest log, runes and the compendium |
| [Journal](https://github.com/WalSplitter/dnd-companion-web/wiki/Journal) · [Campaign Log](https://github.com/WalSplitter/dnd-companion-web/wiki/Campaign-Log) | notes per character, and the DM's log for the whole party |
| [Skill Tree](https://github.com/WalSplitter/dnd-companion-web/wiki/Skill-Tree) | the class progression board and the level table behind it |
| [Living Portrait](https://github.com/WalSplitter/dnd-companion-web/wiki/Living-Portrait) | cutting out the portrait, scenes, moods and signature moves |
| [DM Tools](https://github.com/WalSplitter/dnd-companion-web/wiki/DM-Tools) | initiative, encounter balance, secret rolls, oracle, time & light, progress clocks, loot splitter and cheat sheet |
| [GitHub Sync](https://github.com/WalSplitter/dnd-companion-web/wiki/GitHub-Sync) | repository setup, access tokens, commits, offline use and the chronicle |
| [Owlbear Rodeo](https://github.com/WalSplitter/dnd-companion-web/wiki/Owlbear-Rodeo) | the extension, live values, Clash!, tokens and the room link |
| [Vault Setup](https://github.com/WalSplitter/dnd-companion-web/wiki/Vault-Setup) · [For the DM](https://github.com/WalSplitter/dnd-companion-web/wiki/For-the-DM) | characters, items, spells and classes in your vault |
| [Vault Formats](https://github.com/WalSplitter/dnd-companion-web/wiki/Vault-Formats) | the exact frontmatter of the native, Endeavour and legacy formats |
| [FAQ and Troubleshooting](https://github.com/WalSplitter/dnd-companion-web/wiki/FAQ-and-Troubleshooting) | when something doesn't work |

## Development

Requires [Node.js](https://nodejs.org) 22.12+.

```bash
git clone https://github.com/WalSplitter/dnd-companion-web.git
cd dnd-companion-web
npm install
npm run dev      # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run build` | type-checks and builds into `dist/` |
| `npm run test` | runs the Vitest suite |
| `npm run lint` | runs oxlint |

CI runs all three on every push to `develop` and every pull request, and every push to `main` redeploys GitHub Pages. Architecture, local Owlbear testing and self-hosting are covered in [Development](https://github.com/WalSplitter/dnd-companion-web/wiki/Development).

## Roadmap

Planned work is tracked in [GitHub issues](https://github.com/WalSplitter/dnd-companion-web/issues), for example [#9](https://github.com/WalSplitter/dnd-companion-web/issues/9) (AC, initiative and spell DC by the Nimble formulas in Endeavour). Bug reports and ideas are welcome there.

## License

[MIT](LICENSE). The app bundles open-source packages under their own licenses (MIT, BSD, Apache, SIL Open Font License); the build lists them with their license texts in `third-party-licenses.txt`, and **Licenses** in the app's footer shows them. ONNX Runtime's WebAssembly, used for the portrait cut-out, contains [Eigen](https://gitlab.com/libeigen/eigen) under the MPL-2.0. The AI model it downloads, [BiRefNet](https://github.com/ZhengPeng7/BiRefNet), is MIT-licensed.
