# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a zero-dependency, client-side single-page application (SPA) built with plain HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser with no build step, no server, and no external libraries. All state is persisted in `localStorage`.

The app is structured as a single `index.html` file that loads one CSS file (`css/style.css`) and one JavaScript file (`js/app.js`). It can be opened directly as a local file (`file://`) or served from any static file server, and it can be packaged as a browser extension without modification.

The four widgets — Greeting, Focus Timer, To-Do List, and Quick Links — are independent UI modules that share a common storage utility and a lightweight event bus for cross-widget communication.

### Key Design Decisions

- **No framework, no build step**: All code is written in ES2020+ Vanilla JS using native browser APIs. This keeps the deployment surface minimal and the extension packaging trivial.
- **Module pattern via IIFE / ES Modules**: Each widget is encapsulated in its own module object to avoid global namespace pollution, while remaining compatible with a single `<script>` tag (no `type="module"` required for the base case).
- **Single source of truth in localStorage**: Each widget owns its own storage key. Reads happen on load; writes happen immediately on every mutation.
- **Graceful degradation**: If `localStorage` is unavailable, the app detects this on startup and disables persistence features while keeping all in-memory functionality working.

---

## Architecture

The application follows a simple **widget-based architecture** with a shared utility layer.

```
index.html
├── css/style.css          (all styling)
└── js/app.js              (all behaviour)
    ├── StorageUtil        (localStorage read/write/error handling)
    ├── NotificationUtil   (non-blocking toast notifications)
    ├── GreetingWidget     (time, date, greeting)
    ├── FocusTimerWidget   (Pomodoro countdown)
    ├── TodoListWidget     (task CRUD + persistence)
    └── QuickLinksWidget   (link CRUD + persistence)
```

### Initialization Flow

```mermaid
sequenceDiagram
    participant Browser
    participant app.js
    participant StorageUtil
    participant Widgets

    Browser->>app.js: DOMContentLoaded
    app.js->>StorageUtil: checkAvailability()
    StorageUtil-->>app.js: available | unavailable
    app.js->>Widgets: init() for each widget
    Widgets->>StorageUtil: load(key)
    StorageUtil-->>Widgets: parsed data | null
    Widgets->>Browser: render initial state
```

### Responsive Layout

```mermaid
graph LR
    subgraph "≥768px (2-column grid)"
        A[Greeting] --> B[Focus Timer]
        C[To-Do List] --> D[Quick Links]
    end
    subgraph "<768px (single column)"
        E[Greeting]
        F[Focus Timer]
        G[To-Do List]
        H[Quick Links]
    end
```

---

## Components and Interfaces

### StorageUtil

Wraps `localStorage` with error handling and JSON serialization.

```javascript
StorageUtil = {
  isAvailable: boolean,          // set on init
  load(key): any | null,         // JSON.parse, returns null on error
  save(key, value): boolean,     // JSON.stringify, returns false on quota error
  remove(key): void
}
```

- `load()` catches `JSON.parse` errors and returns `null`.
- `save()` catches `QuotaExceededError` and similar exceptions, triggers a toast notification, and returns `false` so callers can react.

### NotificationUtil

Renders non-blocking toast messages in a fixed overlay container.

```javascript
NotificationUtil = {
  show(message, type, autoDismissMs): void
  // type: 'error' | 'warning' | 'info'
  // autoDismissMs: optional, defaults to 5000 for warnings
}
```

### GreetingWidget

```javascript
GreetingWidget = {
  init(): void,          // reads username from storage, starts clock
  render(): void,        // updates DOM with time, date, greeting
  _tick(): void,         // called by setInterval every 1000ms
  _getGreeting(hour): string,
  _formatDate(date): string,
  _formatTime(date): string
}
```

