# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running

A static Pomodoro timer: `index.html`, `styles.css`, `script.js`, plus the "Блоха" mini-game in `game.js`. There is no build step, package manager, linter or test suite. Open `index.html` directly in a browser (PowerShell: `start index.html`) and reload to see changes.

## Constraints

- Любую просьбу добавить или изменить функциональность начинай с вызова скилла `add-feature`.
- Plain HTML, CSS and JS without libraries, with CSS and JS kept in their own files.
- UI text and code comments are in Russian.
- The Reset button stays a gray solid pill, deliberately unlike the other cyberpunk-styled buttons.

## Architecture

**Timer state (`script.js`).** While running, the source of truth is `endAt`, an absolute timestamp; while paused, it is `left`, the remaining milliseconds. `timer !== null` means running. The 200 ms interval only checks and redraws, so never count time by decrementing per tick: background tabs throttle timers. `tick()` loops over phase changes to catch up after the computer has slept, and phases then alternate on their own without a button press. `render()` derives all DOM state (time, phase title, `document.title`, button disabled flags, `body.rest`) from these variables.

**Sound.** The end-of-phase beep is scheduled in advance on the `AudioContext` clock (`scheduleBeep`), not played from `tick()`, so it is on time in a minimized tab. Any action that stops or resets the timer must call `cancelBeep()`. The `AudioContext` is created in the Start click handler because browsers require a user gesture.

**Theming (`styles.css`).** JS changes the look by toggling `body.rest`, which swaps `--neon` and `--neon2`; the one exception is the "Цвет" button, which sets a random `--time-color` on `#time` (it stays across phases and resets on reload). All color values live in `:root` (see `.claude/rules/ui.md` for the style rules). `--neon` and `--neon2` are declared with `@property` so the palette cross-fades between work and rest. Use these variables for new colored elements so they follow the phase.

**Game (`game.js`).** A Dino-style runner on a `<canvas>`, opened with the "Игра" button. It lives in an IIFE and never touches timer state; its own `requestAnimationFrame` loop runs only while the game is open, with `dt` capped so a hidden tab does not cause a jump. Canvas colors are read each frame from the CSS variables (`--neon`, `--neon2`, `--text`, `--bg`), so the game follows the phase. Jump sounds reuse `playClick` only if the timer has already created `audio`. The best score is kept in `localStorage` under `flea-best`. The runner is picked with the buttons in `#heroes` and stored under `flea-hero`; a character is a draw function in `HEROES`, and all of them share one hitbox.
