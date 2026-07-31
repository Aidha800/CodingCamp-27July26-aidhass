# Design Document — To-Do Life Dashboard

## Overview

The To-Do Life Dashboard is a self-contained, single-page productivity application delivered as three files: `index.html`, `css/styles.css`, and `js/app.js`. It runs entirely in the browser with no build step, no framework, and no backend. All application state is persisted in `localStorage`. The four widgets — Greeting, Focus Timer, To-Do List, and Quick Links — are each implemented as independent Revealing Module Pattern modules inside `app.js`, coordinated by a thin initialisation block.

### Design Goals

- Zero dependencies: ES6 + DOM APIs only.
- Offline-capable: works when opened from `file://` or a static server.
- Resilient: every `localStorage` read/write is guarded; a corrupted store never crashes the app.
- Accessible: WCAG 2.1 AA colour contrast, keyboard-navigable, minimum 14 px body text.
- Maintainable: one module per widget, clear public APIs, no shared mutable globals.

---

## Architecture

### Module Dependency Diagram

```mermaid
graph TD
    HTML[index.html] --> CSS[css/styles.css]
    HTML --> JS[js/app.js]

    subgraph app.js
        INIT[init block] --> STORAGE[StorageModule]
        INIT --> GREETING[GreetingModule]
        INIT --> TIMER[TimerModule]
        INIT --> TASK[TaskModule]
        INIT --> LINK[LinkModule]

        TASK --> STORAGE
        LINK --> STORAGE
        GREETING --> DOM[DOM Utils]
        TIMER --> DOM
        TASK --> DOM
        LINK --> DOM
    end
```

### Runtime Flow

1. Browser parses `index.html`, loads `css/styles.css` and `js/app.js`.
2. `app.js` detects browser compatibility (ES6 + `localStorage`). If either is absent, it inserts an unsupported-browser message and halts.
3. The `init` block calls each module's `init()` method in order: `GreetingModule`, `TimerModule`, `TaskModule`, `LinkModule`.
4. `GreetingModule` starts a 1-second `setInterval` tick.
5. `TimerModule` registers button event listeners; no interval is started until the user presses Start.
6. `TaskModule` and `LinkModule` each read from `localStorage` via `StorageModule`, render saved data, then register event listeners.
7. All subsequent interactions are event-driven; no polling beyond the greeting clock.

---

## File / Folder Layout

```
project-root/
├── index.html          # Single HTML document
├── css/
│   └── styles.css      # All styling (design tokens → responsive)
└── js/
    └── app.js          # All application logic (five modules + init)
```

No other files, directories, or build artefacts are part of the project.

---

## HTML Structure

The full skeleton below lists every ID and class the JavaScript and CSS rely on.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Life Dashboard</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>

  <!-- Unsupported-browser fallback (hidden by default; shown by JS when needed) -->
  <div id="unsupported-msg" class="unsupported-msg" hidden>
    <p>Your browser does not support the features required by this app.
       Please upgrade to a modern browser (Chrome, Firefox, Edge, or Safari).</p>
  </div>

  <!-- Main application wrapper -->
  <main id="app" class="app-grid">

    <!-- Widget 1: Greeting -->
    <section id="greeting-widget" class="widget widget--greeting" aria-label="Greeting">
      <p id="greeting-time"  class="greeting__time">--:--:--</p>
      <p id="greeting-date"  class="greeting__date">Loading…</p>
      <p id="greeting-msg"   class="greeting__message" aria-live="polite"></p>
    </section>

    <!-- Widget 2: Focus Timer -->
    <section id="timer-widget" class="widget widget--timer" aria-label="Focus Timer">
      <h2 class="widget__title">Focus Timer</h2>
      <p  id="timer-display" class="timer__display" aria-live="polite" aria-atomic="true">25:00</p>
      <div class="timer__controls">
        <button id="timer-start"  class="btn btn--primary" type="button">Start</button>
        <button id="timer-stop"   class="btn btn--secondary" type="button">Stop</button>
        <button id="timer-reset"  class="btn btn--secondary" type="button">Reset</button>
      </div>
    </section>

    <!-- Widget 3: To-Do List -->
    <section id="todo-widget" class="widget widget--todo" aria-label="To-Do List">
      <h2 class="widget__title">To-Do List</h2>
      <form id="task-form" class="task-form" novalidate>
        <label for="task-input" class="sr-only">New task description</label>
        <input id="task-input"
               class="task-form__input"
               type="text"
               placeholder="Add a task…"
               maxlength="500"
               autocomplete="off" />
        <button type="submit" class="btn btn--primary">Add</button>
        <p id="task-input-error" class="form-error" role="alert" aria-live="assertive"></p>
      </form>
      <ul id="task-list" class="task-list" aria-label="Tasks"></ul>
      <p id="task-save-error" class="form-error form-error--save" role="alert" aria-live="assertive"></p>
    </section>

    <!-- Widget 4: Quick Links -->
    <section id="links-widget" class="widget widget--links" aria-label="Quick Links">
      <h2 class="widget__title">Quick Links</h2>
      <form id="link-form" class="link-form" novalidate>
        <label for="link-label-input" class="sr-only">Link label</label>
        <input id="link-label-input"
               class="link-form__input"
               type="text"
               placeholder="Label (1–50 chars)"
               maxlength="50"
               autocomplete="off" />
        <label for="link-url-input" class="sr-only">Link URL</label>
        <input id="link-url-input"
               class="link-form__input link-form__input--url"
               type="url"
               placeholder="https://…"
               maxlength="2048"
               autocomplete="off" />
        <button type="submit" class="btn btn--primary">Add</button>
        <p id="link-form-error" class="form-error" role="alert" aria-live="assertive"></p>
      </form>
      <div id="link-list" class="link-list" aria-label="Quick link buttons"></div>
    </section>

  </main>

  <script src="js/app.js"></script>
