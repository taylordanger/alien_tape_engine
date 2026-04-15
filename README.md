# Alien Tape Engine

Alien Tape Engine is a React + TypeScript tabletop control room for ALIEN RPG-style sessions.
It gives the Game Mother and Players separate consoles, live-ish shared state, cinematic dice tools, character management, notes, skirmish mapping, and compendium table rolling in a retro terminal UI.

## Highlights

- Two-role experience: dedicated Game Mother console and Player console.
- Session sync transport abstraction:
	- `BroadcastChannel` by default for same-browser/device play.
	- Optional WebSocket backbone for multi-device/LAN/internet sessions.
- Character pipeline:
	- Create/edit characters with attribute budgeting.
	- Portrait support (preset portraits, uploads, URLs, shared portrait library).
	- Random character generator.
	- Optional claim flow where GM can let players claim unowned characters.
- Character sheet import:
	- Upload PDFs/images/JSON as references.
	- PDF parsing support via `pdfjs-dist` (best-effort extraction).
- Dice and rules helpers:
	- Year Zero style base + stress dice.
	- Push mechanics.
	- Stress/panic response utilities.
	- Table rolling from bundled ALIEN rules JSON.
- Tactical tools:
	- Skirmish canvas with map upload, token management, drag/move, obstacles, and simple pathfinding.
	- Basic combat resolution tied to character weapons.
- Session and narrative tools:
	- Notes panel.
	- Session import/export and local “cloud” snapshot.
	- DM story sections with API first / local fallback behavior.

## Tech Stack

- React 18
- TypeScript 5
- Vite 8
- `ws` for optional session relay server
- `pdfjs-dist` for PDF sheet parsing

## Project Structure

```text
src/
	App.tsx                  # role routing + session state orchestration
	components/
		CharacterManager.tsx   # create/edit/random characters + portraits
		CharacterCard.tsx      # character display card
		CharacterRoster.tsx    # quick roster + selection
		CharacterSheets.tsx    # sheet uploads + parsed character creation
		DiceRoller.tsx         # YZE/stress rolling UI + roll log
		CompendiumViewer.tsx   # table search + roll from JSON rules
		DMPanel.tsx            # story sections (API or local fallback)
		NotesPanel.tsx         # local campaign notes
		SessionControls.tsx    # local session export/import/snapshots
		Skirmish/Skirmish.tsx  # map canvas, tokens, obstacles, combat helper
	data/alien-rules.json    # bundled compendium/rules data
	lib/
		realtime.ts            # broadcast vs websocket transport
		session.ts             # code generation + client id helpers
		rolls.ts, rules.ts     # dice + panic/stress helpers
		persist.ts             # localStorage persistence wrapper
server/
	session-server.cjs       # minimal websocket fan-out relay
```

## Prerequisites

- Node.js 18+ (recommended)
- npm 9+

## Quick Start

```bash
npm install
npm run dev
```

Then open the Vite URL (usually `http://localhost:5173`).

## Available Scripts

- `npm run dev` - Start Vite dev server.
- `npm run build` - Produce production build into `dist/`.
- `npm run preview` - Preview production build locally.
- `npm run session-server` - Start WebSocket relay on port `7002` (or `PORT`).
- `npm run deploy` - Build and deploy `dist/` to GitHub Pages via `gh-pages`.

## Session Networking Modes

### 1) Local / Same Browser (Zero Setup)

Do nothing: app uses `BroadcastChannel` automatically.

Best for:
- Multiple tabs/windows on the same machine/profile.

### 2) Multi-Device with WebSocket Relay

Start relay server:

```bash
npm run session-server
```

In app, set transport URL to something like:

- `ws://localhost:7002` (same machine)
- `ws://<LAN-IP>:7002` (other devices on your network)

Click Apply Transport, then create/join a session code.

## Environment Variables

Create a `.env` (or `.env.local`) at project root if needed:

```bash
VITE_SESSION_WS_URL=ws://localhost:7002
VITE_DM_API=http://localhost:7001/stories
```

- `VITE_SESSION_WS_URL` sets default session transport endpoint.
- `VITE_DM_API` sets DMPanel API endpoint.

If `VITE_DM_API` is unavailable, DM story sections fall back to local storage.

## Typical Play Flow

1. Open app and choose role: Game Mother or Player.
2. Game Mother creates a session code.
3. Players join with that code (and optional WebSocket transport URL).
4. Players create characters (or claim GM-enabled unowned characters).
5. GM manages roster, rolls, notes, story sections, and skirmish scene.
6. Use Session Controls to export/import snapshots.

## Data Persistence

Most state is local-first via `localStorage` under `alien-tape:*` keys.

Examples include:
- Characters
- Selected character
- Notes
- Rolls
- Tokens/obstacles
- Session code, role, player name, and transport URL

## Deployment

### GitHub Pages

```bash
npm run deploy
```

This runs `predeploy` (`npm run build`) and publishes `dist/`.

## Current Limitations / Notes

- The included WebSocket relay is intentionally minimal and broadcasts all messages to all clients.
- Session messages are filtered client-side by session code.
- DMPanel backend is optional; without one it stores stories locally.
- No authentication/authorization layer is included.
- No automated test suite is currently configured.

## Roadmap Ideas

- Add authenticated multiplayer sessions and scoped server rooms.
- Add persistence adapters (SQLite/Postgres/Firebase/etc.).
- Add automated tests (unit + component + e2e).
- Improve skirmish initiative/turn tracking and richer combat math.

## License

No license file is currently included. Add one before public redistribution.
