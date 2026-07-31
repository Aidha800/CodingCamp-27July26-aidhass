/**
 * To-Do Life Dashboard — js/app.js
 *
 * All five modules (StorageModule, GreetingModule, TimerModule,
 * TaskModule, LinkModule) live inside this single IIFE.
 * Each module follows the Revealing Module Pattern.
 */
(function () {
  'use strict';

  /* ============================================================
     Browser compatibility check
     Requires: localStorage, Symbol (ES6).
     Shows #unsupported-msg and hides #app for unsupported browsers.
  ============================================================ */
  if (typeof localStorage === 'undefined' || typeof Symbol === 'undefined') {
    document.getElementById('unsupported-msg').hidden = false;
    document.getElementById('app').hidden = true;
    return; // halt — no further code executes
  }

  /* ============================================================
     StorageModule — localStorage abstraction
     All other modules call only StorageModule.read / StorageModule.write.
     No other module accesses localStorage directly.
  ============================================================ */
  const StorageModule = (() => {
    // Storage keys — single source of truth for all modules
    const TASKS_KEY = 'tdld_tasks';
    const LINKS_KEY = 'tdld_links';

    /**
     * read(key, fallback)
     *
     * Fetches and JSON-parses the value stored under `key`.
     *  - Returns `fallback` when the key does not exist (getItem returns null).
     *  - Returns `fallback` and clears the corrupted key when JSON.parse throws.
     *
     * Satisfies Requirements 4.1, 4.2, 4.3, 4.4, 6.2, 6.3, 6.4.
     *
     * @param {string} key      - localStorage key to read.
     * @param {*}      fallback - Value returned when key is absent or data is corrupt.
     * @returns {*} Parsed value or fallback.
     */
    function read(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) {
          return fallback; // key absent — return fallback without touching storage
        }
        return JSON.parse(raw); // may throw on malformed JSON
      } catch (_err) {
        // Corrupted data: clear the key so subsequent reads get a clean slate
        localStorage.removeItem(key);
        return fallback;
      }
    }

    /**
     * write(key, value)
     *
     * JSON-serialises `value` and stores it under `key`.
     * Returns true on success, false if the write throws (e.g. quota exceeded,
     * SecurityError in certain private-browsing environments).
     *
     * Satisfies Requirements 4.1, 4.5, 6.1, 6.3.
     *
     * @param {string} key   - localStorage key to write.
     * @param {*}      value - Serialisable value to store.
     * @returns {boolean} true on success, false on failure.
     */
    function write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (_err) {
        return false; // quota exceeded or security error
      }
    }

    // Public API
    return {
      TASKS_KEY,
      LINKS_KEY,
      read,
      write,
    };
  })();

  /* ============================================================
     GreetingModule — real-time clock, date, and greeting message
     Drives #greeting-time, #greeting-date, and #greeting-msg.
     Satisfies Requirements 1.1–1.8.
  ============================================================ */
  const GreetingModule = (() => {
    // ── Private constants ────────────────────────────────────────
    const WEEKDAYS = [
      'Sunday', 'Monday', 'Tuesday', 'Wednesday',
      'Thursday', 'Friday', 'Saturday'
    ];
    const MONTHS = [
      'January', 'February', 'March', 'April',
      'May', 'June', 'July', 'August',
      'September', 'October', 'November', 'December'
    ];

    // ── Private helpers ──────────────────────────────────────────

    /**
     * pad2(n) — zero-pads a number to at least 2 digits.
     * @param {number} n
     * @returns {string}
     */
    function pad2(n) {
      return String(n).padStart(2, '0');
    }

    // ── Public API ───────────────────────────────────────────────

    /**
     * formatTime(date)
     *
     * Returns the time portion of a Date as "HH:MM:SS" (24-hour, zero-padded).
     * Returns "--:--:--" when `date` is null or its timestamp is NaN.
     *
     * Satisfies Requirements 1.1, 1.8.
     *
     * @param {Date|null} date
     * @returns {string}
     */
    function formatTime(date) {
      if (date === null || date === undefined) return '--:--:--';
      if (isNaN(date.getTime())) return '--:--:--';
      return pad2(date.getHours()) + ':' +
             pad2(date.getMinutes()) + ':' +
             pad2(date.getSeconds());
    }

    /**
     * formatDate(date)
     *
     * Returns the date portion as "Weekday, D Month YYYY"
     * (e.g. "Monday, 27 July 2026").
     * Returns "Date unavailable" when `date` is null or invalid.
     *
     * Satisfies Requirements 1.2, 1.8.
     *
     * @param {Date|null} date
     * @returns {string}
     */
    function formatDate(date) {
      if (date === null || date === undefined) return 'Date unavailable';
      if (isNaN(date.getTime())) return 'Date unavailable';
      return WEEKDAYS[date.getDay()] + ', ' +
             date.getDate() + ' ' +
             MONTHS[date.getMonth()] + ' ' +
             date.getFullYear();
    }

    /**
     * getGreeting(hour)
     *
     * Maps an integer hour in [0, 23] to one of the four greeting strings.
     *
     *   [5, 11]        → "Good Morning"
     *   [12, 17]       → "Good Afternoon"
     *   [18, 20]       → "Good Evening"
     *   [0, 4] | [21, 23] → "Good Night"
     *
     * Satisfies Requirements 1.3, 1.4, 1.5, 1.6, 1.7.
     *
     * @param {number} hour - Integer 0–23.
     * @returns {string}
     */
    function getGreeting(hour) {
      if (hour >= 5  && hour <= 11) return 'Good Morning';
      if (hour >= 12 && hour <= 17) return 'Good Afternoon';
      if (hour >= 18 && hour <= 20) return 'Good Evening';
      return 'Good Night'; // covers 21–23 and 0–4
    }

    // ── Private tick ─────────────────────────────────────────────

    /**
     * tick() — reads the current time and updates the three DOM elements.
     * Called once immediately by init(), then every 1 000 ms.
     * (private — not returned in the public API)
     */
    function tick() {
      const now = new Date();
      document.getElementById('greeting-time').textContent = formatTime(now);
      document.getElementById('greeting-date').textContent = formatDate(now);
      document.getElementById('greeting-msg').textContent  = getGreeting(now.getHours());
    }

    // ── Public init ──────────────────────────────────────────────

    /**
     * init()
     *
     * Verifies that the three required DOM elements exist, then calls
     * tick() immediately and schedules a 1-second interval.
     * Logs console.error and returns early (no throw) if any element
     * is absent.
     *
     * Satisfies Requirement 1.1 (≤1 s drift), 1.7 (boundary update ≤1 s).
     */
    function init() {
      const timeEl = document.getElementById('greeting-time');
      const dateEl = document.getElementById('greeting-date');
      const msgEl  = document.getElementById('greeting-msg');

      if (!timeEl || !dateEl || !msgEl) {
        console.error(
          'GreetingModule.init: required DOM elements are missing ' +
          '(#greeting-time, #greeting-date, #greeting-msg).'
        );
        return;
      }

      tick(); // render immediately so there is no blank flash on load
      setInterval(tick, 1000);
    }

    // Expose public API; tick and pad2 remain private
    return {
      formatTime,
      formatDate,
      getGreeting,
      init,
    };
  })();

  /* ============================================================
     TimerModule — Pomodoro-style 25-minute countdown timer
     Drives #timer-display and responds to #timer-start, #timer-stop,
     #timer-reset button clicks.
     Satisfies Requirements 2.1–2.9.
  ============================================================ */
  const TimerModule = (() => {
    // ── Private constants ────────────────────────────────────────

    /** Canonical initial state: 25 minutes, not running. */
    const INITIAL_TIMER_STATE = { remaining: 1500, running: false };

    // ── Private state ────────────────────────────────────────────

    /** Module-level timer state (mutable). */
    let timerState = { ...INITIAL_TIMER_STATE };

    /** setInterval handle; null when no interval is active. */
    let timerInterval = null;

    // ── Private helpers ──────────────────────────────────────────

    /**
     * pad2(n) — zero-pads a number to at least 2 digits.
     * @param {number} n
     * @returns {string}
     */
    function pad2(n) {
      return String(n).padStart(2, '0');
    }

    /**
     * playAlert() — plays a short 440 Hz beep via the Web Audio API.
     * Wrapped in try/catch so it fails silently if AudioContext is
     * unavailable (e.g. in a sandboxed environment or older browser).
     *
     * Satisfies Requirement 2.6 (audible alert when countdown reaches 0).
     */
    function playAlert() {
      try {
        const ctx  = new AudioContext();
        const osc  = ctx.createOscillator();
        osc.type      = 'sine';
        osc.frequency.value = 440; // Hz
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4); // play for 0.4 seconds
        osc.onended = function () {
          osc.disconnect();
        };
      } catch (_err) {
        // Silent fallback — visual "00:00" is still shown
      }
    }

    /**
     * tick(state) — advances the countdown by one second.
     *
     * Guard clauses:
     *  - If not running, returns state unchanged.
     *  - If remaining ≤ 0, returns state unchanged (already at zero).
     * When remaining hits 0: clears the interval, calls playAlert(),
     * and returns { remaining: 0, running: false }.
     * Otherwise returns a new state with remaining decremented by 1.
     *
     * Satisfies Requirements 2.2, 2.3, 2.6.
     *
     * @param {Object} state - Current TimerState { remaining, running }.
     * @returns {Object} New TimerState.
     */
    function tick(state) {
      if (!state.running)        return state; // guard: not running
      if (state.remaining <= 0)  return state; // guard: already at zero

      const newRemaining = state.remaining - 1;

      if (newRemaining === 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        playAlert();
        return { remaining: 0, running: false };
      }

      return { remaining: newRemaining, running: true };
    }

    // ── Public pure functions ─────────────────────────────────────

    /**
     * formatTimer(seconds)
     *
     * Converts an integer number of seconds (0–1500) to a "MM:SS"
     * zero-padded string.
     * e.g. 1500 → "25:00", 90 → "01:30", 0 → "00:00".
     *
     * Satisfies Requirement 2.3.
     *
     * @param {number} seconds - Integer in [0, 1500].
     * @returns {string} "MM:SS" zero-padded.
     */
    function formatTimer(seconds) {
      const minutes = Math.floor(seconds / 60);
      const secs    = seconds % 60;
      return pad2(minutes) + ':' + pad2(secs);
    }

    /**
     * startTimer(state)
     *
     * Returns a new state with running: true.
     * Returns state unchanged (same reference) if already running.
     *
     * Satisfies Requirements 2.2, 2.7, 2.9.
     *
     * @param {Object} state - Current TimerState.
     * @returns {Object} New or unchanged TimerState.
     */
    function startTimer(state) {
      if (state.running) return state; // already running — no-op
      return { ...state, running: true };
    }

    /**
     * stopTimer(state)
     *
     * Returns a new state with running: false.
     * Returns state unchanged (same reference) if already stopped.
     *
     * Satisfies Requirements 2.4, 2.8.
     *
     * @param {Object} state - Current TimerState.
     * @returns {Object} New or unchanged TimerState.
     */
    function stopTimer(state) {
      if (!state.running) return state; // already stopped — no-op
      return { ...state, running: false };
    }

    /**
     * resetTimer()
     *
     * Returns a fresh copy of INITIAL_TIMER_STATE.
     * Always returns { remaining: 1500, running: false }.
     *
     * Satisfies Requirement 2.5.
     *
     * @returns {Object} Fresh initial TimerState.
     */
    function resetTimer() {
      return { ...INITIAL_TIMER_STATE };
    }

    // ── Public init ───────────────────────────────────────────────

    /**
     * init()
     *
     * 1. Verifies that all required DOM elements are present;
     *    logs console.error and returns early if any are missing.
     * 2. Renders the initial "25:00" display.
     * 3. Binds click handlers on Start, Stop, and Reset buttons.
     *
     * Satisfies Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9.
     */
    function init() {
      const displayEl = document.getElementById('timer-display');
      const startBtn  = document.getElementById('timer-start');
      const stopBtn   = document.getElementById('timer-stop');
      const resetBtn  = document.getElementById('timer-reset');

      if (!displayEl || !startBtn || !stopBtn || !resetBtn) {
        console.error(
          'TimerModule.init: required DOM elements are missing ' +
          '(#timer-display, #timer-start, #timer-stop, #timer-reset).'
        );
        return;
      }

      // ── Initial render ──────────────────────────────────────────
      displayEl.textContent = formatTimer(timerState.remaining); // "25:00"

      // ── Start handler ────────────────────────────────────────────
      // Calls startTimer; if state changed (was not running), begins
      // a 1-second interval that ticks the countdown and refreshes
      // the display.
      startBtn.addEventListener('click', function () {
        const newState = startTimer(timerState);
        if (newState === timerState) return; // already running — no-op (Req 2.7)

        timerState = newState;

        timerInterval = setInterval(function () {
          timerState = tick(timerState);
          displayEl.textContent = formatTimer(timerState.remaining);
        }, 1000);
      });

      // ── Stop handler ─────────────────────────────────────────────
      // Calls stopTimer; always clears the interval and updates state.
      stopBtn.addEventListener('click', function () {
        timerState = stopTimer(timerState);
        clearInterval(timerInterval);
        timerInterval = null;
        // Display is not changed — retained remaining time shown (Req 2.4)
      });

      // ── Reset handler ────────────────────────────────────────────
      // Clears any active interval, resets state, and refreshes display.
      resetBtn.addEventListener('click', function () {
        clearInterval(timerInterval);
        timerInterval = null;
        timerState = resetTimer();
        displayEl.textContent = formatTimer(timerState.remaining); // "25:00"
      });
    }

    // Expose public API; tick, playAlert, pad2, timerState, and
    // timerInterval remain private.
    return {
      formatTimer,
      startTimer,
      stopTimer,
      resetTimer,
      init,
    };
  })();

  /* ============================================================
     TaskModule — task CRUD, validation, and rendering
     Drives #task-list and responds to #task-form submission.
     Satisfies Requirements 3.1–3.10, 4.1–4.5.
  ============================================================ */
  const TaskModule = (() => {
    // ── Private state ─────────────────────────────────────────────

    /** Module-level tasks array (mutable). */
    let tasks = [];

    // ── Private helpers ───────────────────────────────────────────

    /**
     * generateId() — returns a collision-resistant unique task ID.
     * Combines a millisecond timestamp with 4 random hex characters.
     * e.g. "task_1721987654321_4a2f"
     *
     * @returns {string}
     */
    const generateId = () =>
      'task_' + Date.now() + '_' + Math.random().toString(16).slice(2, 6);

    /**
     * createTask(desc) — builds a new Task object.
     * Assumes `desc` has already been validated and will be trimmed here
     * for safety.
     *
     * @param {string} desc - Validated, non-empty task description.
     * @returns {Object} Task { id, description, completed, createdAt }
     */
    const createTask = (desc) => ({
      id: generateId(),
      description: desc.trim(),
      completed: false,
      createdAt: Date.now(),
    });

    // ── Public validator ──────────────────────────────────────────

    /**
     * validateTaskDesc(desc)
     *
     * Returns the trimmed description when it is non-empty and ≤500 chars.
     * Returns null otherwise (empty, whitespace-only, or too long).
     *
     * Satisfies Requirements 3.2, 3.5, 3.10.
     *
     * @param {string} desc
     * @returns {string|null}
     */
    const validateTaskDesc = (desc) => {
      const trimmed = (desc || '').trim();
      return (trimmed.length > 0 && trimmed.length <= 500) ? trimmed : null;
    };

    // ── Public CRUD functions ─────────────────────────────────────

    /**
     * addTask(tasks, desc)
     *
     * Validates `desc`; on failure returns null.
     * On success returns a new array with a freshly created Task appended.
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 3.1, 3.2, 3.10, 4.1.
     *
     * @param {Object[]} tasks - Current task array.
     * @param {string}   desc  - User-supplied description.
     * @returns {Object[]|null}
     */
    const addTask = (tasks, desc) => {
      const validDesc = validateTaskDesc(desc);
      if (validDesc === null) return null;
      return [...tasks, createTask(validDesc)];
    };

    /**
     * updateTask(tasks, id, desc)
     *
     * Validates `desc`; on failure returns null.
     * On success returns a new array where the matching task's description
     * is replaced with the trimmed value. All other tasks are unchanged.
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 3.3, 3.4, 3.5, 4.1.
     *
     * @param {Object[]} tasks - Current task array.
     * @param {string}   id    - ID of the task to update.
     * @param {string}   desc  - New description.
     * @returns {Object[]|null}
     */
    const updateTask = (tasks, id, desc) => {
      const validDesc = validateTaskDesc(desc);
      if (validDesc === null) return null;
      return tasks.map((t) =>
        t.id === id ? { ...t, description: validDesc } : t
      );
    };

    /**
     * toggleTask(tasks, id)
     *
     * Returns a new array where the matching task's `completed` field
     * is flipped (true → false, false → true).
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 3.6, 3.7, 4.1.
     *
     * @param {Object[]} tasks - Current task array.
     * @param {string}   id    - ID of the task to toggle.
     * @returns {Object[]}
     */
    const toggleTask = (tasks, id) =>
      tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );

    /**
     * deleteTask(tasks, id)
     *
     * Returns a new array with the matching task removed.
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 3.8, 4.1.
     *
     * @param {Object[]} tasks - Current task array.
     * @param {string}   id    - ID of the task to delete.
     * @returns {Object[]}
     */
    const deleteTask = (tasks, id) => tasks.filter((t) => t.id !== id);

    // ── Private render ────────────────────────────────────────────

    /**
     * render(taskArr)
     *
     * Clears #task-list and re-populates it from `taskArr`.
     * For each task renders:
     *   <li class="task-list__item [task-list__item--complete]">
     *     <input type="checkbox">
     *     <span class="task-list__desc">…</span>
     *     <button aria-label="Edit task">Edit</button>
     *     <button aria-label="Delete task">Delete</button>
     *   </li>
     *
     * Inline edit mode (triggered by the Edit button):
     *   - Calls render(tasks) first to dismiss any open edit field.
     *   - Replaces the span with an <input> pre-populated with the
     *     current description.
     *   - Adds Confirm and Cancel buttons plus a <p class="form-error">.
     *   - Confirm: calls updateTask; on success saves and re-renders;
     *     on failure shows the error paragraph.
     *   - Cancel: calls render(tasks) to restore.
     *
     * All user-supplied text is set via .textContent (not innerHTML)
     * to prevent XSS.
     *
     * Satisfies Requirements 3.1–3.9, 4.1–4.5.
     *
     * @param {Object[]} taskArr - Array of Task objects to render.
     */
    const render = (taskArr) => {
      const listEl = document.getElementById('task-list');
      const saveErrEl = document.getElementById('task-save-error');

      if (!listEl) return; // guard: DOM not ready

      // Clear the list
      listEl.innerHTML = '';

      taskArr.forEach((task) => {
        // ── <li> ──────────────────────────────────────────────────
        const li = document.createElement('li');
        li.className = 'task-list__item' +
          (task.completed ? ' task-list__item--complete' : '');

        // ── Checkbox ──────────────────────────────────────────────
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.completed;
        checkbox.setAttribute('aria-label', 'Mark task complete: ' + task.description);
        checkbox.addEventListener('change', () => {
          tasks = toggleTask(tasks, task.id);
          const ok = StorageModule.write(StorageModule.TASKS_KEY, tasks);
          if (!ok && saveErrEl) {
            saveErrEl.textContent = 'Could not save — storage write failed.';
          } else if (saveErrEl) {
            saveErrEl.textContent = '';
          }
          render(tasks);
        });

        // ── Description span ──────────────────────────────────────
        const descSpan = document.createElement('span');
        descSpan.className = 'task-list__desc';
        descSpan.textContent = task.description;

        // ── Edit button ───────────────────────────────────────────
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn--secondary';
        editBtn.setAttribute('aria-label', 'Edit task: ' + task.description);
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => {
          // Dismiss any other open edit field by re-rendering (Req 3.3)
          render(tasks);

          // Re-query the li after re-render — find it by task id
          const freshLi = listEl.querySelector(
            '[data-task-id="' + task.id + '"]'
          );
          if (!freshLi) return;

          // Build edit controls inside the freshly rendered li
          const freshDesc = freshLi.querySelector('.task-list__desc');
          const freshEdit = freshLi.querySelector('.task-list__edit-btn');

          // ── Edit input ─────────────────────────────────────────
          const editInput = document.createElement('input');
          editInput.type = 'text';
          editInput.className = 'task-list__edit-input';
          editInput.maxLength = 500;
          editInput.setAttribute('aria-label', 'Edit description');
          editInput.value = task.description;

          // ── Inline error paragraph ─────────────────────────────
          const inlineErr = document.createElement('p');
          inlineErr.className = 'form-error';
          inlineErr.setAttribute('role', 'alert');
          inlineErr.textContent = '';

          // ── Confirm button ────────────────────────────────────
          const confirmBtn = document.createElement('button');
          confirmBtn.type = 'button';
          confirmBtn.className = 'btn btn--primary';
          confirmBtn.setAttribute('aria-label', 'Confirm edit');
          confirmBtn.textContent = 'Confirm';
          confirmBtn.addEventListener('click', () => {
            const result = updateTask(tasks, task.id, editInput.value);
            if (result === null) {
              // Validation failed — show inline error (Req 3.5)
              inlineErr.textContent = 'Description must be 1–500 characters.';
              editInput.focus();
            } else {
              tasks = result;
              const ok = StorageModule.write(StorageModule.TASKS_KEY, tasks);
              if (!ok && saveErrEl) {
                saveErrEl.textContent = 'Could not save — storage write failed.';
              } else if (saveErrEl) {
                saveErrEl.textContent = '';
              }
              render(tasks);
            }
          });

          // ── Cancel button ──────────────────────────────────────
          const cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'btn btn--secondary';
          cancelBtn.setAttribute('aria-label', 'Cancel edit');
          cancelBtn.textContent = 'Cancel';
          cancelBtn.addEventListener('click', () => {
            render(tasks); // restore original view
          });

          // Replace the desc span with the edit input
          freshLi.replaceChild(editInput, freshDesc);
          // Insert error, confirm, and cancel after editInput
          freshLi.insertBefore(inlineErr, freshEdit);
          freshLi.insertBefore(confirmBtn, freshEdit);
          freshLi.insertBefore(cancelBtn, freshEdit);
          // Remove the edit button itself
          freshLi.removeChild(freshEdit);

          editInput.focus();
        });

        // ── Delete button ─────────────────────────────────────────
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn btn--secondary';
        deleteBtn.setAttribute('aria-label', 'Delete task: ' + task.description);
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => {
          tasks = deleteTask(tasks, task.id);
          const ok = StorageModule.write(StorageModule.TASKS_KEY, tasks);
          if (!ok && saveErrEl) {
            saveErrEl.textContent = 'Could not save — storage write failed.';
          } else if (saveErrEl) {
            saveErrEl.textContent = '';
          }
          render(tasks);
        });

        // ── Assemble li ───────────────────────────────────────────
        // Store the task id on the element for post-render lookup
        li.setAttribute('data-task-id', task.id);
        li.appendChild(checkbox);
        li.appendChild(descSpan);
        // Mark the edit button so render() can find it after re-render
        editBtn.classList.add('task-list__edit-btn');
        li.appendChild(editBtn);
        li.appendChild(deleteBtn);

        listEl.appendChild(li);
      });
    };

    // ── Public init ───────────────────────────────────────────────

    /**
     * init()
     *
     * 1. Guards that all required DOM elements are present.
     * 2. Loads the task array from localStorage via StorageModule.
     * 3. Renders the list.
     * 4. Binds the #task-form submit handler:
     *    - Calls addTask; on success saves, clears the input, and re-renders.
     *    - On failure shows #task-input-error.
     * 5. Binds focus on #task-input to clear #task-input-error (Req 3.2).
     *
     * Satisfies Requirements 3.1, 3.2, 3.9, 3.10, 4.1, 4.2, 4.3, 4.4, 4.5.
     */
    function init() {
      const form        = document.getElementById('task-form');
      const input       = document.getElementById('task-input');
      const inputErrEl  = document.getElementById('task-input-error');
      const listEl      = document.getElementById('task-list');
      const saveErrEl   = document.getElementById('task-save-error');

      if (!form || !input || !inputErrEl || !listEl || !saveErrEl) {
        console.error(
          'TaskModule.init: required DOM elements are missing ' +
          '(#task-form, #task-input, #task-input-error, #task-list, #task-save-error).'
        );
        return;
      }

      // ── Load persisted tasks ──────────────────────────────────
      tasks = StorageModule.read(StorageModule.TASKS_KEY, []);

      // ── Initial render ─────────────────────────────────────────
      render(tasks);

      // ── Form submit handler ────────────────────────────────────
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const desc = input.value;
        const result = addTask(tasks, desc);

        if (result === null) {
          // Validation failure (Req 3.2, 3.10)
          inputErrEl.textContent = desc.trim().length === 0
            ? 'Task description cannot be empty.'
            : 'Task description must be 500 characters or fewer.';
        } else {
          tasks = result;
          const ok = StorageModule.write(StorageModule.TASKS_KEY, tasks);
          if (!ok) {
            saveErrEl.textContent = 'Could not save — storage write failed.';
          } else {
            saveErrEl.textContent = '';
          }
          input.value = '';
          inputErrEl.textContent = '';
          render(tasks);
        }
      });

      // ── Clear input error on focus (Req 3.2) ──────────────────
      input.addEventListener('focus', () => {
        inputErrEl.textContent = '';
      });
    }

    // Expose public API; render, generateId, and createTask remain private.
    return {
      validateTaskDesc,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      init,
    };
  })();

  /* ============================================================
     LinkModule — quick-link CRUD, validation, and rendering
     Drives #link-list and responds to #link-form submission.
     Satisfies Requirements 5.1–5.6, 6.1–6.4.
  ============================================================ */
  const LinkModule = (() => {
    // ── Private state ─────────────────────────────────────────────

    /** Module-level links array (mutable). */
    let links = [];

    // ── Private helpers ───────────────────────────────────────────

    /**
     * generateId() — returns a collision-resistant unique link ID.
     * Combines a millisecond timestamp with 4 random hex characters.
     * e.g. "link_1721987654321_4a2f"
     *
     * @returns {string}
     */
    const generateId = () =>
      'link_' + Date.now() + '_' + Math.random().toString(16).slice(2, 6);

    /**
     * createLink(label, url) — builds a new Link object.
     * Assumes `label` and `url` have already been validated and trimmed.
     *
     * @param {string} label - Validated, trimmed link label.
     * @param {string} url   - Validated, trimmed link URL.
     * @returns {Object} Link { id, label, url, createdAt }
     */
    const createLink = (label, url) => ({
      id: generateId(),
      label,
      url,
      createdAt: Date.now(),
    });

    // ── Public validator ──────────────────────────────────────────

    /**
     * validateLink(label, url)
     *
     * Trims both inputs, then validates:
     *  - Rejects if trimmed label is empty or length > 50.
     *  - Rejects if trimmed url is empty, length > 2048, or does not
     *    start with "http://" or "https://".
     * Returns { label: trimmedLabel, url: trimmedUrl } on success,
     * null on any failure.
     *
     * Satisfies Requirements 5.1, 5.2, 5.3, 5.4.
     *
     * @param {string} label - User-supplied link label.
     * @param {string} url   - User-supplied link URL.
     * @returns {{ label: string, url: string }|null}
     */
    const validateLink = (label, url) => {
      const trimmedLabel = (label || '').trim();
      const trimmedUrl   = (url   || '').trim();

      if (trimmedLabel.length === 0 || trimmedLabel.length > 50) return null;
      if (trimmedUrl.length === 0 || trimmedUrl.length > 2048)   return null;
      if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) return null;

      return { label: trimmedLabel, url: trimmedUrl };
    };

    // ── Public CRUD functions ─────────────────────────────────────

    /**
     * addLink(links, label, url)
     *
     * Validates label and url via validateLink; returns null on failure.
     * On success returns a new array with a freshly created Link appended.
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 5.1, 5.2, 5.3, 5.4, 6.1.
     *
     * @param {Object[]} links - Current link array.
     * @param {string}   label - User-supplied label.
     * @param {string}   url   - User-supplied URL.
     * @returns {Object[]|null}
     */
    const addLink = (links, label, url) => {
      const validated = validateLink(label, url);
      if (validated === null) return null;
      return [...links, createLink(validated.label, validated.url)];
    };

    /**
     * deleteLink(links, id)
     *
     * Returns a new array with the matching link removed.
     * Does NOT mutate the input array.
     *
     * Satisfies Requirements 5.6, 6.1.
     *
     * @param {Object[]} links - Current link array.
     * @param {string}   id    - ID of the link to delete.
     * @returns {Object[]}
     */
    const deleteLink = (links, id) => links.filter((l) => l.id !== id);

    // ── Private render ────────────────────────────────────────────

    /**
     * render(linkArr)
     *
     * Clears #link-list and re-populates it from `linkArr`.
     * For each link appends:
     *   <a href="[url]" target="_blank" rel="noopener noreferrer"
     *      class="link-list__btn">
     *     [label text node]
     *     <button type="button" class="btn btn--secondary link-list__delete"
     *             aria-label="Delete link: [label]">×</button>
     *   </a>
     *
     * The label text is set via a text node (never innerHTML) to prevent XSS.
     * The delete button stops click propagation to prevent the link opening,
     * then calls deleteLink, persists via StorageModule, and re-renders.
     *
     * Satisfies Requirements 5.5, 5.6, 6.1, 6.2.
     *
     * @param {Object[]} linkArr - Array of Link objects to render.
     */
    const render = (linkArr) => {
      const listEl = document.getElementById('link-list');
      if (!listEl) return; // guard: DOM not ready

      // Clear the list
      listEl.innerHTML = '';

      linkArr.forEach((link) => {
        // ── <a> anchor (shortcut button) ──────────────────────────
        const anchor = document.createElement('a');
        anchor.href = link.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.className = 'link-list__btn';

        // Label text via text node — never innerHTML (XSS prevention)
        const labelText = document.createTextNode(link.label);
        anchor.appendChild(labelText);

        // ── Delete button ─────────────────────────────────────────
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn btn--secondary link-list__delete';
        deleteBtn.setAttribute('aria-label', 'Delete link: ' + link.label);
        deleteBtn.textContent = '×';

        deleteBtn.addEventListener('click', (e) => {
          // Prevent the anchor from opening the URL and stop event bubbling (Req 5.5)
          e.preventDefault();
          e.stopPropagation();

          links = deleteLink(links, link.id);
          StorageModule.write(StorageModule.LINKS_KEY, links);
          render(links);
        });

        anchor.appendChild(deleteBtn);
        listEl.appendChild(anchor);
      });
    };

    // ── Public init ───────────────────────────────────────────────

    /**
     * init()
     *
     * 1. Guards that all required DOM elements are present; logs
     *    console.error and returns early (no throw) if any are missing.
     * 2. Loads the link array from localStorage via StorageModule.
     * 3. Renders the list.
     * 4. Binds the #link-form submit handler:
     *    - Calls addLink; on success saves, clears the inputs, and re-renders.
     *    - On failure shows #link-form-error.
     * 5. Binds focus on both #link-label-input and #link-url-input to
     *    clear #link-form-error (textContent = '').
     *
     * Satisfies Requirements 5.1–5.6, 6.1–6.4.
     */
    function init() {
      const listEl     = document.getElementById('link-list');
      const form       = document.getElementById('link-form');
      const labelInput = document.getElementById('link-label-input');
      const urlInput   = document.getElementById('link-url-input');
      const formErrEl  = document.getElementById('link-form-error');

      if (!listEl || !form || !labelInput || !urlInput || !formErrEl) {
        console.error(
          'LinkModule.init: required DOM elements are missing ' +
          '(#link-list, #link-form, #link-label-input, #link-url-input, #link-form-error).'
        );
        return;
      }

      // ── Load persisted links ──────────────────────────────────
      links = StorageModule.read(StorageModule.LINKS_KEY, []);

      // ── Initial render ─────────────────────────────────────────
      render(links);

      // ── Form submit handler ────────────────────────────────────
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const labelVal = document.getElementById('link-label-input').value;
        const urlVal   = document.getElementById('link-url-input').value;
        const result   = addLink(links, labelVal, urlVal);

        if (result === null) {
          // Validation failure (Req 5.2, 5.3, 5.4)
          formErrEl.textContent =
            'Please enter a valid label (1\u201350 chars) and a URL starting with http:// or https://';
        } else {
          links = result;
          StorageModule.write(StorageModule.LINKS_KEY, links);
          document.getElementById('link-label-input').value = '';
          document.getElementById('link-url-input').value   = '';
          formErrEl.textContent = '';
          render(links);
        }
      });

      // ── Clear form error on input focus (Req 5.2) ─────────────
      labelInput.addEventListener('focus', () => {
        formErrEl.textContent = '';
      });
      urlInput.addEventListener('focus', () => {
        formErrEl.textContent = '';
      });
    }

    // Expose public API; render, generateId, and createLink remain private.
    return {
      validateLink,
      addLink,
      deleteLink,
      init,
    };
  })();

  /* ============================================================
     Initialisation — wire up all modules after the DOM is ready.
     Each module is initialised in its own try/catch so that one
     failure does not prevent the others from running.
  ============================================================ */
  document.addEventListener('DOMContentLoaded', function () {
    try { GreetingModule.init(); } catch (e) { console.error('GreetingModule.init failed:', e); }
    try { TimerModule.init();    } catch (e) { console.error('TimerModule.init failed:', e);    }
    try { TaskModule.init();     } catch (e) { console.error('TaskModule.init failed:', e);     }
    try { LinkModule.init();     } catch (e) { console.error('LinkModule.init failed:', e);     }
  });
}());