</body>
</html>
```

---

## Components and Interfaces

All five modules live inside a single IIFE in `app.js`. Each module uses the **Revealing Module Pattern**: private variables and helpers are declared with `const`/`let`; only the public API object is returned and assigned to a module-level variable.

```js
const ModuleName = (() => {
  // private state and helpers
  return { init, publicMethod, … };
})();
```

### StorageModule

Handles all `localStorage` reads and writes. All other modules call only these functions — they never access `localStorage` directly.

| Function | Signature | Description |
|---|---|---|
| `read` | `(key: string, fallback: any) → any` | Parses JSON from `localStorage[key]`. Returns `fallback` on missing key or parse error; clears the key on parse error. |
| `write` | `(key: string, value: any) → boolean` | Serialises `value` to JSON and writes to `localStorage[key]`. Returns `true` on success, `false` if the write throws (quota exceeded, etc.). |

### GreetingModule

Drives the clock, date, and greeting message.

| Function | Signature | Description |
|---|---|---|
| `init` | `() → void` | Renders immediately, then starts a 1-second interval. |
| `tick` | `() → void` | (private) Reads `new Date()`, calls formatters, writes to DOM. |
| `formatTime` | `(date: Date) → string` | Returns `"HH:MM:SS"` zero-padded. Returns `"--:--:--"` on invalid input. |
| `formatDate` | `(date: Date) → string` | Returns `"Weekday, DD Month YYYY"`. Returns `"Date unavailable"` on invalid input. |
| `getGreeting` | `(hour: number) → string` | Maps hour 0–23 to one of the four greeting strings. |

### TimerModule

Manages the Pomodoro countdown.

| Function | Signature | Description |
|---|---|---|
| `init` | `() → void` | Renders "25:00", binds Start/Stop/Reset buttons. |
| `startTimer` | `(state: TimerState) → TimerState` | Returns new state with `running: true`. No-op if already running. |
| `stopTimer` | `(state: TimerState) → TimerState` | Returns new state with `running: false`. No-op if not running. |
| `resetTimer` | `() → TimerState` | Returns canonical initial state `{remaining: 1500, running: false}`. |
| `tick` | `(state: TimerState) → TimerState` | (private) Decrements `remaining` by 1. Sets `running: false` when `remaining` reaches 0; triggers alert. |
| `formatTimer` | `(seconds: number) → string` | Converts seconds to `"MM:SS"` zero-padded. |
| `playAlert` | `() → void` | (private) Uses Web Audio API `OscillatorNode` to emit a short beep. Falls back silently if AudioContext is unavailable. |

### TaskModule

Manages task CRUD and renders the task list.

| Function | Signature | Description |
|---|---|---|
| `init` | `() → void` | Loads tasks from storage, renders list, binds form submit. |
| `addTask` | `(tasks: Task[], desc: string) → Task[] \| null` | Validates `desc`; returns new array with appended Task on success, `null` on validation failure. |
| `updateTask` | `(tasks: Task[], id: string, desc: string) → Task[] \| null` | Validates `desc`; returns new array with updated Task on success, `null` on validation failure. |
| `toggleTask` | `(tasks: Task[], id: string) → Task[]` | Returns new array with the identified Task's `completed` field flipped. |
| `deleteTask` | `(tasks: Task[], id: string) → Task[]` | Returns new array with the identified Task removed. |
| `validateTaskDesc` | `(desc: string) → string \| null` | Returns trimmed desc if valid (non-empty, ≤500 chars); returns `null` otherwise. |
| `render` | `(tasks: Task[]) → void` | (private) Clears and re-renders `#task-list` from the tasks array. |
| `generateId` | `() → string` | (private) Returns a collision-resistant string ID. |

