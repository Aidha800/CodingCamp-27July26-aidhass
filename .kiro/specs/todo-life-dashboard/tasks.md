# Implementation Plan: To-Do Life Dashboard

## Overview

Implement a self-contained, three-file (index.html / css/styles.css / js/app.js) productivity dashboard in Vanilla JS / ES6. No build tools, no dependencies at runtime. All state lives in `localStorage`. The five modules (StorageModule, GreetingModule, TimerModule, TaskModule, LinkModule) follow the Revealing Module Pattern inside a single IIFE in `app.js`. Tasks are ordered so that each step compiles on the previous one; nothing is left unconnected.

---

## Tasks

- [x] 1. Project scaffold — folder structure and empty files
  - Create the `css/` and `js/` directories under the project root.
  - Create three empty placeholder files: `index.html`, `css/styles.css`, `js/app.js`.
  - Confirm the directory tree matches the design spec exactly (no extra files).
  - _Requirements: 7.1_

- [x] 2. HTML document — full index.html skeleton
  - [x] 2.1 Write the complete `index.html` using the exact skeleton from the design document
    - Include `<!DOCTYPE html>`, `lang="en"`, charset, viewport meta, `<title>Life Dashboard</title>`.
    - Link `css/styles.css` in `<head>` and `js/app.js` just before `</body>`.
    - Add `#unsupported-msg` div with `hidden` attribute and the required static message text.
    - Add `<main id="app" class="app-grid">` containing all four `<section>` widgets.
    - Greeting widget: `#greeting-widget`, `#greeting-time`, `#greeting-date`, `#greeting-msg` with `aria-live="polite"`.
    - Timer widget: `#timer-widget`, `#timer-display` with `aria-live="polite" aria-atomic="true"`, buttons `#timer-start`, `#timer-stop`, `#timer-reset`.
    - Todo widget: `#todo-widget`, `#task-form` (novalidate), `#task-input` (maxlength=500), `#task-input-error` (role="alert"), `#task-list` (aria-label="Tasks"), `#task-save-error`.
    - Links widget: `#links-widget`, `#link-form` (novalidate), `#link-label-input` (maxlength=50), `#link-url-input` (type="url", maxlength=2048), `#link-form-error` (role="alert"), `#link-list`.
    - All `<label>` elements use `class="sr-only"` with matching `for`/`id` pairs.
    - _Requirements: 7.1, 7.2, 8.1_