- Stores `username` under key `"dashboard-username"`.
- Uses `setInterval` with 1-second tick (updates display every second; requirement says every 60 seconds but displaying seconds requires 1-second updates — see note in Data Models).
- Greeting thresholds: 05–10 → Morning, 11–17 → Afternoon, 18–20 → Evening, 21–04 → Night.

### FocusTimerWidget

```javascript
FocusTimerWidget = {
  init(): void,
  start(): void,
  stop(): void,
  reset(): void,
  _tick(): void,         // decrements remainingSeconds, updates display
  _onComplete(): void,   // plays alert, shows banner
  _render(): void,
  _formatTime(seconds): string  // returns "MM:SS"
}

// Internal state
state = {
  remainingSeconds: 1500,  // 25 * 60
  isRunning: boolean,
  intervalId: number | null
}
```

- `start()` is a no-op if `isRunning === true` (Requirement 2.8).
- `_onComplete()` uses the Web Audio API (`AudioContext`) to generate a short beep (1–3 seconds), falling back to a silent no-op if unavailable.
- Timer duration is editable by clicking the MM:SS display (inline input replaces the display).

### TodoListWidget

```javascript
TodoListWidget = {
  init(): void,
  _loadFromStorage(): void,
  _saveToStorage(): boolean,
  addTask(description): void,
  editTask(id, newDescription): void,
  toggleComplete(id): void,
  deleteTask(id): void,
  _renderList(): void,
  _renderTask(task): HTMLElement,
  _validateDescription(text, maxLen): string | null  // returns trimmed text or null
}

// Internal state
state = {
  tasks: Task[]
}
```

- Storage key: `"todo-dashboard-tasks"`.
- On load, if the stored value is not valid JSON or not an array, initialises with `[]` and shows a 5-second warning banner.
- All mutations call `_saveToStorage()` after updating `state.tasks`; on save failure, the mutation is rolled back and a toast is shown.

### QuickLinksWidget

```javascript
QuickLinksWidget = {
  init(): void,
  _loadFromStorage(): void,
  _saveToStorage(): boolean,
  addLink(label, url): void,
  deleteLink(id): void,
  _renderPanel(): void,
  _renderLink(link): HTMLElement,
  _validateUrl(url): boolean  // checks http:// or https:// prefix
}

// Internal state
state = {
  links: Link[]
}
```

- Storage key: `"todo-dashboard-links"`.
- Invalid URLs render the button in a `disabled` state with a `title` tooltip.
- Link buttons open URLs with `window.open(url, '_blank', 'noopener,noreferrer')`.

---

## Data Models

### Task

```javascript
{
  id: string,           // crypto.randomUUID() or Date.now().toString()
  description: string,  // 1–500 characters, trimmed
  completed: boolean,
  createdAt: number     // Date.now() timestamp, used for stable ordering
}
```

### Link

```javascript
{
  id: string,           // crypto.randomUUID() or Date.now().toString()
  label: string,        // 1–50 characters, trimmed
  url: string           // must start with http:// or https://
}
```

### Storage Keys

| Key | Widget | Value |
|-----|--------|-------|
| `"todo-dashboard-tasks"` | TodoListWidget | `Task[]` serialized as JSON |
| `"todo-dashboard-links"` | QuickLinksWidget | `Link[]` serialized as JSON |
| `"dashboard-username"` | GreetingWidget | `string` (plain, not JSON) |

### Note on Clock Update Interval

Requirement 1.1 specifies HH:MM:SS display; Requirement 1.2 says update every 60 seconds. To show seconds ticking, the implementation uses a 1-second `setInterval`. This is consistent with the spirit of the requirement (always showing accurate time) and is the standard approach for a live clock.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting is correct and exhaustive for all hours

*For any* integer hour in [0, 23], `_getGreeting(hour)` SHALL return exactly one of "Good Morning", "Good Afternoon", "Good Evening", or "Good Night" — the four time ranges (05–10 → Morning, 11–17 → Afternoon, 18–20 → Evening, 21–04 → Night) are exhaustive and mutually exclusive, with no hour producing an unexpected value or falling through to a default.