### LinkModule

Manages quick-link CRUD and renders shortcut buttons.

| Function | Signature | Description |
|---|---|---|
| `init` | `() → void` | Loads links from storage, renders panel, binds form submit. |
| `addLink` | `(links: Link[], label: string, url: string) → Link[] \| null` | Validates inputs; returns new array with appended Link on success, `null` on validation failure. |
| `deleteLink` | `(links: Link[], id: string) → Link[]` | Returns new array with the identified Link removed. |
| `validateLink` | `(label: string, url: string) → {label, url} \| null` | Validates label (1–50 chars) and URL (http/https, ≤2048 chars). Returns trimmed values or `null`. |
| `render` | `(links: Link[]) → void` | (private) Clears and re-renders `#link-list`. |
| `generateId` | `() → string` | (private) Returns a collision-resistant string ID. |

---

## Data Models

### Task Object

```js
/**
 * @typedef {Object} Task
 * @property {string}  id          - Unique identifier (e.g. "task_1721987654321_4a2f")
 * @property {string}  description - Trimmed task text, 1–500 characters
 * @property {boolean} completed   - false = incomplete, true = complete
 * @property {number}  createdAt   - Unix timestamp (ms) when the task was added
 */
```

### Link Object

```js
/**
 * @typedef {Object} Link
 * @property {string} id        - Unique identifier (e.g. "link_1721987700000_9b3c")
 * @property {string} label     - Display label, 1–50 characters
 * @property {string} url       - Absolute URL beginning with http:// or https://, ≤2048 characters
 * @property {number} createdAt - Unix timestamp (ms) when the link was added
 */
```

### TimerState Object

```js
/**
 * @typedef {Object} TimerState
 * @property {number}  remaining - Seconds remaining in countdown, 0–1500
 * @property {boolean} running   - Whether the countdown interval is active
 */
const INITIAL_TIMER_STATE = { remaining: 1500, running: false };
```

`TimerState` is intentionally **not persisted** to `localStorage`; the timer always resets to 25:00 on page load.

### localStorage Schema

| Key | Value type | Written by | Read by |
|---|---|---|---|
| `tdld_tasks` | `JSON string → Task[]` | `TaskModule` via `StorageModule.write` | `TaskModule` via `StorageModule.read` |
| `tdld_links` | `JSON string → Link[]` | `LinkModule` via `StorageModule.write` | `LinkModule` via `StorageModule.read` |

Example stored values:

