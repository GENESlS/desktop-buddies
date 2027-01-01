# Desktop Buddies 🌱🌙

A nostalgic 2000s-style **Windows desktop pet** starring your two uploaded vector avatars — **Sprout** and **Wisp** — living directly on top of your real Windows desktop!

## Features
- **Real Desktop Overlay**: Transparent, frameless, always-on-top window that sits right on your Windows taskbar. Clicks pass straight through empty space to your real apps and icons.
- **2 Switchable Avatars (5 Animations Each)**:
  - **Sprout** (Potted Buddy): `Idle`, `Wave`, `Dance`, `March`, `Talk`
  - **Wisp** (Nightcap Spirit): `Idle`, `Wave`, `Dance`, `Cheer`, `Talk`
- **Live Reactions**:
  - **Drag & Throw**: Pick up your buddy, toss them around, watch them bounce with squash-and-stretch physics!
  - **Poke & Combos**: Click to boop them for giggles, hearts, and dizzy 5-boop combos.
  - **Mouse Close-Up**: They look toward your cursor, blink, wave, and comment when the mouse gets close.
  - **Real Window Openings**: Watches your active Windows foreground window (Chrome, VS Code, Discord, Spotify, Explorer, Steam, Notepad, Terminal, Calculator, and any other window) and reacts with a playful chat bubble.
- **4 Interactive Mini-Games**:
  - ⭐ **Star Catch** (15-second reflex game)
  - ✊ **Rock-Paper-Scissors** (Best of 3 against your buddy)
  - 👆 **Boop Rush** (Tag the hopping pet 8 times fast!)
  - 🔮 **Trivia & Fortune Cookie**
- **Cartoon Sound Effects**: Built-in Web Audio API synthesizer (no external MP3/WAV files needed!) with distinct voice pitches for Sprout and Wisp.
- **Right-Click & System Tray Menu**: Switch avatars, trigger any animation, open mini-games, toggle roaming/chat/sound, or reset position.

## How to Run on Windows
1. Make sure **Node.js LTS** is installed (<https://nodejs.org/>).
2. Double-click **`run-windows.bat`** (on first run it installs Electron automatically, then launches your buddy directly on your desktop).
   - Or run manually in a terminal inside this folder:
     ```bat
     npm install
     npm start
     ```
3. To build a standalone Windows **`.exe`** (portable + installer):
   - Double-click **`build-windows.bat`**, or run `npm run build`.
   - Find the built executable inside `dist/`.

## Controls
- **Left-click**: Poke / Boop (or tag during Boop Rush)
- **Click & Drag**: Pick up and toss your buddy around the desktop
- **Right-click buddy** (or **System Tray icon**): Switch between Sprout & Wisp, play animations, launch Mini-Games, crack a Fortune, or toggle settings.
