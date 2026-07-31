# Requirements Document

## Introduction

The To Do List Life Dashboard is a client-side web application that serves as a personal productivity hub. It provides a greeting with real-time clock, a Pomodoro-style focus timer, a persistent to-do list, and a quick-links panel — all in a single, minimal HTML/CSS/Vanilla JavaScript page. All data is stored in the browser's Local Storage so no backend server is required. The app can be opened as a standalone web page or loaded as a browser extension.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Widget**: The section of the Dashboard that displays the current time, date, and a time-of-day greeting message.
- **Focus_Timer**: The countdown timer widget that implements a 25-minute work interval.
- **Todo_List**: The section of the Dashboard that manages the user's task items.
- **Task**: A single item in the Todo_List consisting of a text description and a completion state.
- **Quick_Links**: The section of the Dashboard that displays user-defined shortcut buttons to external URLs.
- **Link**: A single entry in Quick_Links consisting of a label and a URL.
- **Local_Storage**: The browser's `localStorage` API used to persist all application data client-side.
- **Modern_Browser**: Chrome, Firefox, Edge, or Safari at their current stable release.

---

## Requirements

### Requirement 1: Real-Time Greeting Display

**User Story:** As a user, I want to see the current time, date, and a personalised greeting when I open the Dashboard, so that I can quickly orient myself and feel welcomed.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM:SS 24-hour format, updated every second with a maximum drift of 1 second from the device clock.
2. THE Greeting_Widget SHALL display the current date using the device's local date in a human-readable format (e.g., "Monday, 27 July 2026").
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the message "Good Morning".
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the message "Good Afternoon".
5. WHEN the local hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the message "Good Evening".
6. WHEN the local hour is between 21:00 and 23:59 or between 00:00 and 04:59, THE Greeting_Widget SHALL display the message "Good Night".
7. WHEN the local hour crosses a greeting boundary, THE Greeting_Widget SHALL update the greeting message within 1 second of the boundary time.
8. IF the device clock cannot be read, THE Greeting_Widget SHALL display "--:--:--" for the time and "Date unavailable" for the date, and SHALL NOT display a greeting message.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can time focused work sessions using the Pomodoro technique.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise to a countdown value of 25 minutes and display "25:00" when the Dashboard loads.
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down one second per real second.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL display the remaining time in MM:SS format, updating once per second.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any active countdown and return the displayed value to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically, display 00:00, and emit an audible alert (at least one beep, completing within 3 seconds).
7. IF the user activates the Start control while the Focus_Timer is already counting down, THEN THE Focus_Timer SHALL ignore the activation and continue counting.
8. IF the user activates the Stop control when the Focus_Timer is not counting down, THEN THE Focus_Timer SHALL take no action.
9. WHEN the user activates the Start control while the Focus_Timer is paused, THE Focus_Timer SHALL resume the countdown from the retained remaining time.

---

### Requirement 3: Task Management

**User Story:** As a user, I want to add, edit, mark as done, and delete tasks in a to-do list, so that I can track my daily responsibilities.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task description via the add-task input, THE Todo_List SHALL immediately append a new Task (without a page reload) with that description and a default completion state of incomplete.
2. IF the user submits an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the submission, preserve the input content, and display an inline validation message adjacent to the input field.
3. WHEN the user activates the edit control on a Task, THE Todo_List SHALL present the Task description in an editable field pre-populated with the current description, and any previously open edit field SHALL be dismissed.
4. WHEN the user confirms an edit with a non-empty description, THE Todo_List SHALL update the Task description to the trimmed value and return the Task to its default display state.
5. IF the user confirms an edit with an empty or whitespace-only description, THEN THE Todo_List SHALL reject the update, retain the original description in the editable field, and display an inline validation message adjacent to the editable field.
6. WHEN the user activates the complete control on an incomplete Task, THE Todo_List SHALL mark the Task as complete and apply strikethrough styling to the Task description text.
7. WHEN the user activates the complete control on a complete Task, THE Todo_List SHALL mark the Task as incomplete and remove the strikethrough styling from the Task description text.
8. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove that Task from the list permanently without requiring additional confirmation.
9. THE Todo_List SHALL display all Tasks in the order they were added, with complete Tasks showing strikethrough styling and incomplete Tasks showing no strikethrough styling.
10. IF the user attempts to submit a task description exceeding 500 characters, THEN THE Todo_List SHALL reject the submission and display an inline validation message adjacent to the input field.

---

### Requirement 4: Task Persistence

**User Story:** As a user, I want my tasks to be saved automatically, so that my list is still available after I close and reopen the browser tab.

#### Acceptance Criteria