```json
// tdld_tasks
[
  { "id": "task_1721987654321_4a2f", "description": "Buy groceries", "completed": false, "createdAt": 1721987654321 },
  { "id": "task_1721987700000_9b3c", "description": "Read a chapter", "completed": true,  "createdAt": 1721987700000 }
]

// tdld_links
[
  { "id": "link_1721987800000_c1d2", "label": "GitHub", "url": "https://github.com", "createdAt": 1721987800000 }
]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

Before listing properties, redundant candidates are resolved:
- Requirements 1.3–1.6 (four greeting boundaries) collapse into one "correct greeting for any hour" property.
- Requirements 2.7 + 2.8 (start-while-running and stop-while-stopped) are both idempotence cases; they unify into one timer-idempotence property.
- Requirements 3.2, 3.5, 3.10 (whitespace rejection, edit whitespace rejection, length limit) are all input-validation invariants on the same validator function; they collapse into one unified input-validation property.
- Requirements 4.4 + 6.4 (corrupted localStorage) share the same recovery behaviour pattern; they are expressed as one general storage-recovery property (instantiated for both keys).

---

### Property 1: Time format correctness

*For any* `Date` object with a valid clock value, `GreetingModule.formatTime(date)` SHALL return a string of exactly the form `HH:MM:SS` where `HH` is the zero-padded 24-hour hour, `MM` is the zero-padded minute, and `SS` is the zero-padded second, each matching the values of the input date.

**Validates: Requirements 1.1**

---

### Property 2: Date format correctness

*For any* `Date` object with a valid clock value, `GreetingModule.formatDate(date)` SHALL return a string that contains the full English weekday name, the numeric day-of-month, the full English month name, and the four-digit year corresponding to the input date.

**Validates: Requirements 1.2**

---

### Property 3: Greeting boundary correctness

*For any* integer `hour` in the range [0, 23], `GreetingModule.getGreeting(hour)` SHALL return exactly:
- `"Good Morning"` when `hour` ∈ [5, 11],
- `"Good Afternoon"` when `hour` ∈ [12, 17],
- `"Good Evening"` when `hour` ∈ [18, 20],
- `"Good Night"` when `hour` ∈ [21, 23] or `hour` ∈ [0, 4].

No other return value is permissible.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer tick decrements by one

*For any* `TimerState` where `running` is `true` and `remaining` is in [1, 1500], `TimerModule.tick(state)` SHALL return a new `TimerState` where `remaining === state.remaining - 1` and `running` remains `true` (unless `remaining` drops to 0, in which case `running` becomes `false`).

**Validates: Requirements 2.2, 2.3, 2.6**

---

### Property 5: Timer display format correctness

*For any* integer `seconds` in the range [0, 1500], `TimerModule.formatTimer(seconds)` SHALL return a string of exactly the form `MM:SS` where `MM` is the zero-padded minute count and `SS` is the zero-padded remainder seconds.

**Validates: Requirements 2.3**

---

### Property 6: Stop preserves remaining time

*For any* `TimerState`, `TimerModule.stopTimer(state)` SHALL return a `TimerState` where `running` is `false` and `remaining` equals `state.remaining` exactly.

**Validates: Requirements 2.4, 2.8**

---

### Property 7: Reset always produces initial state

*For any* `TimerState` (running or stopped, any remaining value), `TimerModule.resetTimer()` SHALL return `{ remaining: 1500, running: false }`.

**Validates: Requirements 2.5**

---

### Property 8: Timer start/stop idempotence

*For any* `TimerState` where `running` is `true`, `TimerModule.startTimer(state)` SHALL return a state equal to `state` (no mutation). *For any* `TimerState` where `running` is `false`, `TimerModule.stopTimer(state)` SHALL return a state equal to `state` (no mutation).

**Validates: Requirements 2.7, 2.8**

---

### Property 9: Task addition grows list by one

*For any* task array and any string `desc` that passes `validateTaskDesc` (non-empty after trimming, ≤500 chars), `TaskModule.addTask(tasks, desc)` SHALL return an array of length `tasks.length + 1` whose last element has `description === desc.trim()` and `completed === false`.

**Validates: Requirements 3.1, 3.9**

---

### Property 10: Task input validation rejects invalid descriptions

*For any* string `desc` that is empty, consists entirely of whitespace, or exceeds 500 characters, `TaskModule.validateTaskDesc(desc)` SHALL return `null`, and `TaskModule.addTask(tasks, desc)` SHALL return `null` leaving the task array unchanged.

**Validates: Requirements 3.2, 3.5, 3.10**

---

### Property 11: Toggle task is an involution (round-trip)

*For any* task array containing a task with `id`, applying `TaskModule.toggleTask` twice SHALL return an array where the task's `completed` value equals its original value: `toggleTask(toggleTask(tasks, id), id)[i].completed === tasks[i].completed`.

**Validates: Requirements 3.6, 3.7**

---

### Property 12: Task deletion removes exactly one item

*For any* task array containing a task with `id`, `TaskModule.deleteTask(tasks, id)` SHALL return an array of length `tasks.length - 1` that contains no task with the given `id`.

**Validates: Requirements 3.8**

---

### Property 13: Task persistence round-trip

*For any* task array (including empty), `StorageModule.read('tdld_tasks', [])` after a `StorageModule.write('tdld_tasks', tasks)` call SHALL return an array deeply equal to `tasks`.

**Validates: Requirements 4.1, 4.2**

---

### Property 14: Corrupted storage recovers to empty array

*For any* non-JSON string written directly to `localStorage['tdld_tasks']` or `localStorage['tdld_links']`, `StorageModule.read(key, [])` SHALL return `[]` and SHALL clear the corrupted key from `localStorage`.

**Validates: Requirements 4.4, 6.4**

---

### Property 15: Link input validation rejects invalid inputs

*For any* combination of `label` and `url` where at least one of the following holds — `label` is empty, `url` is empty, `url` does not start with `http://` or `https://`, `label.length > 50`, `url.length > 2048` — `LinkModule.validateLink(label, url)` SHALL return `null` and `LinkModule.addLink(links, label, url)` SHALL return `null` leaving the link array unchanged.