- [x] 3. CSS — all 10 sections in styles.css
  - [x] 3.1 Section 1 — Design Tokens
    - Define all CSS custom properties on `:root`: colour palette (background, surface, accent, text-primary, text-muted, error-red), spacing scale (`--space-xs` through `--space-xl`), font sizes (`--fs-sm` 14px min, `--fs-base`, `--fs-lg`, `--fs-xl`, `--fs-display`), border-radius, transition duration, and shadow values.
    - All hard-coded values elsewhere in the file MUST reference these variables.
    - _Requirements: 9.4_
  - [x] 3.2 Section 2 — Reset
    - Universal `box-sizing: border-box`.
    - `margin: 0; padding: 0` on all block elements.
    - Strip default `button` browser appearance.
    - _Requirements: 9.4_
  - [x] 3.3 Section 3 — Layout
    - `.app-grid`: CSS Grid, `grid-template-columns: repeat(2, 1fr)` on ≥768 px, single column below.
    - `.widget`: card base (background, border-radius using token, padding, box-shadow using token).
    - _Requirements: 9.4_
  - [x] 3.4 Section 4 — Greeting
    - `.widget--greeting`: centred text layout.
    - `.greeting__time`: large monospace clock font (`var(--fs-display)`).
    - `.greeting__date`: muted secondary text (`var(--text-muted)`).
    - `.greeting__message`: greeting string styling.
    - _Requirements: 9.4_
  - [x] 3.5 Section 5 — Timer
    - `.widget--timer`: centred column flex.
    - `.timer__display`: large monospace countdown (`var(--fs-display)`).
    - `.timer__controls`: row flex with gap for three buttons.
    - _Requirements: 9.4_
  - [x] 3.6 Section 6 — To-Do
    - `.task-list`: unstyled list (no bullets, no padding).
    - `.task-list__item`: flex row — checkbox, description span, edit button, delete button.
    - `.task-list__item--complete .task-list__desc`: `text-decoration: line-through`.
    - Ensure strikethrough + colour BOTH applied for completed tasks (WCAG: colour not sole indicator).
    - _Requirements: 3.6, 3.7, 3.9, 9.4_
  - [x] 3.7 Section 7 — Links
    - `.link-list`: flex wrap with gap.
    - `.link-list__btn`: pill-shaped shortcut button.
    - Delete icon affordance inside each button.
    - _Requirements: 5.5, 9.4_
  - [x] 3.8 Section 8 — Forms
    - `.task-form`, `.link-form`: flex row inputs + submit button.
    - `.form-error`: red inline validation text; colour contrast ≥4.5:1 against background.
    - Input focus ring: 2 px solid accent, contrast ≥3:1 against background.
    - Clear focus ring on all interactive elements (`outline` not set to `none` without a replacement).
    - _Requirements: 9.4_
  - [x] 3.9 Section 9 — Utilities
    - `.sr-only`: visually-hidden class (`position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap`).
    - `.btn`, `.btn--primary`, `.btn--secondary`: shared styles with descriptive hover/focus states.
    - `.unsupported-msg`: centred full-page fallback with `display:flex; align-items:center; justify-content:center; min-height:100vh`.
    - _Requirements: 7.3, 8.3, 9.4_
  - [x] 3.10 Section 10 — Responsive
    - Single `@media (max-width: 767px)` block.
    - Grid switches to 1 column.
    - Timer controls stack vertically.
    - Form inputs go full-width.
    - _Requirements: 9.4_

- [x] 4. StorageModule — localStorage abstraction
  - [x] 4.1 Implement `StorageModule` using the Revealing Module Pattern in `js/app.js`
    - `read(key, fallback)`: wraps `localStorage.getItem` + `JSON.parse` in `try/catch`; on missing key returns `fallback`; on parse error calls `localStorage.removeItem(key)` and returns `fallback`.
    - `write(key, value)`: wraps `localStorage.setItem` + `JSON.stringify` in `try/catch`; returns `true` on success, `false` on any thrown error.
    - Constants: `TASKS_KEY = 'tdld_tasks'`, `LINKS_KEY = 'tdld_links'`.
    - No other module accesses `localStorage` directly.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4_
 

- [x] 5. GreetingModule — clock, date, and greeting message
  - [x] 5.1 Implement `GreetingModule` in `js/app.js`
    - `formatTime(date)`: returns `"HH:MM:SS"` zero-padded using `pad2`; returns `"--:--:--"` if `date` is null or `getTime()` is NaN.
    - `formatDate(date)`: returns `"Weekday, D Month YYYY"` using internal `WEEKDAYS` and `MONTHS` arrays; returns `"Date unavailable"` on invalid input.
    - `getGreeting(hour)`: maps integer 0–23 to one of the four greeting strings per the boundary table.
    - `tick()` (private): calls `new Date()`, writes formatted values to `#greeting-time`, `#greeting-date`, `#greeting-msg`.
    - `init()`: calls `tick()` immediately, then `setInterval(tick, 1000)`.
    - Guard: if any required DOM element is absent, log `console.error` and return without throwing.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_
  