1. WHEN any Task is added, edited, marked complete, marked incomplete, or deleted, THE Todo_List SHALL serialise the current task array to Local_Storage under a single, consistent defined key used for both read and write operations.
2. WHEN the Dashboard loads, THE Todo_List SHALL read the task array from the same Local_Storage key and render all previously saved Tasks within 500 milliseconds.
3. IF no task data exists in Local_Storage on load, THEN THE Todo_List SHALL render an empty list (zero items, no visible error message).
4. IF the Local_Storage data for tasks is corrupted or unparseable on load, THEN THE Todo_List SHALL discard the corrupted data, clear the key, and render an empty list without displaying an error to the user.
5. IF a Local_Storage write operation fails during a task mutation, THEN THE Todo_List SHALL display an inline error message notifying the user that the change could not be saved.

---

### Requirement 5: Quick Links Management

**User Story:** As a user, I want to add, display, and delete shortcut buttons that open my favourite websites, so that I can navigate to frequently used URLs with a single click.

#### Acceptance Criteria

1. WHEN the user submits a Link with a valid label (1–50 characters) and a valid URL (≤2048 characters), THE Quick_Links SHALL append a new shortcut button labelled with the provided label.
2. IF the user submits a Link with an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission, preserve the field content, and display an inline validation message adjacent to the form.
3. IF the user submits a Link with a URL that does not begin with `http://` or `https://`, THEN THE Quick_Links SHALL reject the submission, preserve the field content, and display an inline validation message adjacent to the form.
4. IF the user submits a Link with a label exceeding 50 characters or a URL exceeding 2048 characters, THEN THE Quick_Links SHALL reject the submission and display an inline validation message adjacent to the form.
5. WHEN the user activates a shortcut button, THE Quick_Links SHALL open the associated URL in a new browser tab without navigating away from the Dashboard.
6. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL remove that Link from the panel permanently, and the removal SHALL persist across page loads.

---

### Requirement 6: Quick Links Persistence

**User Story:** As a user, I want my quick links to be saved automatically, so that my shortcuts are still available after I close and reopen the browser tab.

#### Acceptance Criteria

1. WHEN any Link is added or deleted, THE Quick_Links SHALL serialise the current link array to Local_Storage under a single, consistent defined key used for both read and write operations.
2. WHEN the Dashboard loads, THE Quick_Links SHALL read the link array from the same Local_Storage key and render all previously saved Links in the same order they were saved.
3. IF no link data exists in Local_Storage on load, THEN THE Quick_Links SHALL render an empty panel without error.
4. IF the Local_Storage data for links is corrupted or unparseable on load, THEN THE Quick_Links SHALL discard the corrupted data, clear the key, and render an empty panel without displaying an error to the user.

---

### Requirement 7: File Structure and Code Organisation

**User Story:** As a developer, I want the project to follow a defined single-file-per-type folder structure, so that the codebase stays clean and easy to navigate.

#### Acceptance Criteria

1. THE Dashboard SHALL be composed of exactly one HTML file (`index.html` at the project root), exactly one CSS file located in a `css/` directory, and exactly one JavaScript file located in a `js/` directory. No additional CSS or JavaScript files are permitted outside this structure.
2. THE Dashboard SHALL load without a backend server; opening `index.html` directly in a Modern_Browser that supports ES6 and the localStorage API SHALL render the full application within 5 seconds.
3. IF the browser does not support ES6 or the localStorage API, THE Dashboard SHALL display a static message informing the user their browser is not supported.

---

### Requirement 8: Browser Compatibility

**User Story:** As a user, I want the Dashboard to work in any modern browser, so that I am not restricted to a single browser to use the app.

#### Acceptance Criteria

1. THE Dashboard SHALL render a visible layout, present interactive controls, and produce no JavaScript console errors in the current stable release of Chrome, Firefox, Edge, and Safari.
2. THE Dashboard SHALL use only Web APIs (localStorage, setInterval, Date) available natively in all four Modern_Browsers without requiring polyfills, transpilers, or build tools.
3. IF a required Web API is absent in the browser, THE Dashboard SHALL display a static unsupported-browser message and SHALL NOT attempt to initialise any widget.

---

### Requirement 9: Performance and Visual Design

**User Story:** As a user, I want the Dashboard to load quickly and respond instantly to my interactions, so that it does not slow down my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL complete its initial render (all above-the-fold content visible and interactive, measured from navigation start) within 2 seconds on a standard broadband connection (≥10 Mbps).
2. WHEN the user performs any UI interaction (adding a task, clicking a button, typing in an input), THE Dashboard SHALL reflect the visual change within 100 milliseconds of the interaction event.
3. WHEN the user initiates an interaction that triggers a background operation lasting more than 100 milliseconds, THE Dashboard SHALL display a loading indicator within 100 milliseconds of the interaction.
4. THE Dashboard SHALL apply a minimum font size of 14px for all body text, use a uniform spacing scale, and maintain colour contrast ratios of at least 4.5:1 for normal text and at least 3:1 for large text and UI components, conforming to WCAG 2.1 AA.