**Validates: Requirements 5.2, 5.3, 5.4**

---

### Property 16: Link persistence round-trip

*For any* link array (including empty), `StorageModule.read('tdld_links', [])` after a `StorageModule.write('tdld_links', links)` call SHALL return an array deeply equal to `links`, preserving insertion order.

**Validates: Requirements 6.1, 6.2**

---

## Error Handling Strategy

### localStorage Failure

| Scenario | Detection | Response |
|---|---|---|
| `localStorage.setItem` throws (quota, security) | `try/catch` in `StorageModule.write` | Return `false`; calling module shows `#task-save-error` inline message |
| `JSON.parse` throws on read | `try/catch` in `StorageModule.read` | Clear the key; return the fallback value (usually `[]`) |
| `localStorage` API absent | Feature detection in compatibility check at startup | Show `#unsupported-msg`, halt init |

### Malformed JSON in Storage

`StorageModule.read` wraps `JSON.parse` in a `try/catch`. If parsing fails, it calls `localStorage.removeItem(key)` and returns the provided fallback. The app renders as if the store were empty; no error is shown to the user (per Requirements 4.4 and 6.4).

### Invalid User Input

All input validation is synchronous and returns before any state mutation. Error messages are written to the adjacent `role="alert"` paragraph so screen readers announce them immediately. Messages are cleared on the next successful submission or on input focus.

| Module | Error element | Cleared when |
|---|---|---|
| TaskModule (add) | `#task-input-error` | Successful add, or user focuses the input |
| TaskModule (edit) | Inline `<p>` inside the edit row | Edit confirmed successfully, or edit cancelled |
| TaskModule (save) | `#task-save-error` | Next successful save |
| LinkModule | `#link-form-error` | Successful add, or user focuses either input |

### Timer Edge Cases

| Scenario | Handling |
|---|---|
| `tick` called when `remaining === 0` | Guard clause: if `remaining <= 0`, stop interval and return without decrementing |
| `startTimer` called while running | `startTimer` is a no-op; the existing interval is not duplicated |
| `playAlert` with no AudioContext support | Wrapped in `try/catch`; silence is acceptable (visual "00:00" still shown) |
| Browser tab becomes inactive | `setInterval` may throttle; timer drift is acceptable per Requirement 2.2 (counts down "one second per real second" best-effort) |

### Missing DOM Elements

Each module's `init` checks that required DOM elements exist before proceeding. If a required element is missing (e.g., the HTML was edited), the module logs a `console.error` and returns without crashing the rest of the app.

### Unsupported Browser

The very first code in `app.js` checks:

```js
if (typeof localStorage === 'undefined' || typeof Symbol === 'undefined') {
  document.getElementById('unsupported-msg').hidden = false;
  document.getElementById('app').hidden = true;
  // halt — no further code executes
}
```

`Symbol` is used as a cheap ES6 proxy; its absence implies a pre-ES6 engine. `localStorage` absence covers private-browsing scenarios where the API throws on access.

---

## CSS Architecture

`css/styles.css` is organised into exactly 10 named sections, each opened with a block comment header:

```
/* ============================================================
   1. DESIGN TOKENS
   ============================================================ */
```

### Section Overview