- [x] 6. TimerModule — Pomodoro countdown
  - [x] 6.1 Implement `TimerModule` in `js/app.js`
    - `INITIAL_TIMER_STATE = { remaining: 1500, running: false }`.
    - `formatTimer(seconds)`: converts integer 0–1500 to `"MM:SS"` zero-padded.
    - `startTimer(state)`: returns `{ ...state, running: true }` if not already running; returns `state` unchanged if `running` is already `true`.
    - `stopTimer(state)`: returns `{ ...state, running: false }` if running; returns `state` unchanged if already stopped.
    - `resetTimer()`: returns a fresh copy of `INITIAL_TIMER_STATE`.
    - `tick(state)` (private): guard clause — if `!state.running` or `state.remaining <= 0` return state; decrement `remaining` by 1; if new remaining is 0, clear interval, call `playAlert()`, return `{ remaining: 0, running: false }`; otherwise return new state.
    - `playAlert()` (private): creates an `OscillatorNode` via `new AudioContext()`, plays a 440 Hz sine wave for 0.4 s, then stops and disconnects; whole block in `try/catch` for silent fallback.
    - `init()`: renders `formatTimer(1500)` to `#timer-display`; binds click handlers on `#timer-start`, `#timer-stop`, `#timer-reset`; each handler mutates the module-level `timerState` variable and calls `setInterval`/`clearInterval` as appropriate.
    - Guard: if any required DOM element is absent, log `console.error` and return.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_
  

- [x] 7. TaskModule — task CRUD, validation, and rendering
  - [x] 7.1 Implement `validateTaskDesc` and `createTask` helpers in `TaskModule`
    - `validateTaskDesc(desc)`: returns `desc.trim()` if non-empty and length ≤500 after trim; returns `null` otherwise.
    - `generateId()` (private): returns `"task_" + Date.now() + "_" + Math.random().toString(16).slice(2,6)`.
    - `createTask(desc)` (private): returns a new Task object `{ id, description: desc.trim(), completed: false, createdAt: Date.now() }`.
    - _Requirements: 3.1, 3.2, 3.10, 4.1_
  
  - [x] 7.3 Implement `addTask`, `updateTask`, `toggleTask`, `deleteTask` in `TaskModule`
    - `addTask(tasks, desc)`: calls `validateTaskDesc`; returns `null` on failure; returns `[...tasks, createTask(validDesc)]` on success.
    - `updateTask(tasks, id, desc)`: calls `validateTaskDesc`; returns `null` on failure; returns new array with matching task's `description` replaced.
    - `toggleTask(tasks, id)`: returns new array with matching task's `completed` flipped.
    - `deleteTask(tasks, id)`: returns `tasks.filter(t => t.id !== id)`.
    - None of these functions mutate the input array.
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1_
 
  - [x] 7.7 Implement `render` (private) and `init` for `TaskModule`
    - `render(tasks)` (private): clears `#task-list`, then for each task appends a `<li class="task-list__item [task-list__item--complete]">` containing a checkbox (`checked` = completed), a `<span class="task-list__desc">` with the description, an edit `<button>`, and a delete `<button>`. Wire inline click handlers for toggle, delete, and edit-mode switching.
    - Edit mode: replace the desc span with an `<input>` pre-populated with current description + confirm/cancel buttons; dismiss any other open edit field first (per Requirement 3.3).
    - Inline edit validation: show an inline `<p class="form-error" role="alert">` adjacent to the edit field on empty/whitespace confirm; hide it on successful confirm or cancel.
    - `init()`: calls `StorageModule.read(TASKS_KEY, [])`, stores result in private `tasks` array, calls `render(tasks)`, binds `#task-form` submit handler. Submit handler calls `addTask`, on success saves via `StorageModule.write` (shows `#task-save-error` if write returns `false`), re-renders; on failure shows `#task-input-error`. Clears `#task-input-error` on input focus.
    - All `StorageModule.write` calls after mutations: show `#task-save-error` if write returns `false`.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 8. LinkModule — quick-link CRUD, validation, and rendering
  - [x] 8.1 Implement `validateLink` and `createLink` helpers in `LinkModule`
    - `validateLink(label, url)`: trims both inputs; rejects if label is empty or length > 50; rejects if url is empty, length > 2048, or does not start with `http://` or `https://`; returns `{ label: trimmedLabel, url: trimmedUrl }` on success, `null` on failure.
    - `generateId()` (private): returns `"link_" + Date.now() + "_" + Math.random().toString(16).slice(2,6)`.
    - `createLink(label, url)` (private): returns `{ id, label, url, createdAt: Date.now() }`.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 6.1_
 
  - [x] 8.3 Implement `addLink`, `deleteLink`, `render` (private), and `init` for `LinkModule`
    - `addLink(links, label, url)`: calls `validateLink`; returns `null` on failure; returns `[...links, createLink(label, url)]` on success.
    - `deleteLink(links, id)`: returns `links.filter(l => l.id !== id)`.
    - `render(links)` (private): clears `#link-list`, then for each link appends a `<a href="…" target="_blank" rel="noopener noreferrer" class="link-list__btn">` containing the label text plus a delete `<button>` (stops propagation). Delete handler calls `deleteLink`, saves, re-renders.
    - `init()`: calls `StorageModule.read(LINKS_KEY, [])`, stores in private `links` array, calls `render(links)`, binds `#link-form` submit handler. On success saves and re-renders; on failure shows `#link-form-error`. Clears `#link-form-error` on input focus.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4_