**Validates: Requirements 1.4, 1.5, 1.6, 1.7**

---

### Property 2: Task addition round-trip

*For any* valid (non-empty, non-whitespace-only) task description up to 500 characters, after calling `addTask(description)` the task collection serialized to JSON and then deserialized SHALL contain an entry whose `description` equals the trimmed input and whose `completed` field is `false`.

**Validates: Requirements 3.2, 6.1, 6.2**

---

### Property 3: Whitespace-only task descriptions are rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), `addTask()` SHALL reject the input, leave the task list unchanged, and not write to storage.

**Validates: Requirements 3.3**

---

### Property 4: Task edit round-trip

*For any* existing task and any valid (non-empty, non-whitespace-only) new description up to 200 characters, after calling `editTask(id, newDescription)` the task with that `id` in storage SHALL have its `description` updated to the trimmed new value, and all other tasks SHALL remain unchanged.

**Validates: Requirements 4.3, 4.5**

---

### Property 5: Whitespace-only edits are rejected

*For any* existing task and any whitespace-only string, `editTask()` SHALL reject the update and leave the task's description unchanged in both memory and storage.

**Validates: Requirements 4.4**

---

### Property 6: Completion toggle is an involution

*For any* task, toggling its completion status twice SHALL return the task to its original `completed` value (i.e., `toggle(toggle(task)) ≡ task`).

**Validates: Requirements 5.2, 5.3**

---

### Property 7: Deleted task is absent after reload

*For any* task that exists in the list, after calling `deleteTask(id)` the task collection written to storage SHALL not contain any entry with that `id`.

**Validates: Requirements 5.5**

---

### Property 8: Storage serialization round-trip

*For any* array of Task objects, serializing the array to JSON via `StorageUtil.save()` and then deserializing via `StorageUtil.load()` SHALL produce an array that is deeply equal to the original (same `id`, `description`, `completed`, `createdAt` for every element).

**Validates: Requirements 6.1, 6.2**

---

### Property 9: URL validation is consistent

*For any* string, `_validateUrl()` SHALL return `true` if and only if the string starts with `"http://"` or `"https://"` (case-sensitive), and `false` otherwise.

**Validates: Requirements 8.2, 8.4**

---

### Property 10: Link addition round-trip

*For any* valid label (non-empty, ≤50 chars) and valid URL (starts with `http://` or `https://`), after calling `addLink(label, url)` the links collection in storage SHALL contain an entry with the exact trimmed label and URL.

**Validates: Requirements 8.2**

---

### Property 11: Timer format is always MM:SS

*For any* integer number of seconds in [0, 1500] (the valid timer range), `_formatTime(seconds)` SHALL return a string matching the pattern `^\d{2}:\d{2}$` where the minutes and seconds values are arithmetically correct.

**Validates: Requirements 2.7**

---

### Property 12: Timer start is idempotent when already running

*For any* timer state where `isRunning === true`, calling `start()` SHALL leave `remainingSeconds`, `isRunning`, and the active `intervalId` unchanged.

**Validates: Requirements 2.8**

---

## Error Handling

### localStorage Unavailability

On `DOMContentLoaded`, `StorageUtil.checkAvailability()` attempts a test write/read/delete. If it throws (e.g., in a sandboxed iframe or private browsing with storage blocked), `StorageUtil.isAvailable` is set to `false`. All widgets check this flag before attempting reads/writes and display a one-time warning banner identifying which features are affected.

### Quota Exceeded

`StorageUtil.save()` wraps `localStorage.setItem()` in a `try/catch`. On `QuotaExceededError` (or `NS_ERROR_DOM_QUOTA_REACHED` in Firefox), it:
1. Returns `false` to the caller.
2. Calls `NotificationUtil.show('Storage full. Changes could not be saved.', 'error', 5000)`.