| # | Section | Contents |
|---|---|---|
| 1 | **Design Tokens** | CSS custom properties (`:root`): colour palette, spacing scale, font sizes, border radius, transition durations, shadow values. All hard-coded values elsewhere in the file reference these variables. |
| 2 | **Reset** | Minimal normalisation: `box-sizing: border-box` universal; `margin: 0; padding: 0` on block elements; `button` base style removes default browser appearance. |
| 3 | **Layout** | `.app-grid`: CSS Grid, 2-column on ≥768 px, 1-column below. `.widget`: card base styles (background, border-radius, padding, box-shadow). |
| 4 | **Greeting** | `.widget--greeting`: centred text layout. `.greeting__time`: large monospace clock. `.greeting__date`: muted secondary text. `.greeting__message`: greeting string. |
| 5 | **Timer** | `.widget--timer`: centred column flex. `.timer__display`: large monospace countdown. `.timer__controls`: row flex with gap for the three buttons. |
| 6 | **To-Do** | `.task-list`: unstyled list. `.task-list__item`: flex row with checkbox, description, edit/delete buttons. `.task-list__item--complete .task-list__desc`: `text-decoration: line-through`. |
| 7 | **Links** | `.link-list`: flex wrap. `.link-list__btn`: shortcut button pill. `.link-list__btn .delete-icon`: small inline delete affordance. |
| 8 | **Forms** | `.task-form`, `.link-form`: flex row inputs + submit button. `.form-error`: red inline validation text (≥4.5:1 contrast). Input focus ring: 2 px solid accent (3:1 against background). |
| 9 | **Utilities** | `.sr-only`: visually-hidden but accessible to screen readers. `.btn`, `.btn--primary`, `.btn--secondary`: shared button styles. `.unsupported-msg`: centred full-page fallback. |
| 10 | **Responsive** | Single `@media (max-width: 767px)` block: grid switches to 1 column; timer controls stack vertically; form inputs go full-width. |

### Accessibility Compliance Notes

- All interactive elements have a visible focus indicator (minimum 3:1 contrast for the focus ring itself).
- Colour is never the sole means of conveying information (strikethrough + colour for completed tasks).
- Body text minimum 14 px; headings and display text proportionally larger.
- Button labels are descriptive or supplemented with `aria-label`.
- Error messages use `role="alert"` and `aria-live="assertive"` to be announced by screen readers.

---

## Key Algorithms (Pseudocode)

### Greeting Logic (`getGreeting`)

```
function getGreeting(hour):
  if hour >= 5 and hour <= 11:  return "Good Morning"
  if hour >= 12 and hour <= 17: return "Good Afternoon"
  if hour >= 18 and hour <= 20: return "Good Evening"
  return "Good Night"  // covers 21–23 and 0–4
```

### Clock Formatting (`formatTime`)

```
function formatTime(date):
  if date is null or invalid: return "--:--:--"
  h = pad2(date.getHours())
  m = pad2(date.getMinutes())
  s = pad2(date.getSeconds())
  return h + ":" + m + ":" + s

function pad2(n):
  return String(n).padStart(2, "0")
```

### Date Formatting (`formatDate`)

```
WEEKDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
MONTHS   = ["January","February","March","April","May","June",
            "July","August","September","October","November","December"]

function formatDate(date):
  if date is null or invalid: return "Date unavailable"
  return WEEKDAYS[date.getDay()] + ", " +
         date.getDate() + " " +
         MONTHS[date.getMonth()] + " " +
         date.getFullYear()
```

### Timer Tick (`tick`)

```
function tick(state):
  if not state.running: return state          // defensive guard
  if state.remaining <= 0: return state       // already done

  newRemaining = state.remaining - 1

  if newRemaining === 0:
    clearInterval(timerInterval)
    playAlert()
    return { remaining: 0, running: false }

  return { remaining: newRemaining, running: true }
```

### ID Generation (`generateId`)

```
function generateId(prefix):
  // Combines timestamp + 4 random hex chars for practical uniqueness
  // within a single-user, single-tab session
  ts   = Date.now().toString()
  rand = Math.random().toString(16).slice(2, 6)
  return prefix + "_" + ts + "_" + rand

// Examples:
//   generateId("task")  → "task_1721987654321_4a2f"
//   generateId("link")  → "link_1721987700000_9b3c"
```

### localStorage Read with Fallback (`StorageModule.read`)

```
function read(key, fallback):
  try:
    raw = localStorage.getItem(key)
    if raw is null: return fallback           // key absent
    return JSON.parse(raw)                   // may throw
  catch:
    localStorage.removeItem(key)             // clear corrupted data
    return fallback
```