- [x] 9. Bootstrap / init block — compatibility check and module wiring
  - [x] 9.1 Write the browser compatibility check at the top of `js/app.js`
    - Before any module definition, check `typeof localStorage === 'undefined' || typeof Symbol === 'undefined'`.
    - If check fails: set `document.getElementById('unsupported-msg').hidden = false` and `document.getElementById('app').hidden = true`; then `return` / halt (wrap entire remainder of file in an `else` block or early-return pattern).
    - _Requirements: 7.3, 8.2, 8.3_
  - [x] 9.2 Write the `DOMContentLoaded` init block
    - Inside the compatibility-safe branch, add a `DOMContentLoaded` listener that calls in order: `GreetingModule.init()`, `TimerModule.init()`, `TaskModule.init()`, `LinkModule.init()`.
    - Each call is wrapped in its own `try/catch` so one module failure does not block others.
    - _Requirements: 7.2, 9.1, 9.2_

- [x] 10. Final checkpoint — verify correctness and cross-browser readiness
  - Ensure the full application loads in a browser by opening `index.html` directly (no server needed).
  - Confirm no JavaScript console errors in Chrome and Firefox.
  - Confirm all four widgets render and are interactive.
  - Confirm tasks and links persist across page reload (add an item, reload, verify it appears).
  - Confirm the timer starts, counts down, and shows 00:00 after expiry.
  - Confirm `#unsupported-msg` appears when `localStorage` and `Symbol` are mocked as undefined.
  - If any test fails, return to the relevant task and fix before marking this checkpoint complete.
  - Ensure all tests pass, ask the user if questions arise.
  - _Requirements: 7.2, 8.1, 8.2, 8.3, 9.1_

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; they cover property-based and unit tests.
- All non-optional tasks MUST be implemented before this plan is considered complete.
- Each task references specific requirements for traceability.
- Property tests require `fast-check`; add it via `<script src="https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js"></script>` in a separate test HTML file during development — do not add it to `index.html`.
- Checkpoints ensure incremental validation; do not skip them.
- The timer is intentionally not persisted to `localStorage` — it always resets to 25:00 on load.
- `rel="noopener noreferrer"` is required on all Quick Links `<a>` elements (security + Requirement 5.5).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9", "3.10"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5.1", "6.1"] },
    { "id": 5, "tasks": ["7.1", "7.3", "8.1"] },
    { "id": 6, "tasks": ["7.7", "8.3"] },
    { "id": 7, "tasks": ["9.1", "9.2"] },
    { "id": 8, "tasks": ["10"] }
  ]
}
```