The calling widget then rolls back its in-memory state to the pre-mutation snapshot.

### Corrupt Storage Data

`StorageUtil.load()` wraps `JSON.parse()` in a `try/catch`. If parsing fails or the result is not an array (for list widgets), it returns `null`. The widget then initialises with an empty state and shows a 5-second warning banner.

### Invalid URL on Link Load

When `QuickLinksWidget` renders a link whose stored URL fails `_validateUrl()`, the button is rendered with `disabled` attribute and a `title="Invalid URL"` tooltip. The link is not removed from storage — the user can delete it manually.

### Timer Audio Failure

`FocusTimerWidget._onComplete()` creates an `AudioContext` inside a `try/catch`. If the Web Audio API is unavailable or the context creation fails, the audio alert is silently skipped; the visual indicator (banner/colour change) still fires.

---

## Testing Strategy

### Overview

This feature is a client-side Vanilla JS application. The testing strategy uses two complementary layers:

1. **Unit / property-based tests** — test pure functions and widget logic in isolation using [fast-check](https://github.com/dubzzz/fast-check) (a JavaScript property-based testing library) with [Vitest](https://vitest.dev/) as the test runner.
2. **Integration / smoke tests** — verify widget initialization, DOM rendering, and localStorage interaction using Vitest + jsdom.

No build step is required for the source code, but the test suite uses a minimal `package.json` with `vitest` and `fast-check` as dev dependencies (run with `npx vitest --run`).

### Property-Based Testing

Each correctness property from the Correctness Properties section is implemented as a single `fc.property()` test with a minimum of 100 iterations.

Tag format: `// Feature: todo-life-dashboard, Property N: <property_text>`

| Property | Test Description | fast-check Arbitraries |
|----------|-----------------|----------------------|
| P1 | Greeting correct and exhaustive for all hours | `fc.integer({ min: 0, max: 23 })` |
| P2 | Task addition round-trip | `fc.string({ minLength: 1 })` filtered for non-whitespace |
| P3 | Whitespace task rejection | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| P4 | Task edit round-trip | `fc.record({ id: fc.uuid(), desc: fc.string() })` |
| P5 | Whitespace edit rejection | same as P3 |
| P6 | Toggle involution | `fc.boolean()` for initial state |
| P7 | Delete removes from storage | `fc.array(taskArbitrary)` |
| P8 | Serialization round-trip | `fc.array(taskArbitrary)` |
| P9 | URL validation consistency | `fc.string()` |
| P10 | Link addition round-trip | `fc.record({ label: fc.string(), url: fc.string() })` |
| P11 | Timer format MM:SS | `fc.integer({ min: 0, max: 1500 })` |
| P12 | Timer start idempotence | timer state arbitrary |

### Unit / Example-Based Tests

- **GreetingWidget**: Verify specific boundary hours (05:00, 11:00, 18:00, 21:00, 00:00, 04:59).
- **FocusTimerWidget**: Verify start/stop/reset state transitions; verify `_onComplete()` fires at 0 seconds.
- **TodoListWidget**: Verify empty-state message renders when task list is empty; verify inline validation message appears on empty submit.
- **QuickLinksWidget**: Verify disabled state for invalid URLs; verify empty-state message.
- **StorageUtil**: Verify corrupt JSON returns `null`; verify non-array JSON returns `null`.

### Integration / Smoke Tests

- Load `index.html` in jsdom, verify all four widgets render without JS errors.
- Verify `localStorage` keys are written after task/link mutations.
- Verify responsive layout classes are applied at correct viewport widths (mock `window.innerWidth`).
- Verify WCAG contrast ratios are met by checking computed CSS custom property values.

### Accessibility Testing

Full WCAG 2.1 AA validation requires manual testing with assistive technologies (screen readers, keyboard-only navigation) and expert review. Automated checks (axe-core) can catch a subset of issues and should be run as part of the integration test suite.