### localStorage Write (`StorageModule.write`)

```
function write(key, value):
  try:
    localStorage.setItem(key, JSON.stringify(value))
    return true
  catch:
    return false   // quota exceeded or security error
```

---

## Testing Strategy

### Dual Testing Approach

Unit tests cover specific examples, edge cases, and error conditions. Property-based tests verify universal invariants across a wide range of generated inputs. Both are necessary; neither alone is sufficient.

### Property-Based Testing

The app's pure logic functions (formatters, validators, pure state transformers) are well-suited for property-based testing. The recommended library for browser-native vanilla JS is **[fast-check](https://github.com/dubzzz/fast-check)** (MIT licence), runnable via a minimal Node.js test harness or in-browser with a `<script>` tag during development.

Each property test MUST:
- Run a minimum of **100 iterations** to expose edge cases through random input generation.
- Be tagged with a comment identifying the design property it validates, using the format:

  ```js
  // Feature: todo-life-dashboard, Property 3: Greeting boundary correctness
  ```

**Properties mapped to test targets:**

| Property | Target function(s) | fast-check arbitraries |
|---|---|---|
| P1 — Time format | `GreetingModule.formatTime` | `fc.date()` |
| P2 — Date format | `GreetingModule.formatDate` | `fc.date()` |
| P3 — Greeting boundaries | `GreetingModule.getGreeting` | `fc.integer({min:0, max:23})` |
| P4 — Timer tick decrements | `TimerModule.tick` | `fc.record({remaining: fc.integer({min:1,max:1500}), running: fc.constant(true)})` |
| P5 — Timer display format | `TimerModule.formatTimer` | `fc.integer({min:0, max:1500})` |
| P6 — Stop preserves remaining | `TimerModule.stopTimer` | `fc.record({remaining: fc.integer({min:0,max:1500}), running: fc.boolean()})` |
| P7 — Reset → initial state | `TimerModule.resetTimer` | `fc.record({remaining: fc.integer({min:0,max:1500}), running: fc.boolean()})` |
| P8 — Timer idempotence | `TimerModule.startTimer` / `stopTimer` | Running and stopped states |
| P9 — Add task grows list | `TaskModule.addTask` | `fc.array(taskArb)`, `fc.string({minLength:1, maxLength:500}).filter(s=>s.trim().length>0)` |
| P10 — Task validation rejects | `TaskModule.validateTaskDesc` | `fc.oneof(fc.constant(''), fc.string().map(s=>s.replace(/\S/g,' ')), fc.string({minLength:501}))` |
| P11 — Toggle involution | `TaskModule.toggleTask` | `fc.array(taskArb, {minLength:1})`, pick random index |
| P12 — Delete removes one | `TaskModule.deleteTask` | `fc.array(taskArb, {minLength:1})`, pick random id |
| P13 — Task storage round-trip | `StorageModule.write` / `read` | `fc.array(taskArb)` |
| P14 — Corrupted storage recovery | `StorageModule.read` | `fc.string().filter(s => { try{JSON.parse(s)} catch{return true;} return false; })` |
| P15 — Link validation rejects | `LinkModule.validateLink` | Invalid label/URL combinations |
| P16 — Link storage round-trip | `StorageModule.write` / `read` | `fc.array(linkArb)` |

### Unit Tests

Unit tests cover:
- Specific boundary values (hour 5, 12, 18, 21, 0, 4 for greeting).
- Timer edge: `tick` when `remaining === 1` (should reach 0 and stop).
- Empty task list load (no `localStorage` key present).
- `localStorage` write failure (mock `setItem` to throw, verify error shown).
- Unsupported-browser detection (mock `localStorage` as `undefined`).
- Link opens in new tab (`target="_blank"` and `rel="noopener noreferrer"` present on rendered `<a>`).

### Integration / Smoke Tests

- Open `index.html` in each target browser; confirm no console errors (Requirement 8.1).
- Confirm all four widgets render within 2 seconds (Requirement 9.1).
- Confirm timer starts, counts down visually, stops at 00:00, and plays a beep (Requirements 2.2, 2.6).
- Confirm tasks and links persist across a page reload (Requirements 4.1, 6.1).
- Manual WCAG audit: run axe DevTools or Lighthouse accessibility audit; fix all critical and serious violations.
