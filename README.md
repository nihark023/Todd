<div align="center">

<img width="1200" height="475" alt="Totally Overdose Banner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />

# Totally Overdose

**A tactical dark-fantasy grid roguelike with hidden rooms, alchemical overdose mechanics, turn-stepping monsters, and Gemini-powered boss encounters.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-Optional-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)

[Play / Remix in Google AI Studio](https://ai.studio/apps/c647f360-56e3-4560-b7f1-7a70b224ff95) · [Report an Issue](https://github.com/nihark023/Todd/issues)

</div>

---

## Overview

**Totally Overdose** (`Todd`) is a full-stack web roguelike built with React, TypeScript, Tailwind CSS, and an Express backend. Descend through three procedurally generated `19×15` dungeon floors—the **Upper Catacombs**, **Alchemical Crucible**, and **Abyssal Core**—balancing volatile potions against rising **Toxicity** before facing the **Obsidian Warden** boss.

Every run saves automatically to browser `localStorage`, letting you carry salvaged gold into permanent Vault upgrades, track discoveries in the Codex, and climb the high-score Records board.

## Key Features

- **3 Playable Hero Classes**
  - **Alchemist Blade** *(Balanced Duelist)* — Overdose Surge grants **+5 ATK** instead of +4.
  - **Obsidian Warden** *(Armored Vanguard)* — Takes **25% less damage** from traps.
  - **Plague Stalker** *(Dungeon Scout)* — **+1 Vision Radius** and automatically spots adjacent traps.
- **3 Difficulty Tiers**
  - **Standard** — `1.0×` score multiplier, `60%` gold salvage on defeat.
  - **Hardcore** — `1.5×` score multiplier, `75%` gold salvage on defeat.
  - **Abyssal** — `2.0×` score multiplier, `90%` gold salvage on defeat.
- **Alchemical Overdose System** — Drink volatile elixirs (*Crimson Draught*, *Overdose Elixir*, *Purifier Vial*, *Oracle Torch*) to heal, buff, cleanse poison, or reveal hidden traps and secret doors—while managing your **Toxicity** meter below its shock threshold.
- **Procedural Dungeons, Traps & Shops** — Uncover secret rooms and caches, disarm *Obsidian Spike Plates*, *Alchemical Gas Vents*, and *Violet Stasis Runes*, and spend gold at Shrines and Gear Shops for weapons, shields, and charms.
- **Turn-Stepping Enemies & Boss Fight** — Battle *Gloom Rats*, *Plague Slimes* (poisoning strikes), *Crypt Sentinels*, and ranged *Hex Acolytes* before confronting the Floor 3 *Obsidian Warden*.
- **Gemini AI Boss Encounters *(Optional)*** — Server-side integration with `@google/genai` (`gemini-3.5-flash-lite`) generates dynamic in-character mid-fight boss taunts reacting to your HP/gear and uniquely named legendary weapon drops upon victory.
- **Persistent Meta-Progression** — Automatic `localStorage` persistence (`totally_overdose_save_v1`) for Vault gold, 5 multi-rank upgrades (*Reinforced Leathers*, *Tempered Blade*, *Alchemical Tolerance*, *Sixth Sense*, *Alchemist Bandolier*), bestiary kills, trap encounters, run history, high scores, and mid-run resume.
- **Synthesized Web Audio SFX** — Built-in procedural sound engine (`src/game/sound.ts`) with instant mute toggle (`M`).

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / Arrow Keys | Move & melee attack |
| `Space` / `.` | Wait one turn |
| `E` | Search surrounding area for secrets & traps |
| `F` | Disarm an adjacent trap |
| `Enter` | Descend stairs to the next floor |
| `1` | Drink **Crimson Draught** (+15 HP, +25% Toxicity) |
| `2` | Drink **Overdose Elixir** (+6 ATK for 6 turns, +35% Toxicity) |
| `3` | Drink **Purifier Vial** (-45% Toxicity, cure Poison, +5 HP) |
| `4` | Drink **Oracle Torch** (reveal traps & secret doors for 8 turns, +10% Toxicity) |
| `M` | Toggle sound effects |
| `Esc` | Pause / close overlay |

## Getting Started

### Prerequisites

- **Node.js** 18+ (recommended: Node.js 22+)
- **npm**
- *(Optional)* A [Google Gemini API key](https://aistudio.google.com/apikey) for AI-generated boss taunts and legendary weapon drops

### Local Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/nihark023/Todd.git
   cd Todd
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env` (or `.env.local`) and add your Gemini API key if you want AI boss features enabled:

   ```bash
   cp .env.example .env
   ```

   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```

   > **Note:** The game is fully playable without a `GEMINI_API_KEY`. If omitted, the `/api/boss/*` endpoints cleanly return `503` and the rest of the roguelike runs normally.

4. **Start the development server**

   ```bash
   npm run dev
   ```

   The Express + Vite middleware server listens on `http://localhost:3000`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express server with Vite dev middleware (`tsx server.ts`) |
| `npm run build` | Build the production frontend bundle into `dist/` |
| `npm run start` | Run the production server (`node server.ts`; requires `NODE_ENV=production` and a built `dist/` bundle) |
| `npm run preview` | Preview the static Vite production build |
| `npm run lint` | Type-check the codebase with `tsc --noEmit` |
| `npm run clean` | Remove build artifacts (`dist`, `server.js`) |

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Optional | — | Server-side key for `@google/genai` boss taunts and legendary drops |
| `PORT` | Optional | `3000` | Port for the Express server |
| `APP_URL` | Optional | — | Hosted app URL (injected by Google AI Studio / Cloud Run) |
| `DISABLE_HMR` | Optional | `false` | Disables Vite HMR and file watching when set to `true` |

## API Endpoints

The Express backend in [`server.ts`](server.ts) exposes two optional AI endpoints powered by `gemini-3.5-flash-lite`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/boss/taunt` | Generates a short in-character taunt from the Abyssal Overlord Warden based on combat telemetry (`bossHp`, `heroClass`, `heroHp`, `toxicity`, equipped gear, `eventType`). |
| `POST` | `/api/boss/legendary-drop` | Forges a unique legendary weapon name and one-line lore description when the Floor 3 boss is defeated. |

## Project Structure

```text
Todd/
├── public/
│   ├── assets/aistudio/          # AI Studio asset notes
│   └── favicon.ico
├── src/
│   ├── assets/
│   │   ├── art.ts                # Static artwork exports
│   │   └── images/               # Hero, boss, relic, and backdrop art
│   ├── components/
│   │   ├── ArtFrame.tsx          # Framed artwork display component
│   │   ├── CodexScreen.tsx       # Bestiary, traps, and mechanics reference
│   │   ├── DungeonArena.tsx      # Main tactical grid gameplay view
│   │   ├── Modals.tsx            # Pause, Shrine, Gear Shop, Victory & Game Over overlays
│   │   ├── RecordsScreen.tsx     # Run history and high-score leaderboard
│   │   ├── TitleScreen.tsx       # Class/difficulty setup and launch screen
│   │   ├── TopNav.tsx            # Sticky navigation header
│   │   └── VaultScreen.tsx       # Permanent gold upgrades screen
│   ├── game/
│   │   ├── constants.ts          # Classes, difficulties, potions, upgrades, codex, loot tables
│   │   ├── dungeon.ts            # Procedural floor, room, secret, trap, and spawn generation
│   │   ├── engine.ts             # Turn loop, combat, overdose, AI stepping, shrines & shop logic
│   │   ├── sound.ts              # Web Audio API synthesized sound effects
│   │   ├── storage.ts            # localStorage persistence, scoring, and run records
│   │   └── types.ts              # Shared TypeScript interfaces
│   ├── App.tsx                   # App shell, state orchestration, keyboard controls, API hooks
│   ├── index.css                 # Tailwind v4 styles and theme tokens
│   └── main.tsx                  # React root entry point
├── .env.example                  # Sample environment configuration
├── index.html                    # HTML entry point & Google Fonts
├── metadata.json                 # AI Studio app metadata
├── package.json                  # Dependencies and npm scripts
├── server.ts                     # Express server + Gemini API routes + Vite middleware
├── tsconfig.json                 # TypeScript configuration
└── vite.config.ts                # Vite configuration
```

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion, Vite 8
- **Backend:** Express 4, `tsx`, `dotenv`, `@google/genai`
- **Persistence & Audio:** Browser `localStorage`, Web Audio API
- **Fonts:** Space Grotesk, Plus Jakarta Sans, JetBrains Mono (Google Fonts)

## Origination

Originally built and exported from [Google AI Studio](https://ai.studio/apps/c647f360-56e3-4560-b7f1-7a70b224ff95).
