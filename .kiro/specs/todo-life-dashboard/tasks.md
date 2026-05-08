# Implementation Plan: To-Do List Life Dashboard

## Overview

Implement a zero-dependency, client-side single-page application using plain HTML, CSS, and Vanilla JavaScript. The app consists of four independent widgets (Greeting, Focus Timer, To-Do List, Quick Links) sharing a common storage utility, all persisted in `localStorage`. A Vitest + fast-check test suite validates correctness properties and unit behaviour.

## Tasks

- [x] 1. Set up project structure and test infrastructure
  - Create `index.html`, `css/style.css`, and `js/app.js` files with boilerplate
  - Create `package.json` with `vitest` and `fast-check` as dev dependencies (pinned versions)
  - Create `tests/` directory with a placeholder test file to confirm Vitest runs
  - _Requirements: 9.3, 9.4, 10.1, 10.2_

- [x] 2. Implement StorageUtil
  - [x] 2.1 Implement `StorageUtil` with `checkAvailability()`, `load()`, `save()`, and `remove()`
    - `load()` wraps `JSON.parse` in try/catch and returns `null` on error
    - `save()` wraps `localStorage.setItem` in try/catch; returns `false` on `QuotaExceededError`
    - `checkAvailability()` performs a test write/read/delete and sets `isAvailable`
    - _Requirements: 6.3, 6.4, 10.3, 10.4_

  - [ ]* 2.2 Write property test for StorageUtil serialization round-trip
    - **Property 8: Storage serialization round-trip**
    - **Validates: Requirements 6.1, 6.2**

  - [ ]* 2.3 Write unit tests for StorageUtil
    - Verify corrupt JSON returns `null`
    - Verify non-array JSON returns `null`
    - Verify `isAvailable` is `false` when storage is blocked
    - _Requirements: 6.3, 10.3_

- [ ] 3. Implement NotificationUtil
  - [x] 3.1 Implement `NotificationUtil.show(message, type, autoDismissMs)`
    - Renders toast in a fixed overlay container
    - Supports `'error'`, `'warning'`, `'info'` types
    - Auto-dismisses after `autoDismissMs` (defaults to 5000ms for warnings)
    - _Requirements: 4.7, 5.7, 5.8, 6.3, 6.4, 10.4_

- [x] 4. Implement GreetingWidget
  - [x] 4.1 Implement `GreetingWidget` with `init()`, `render()`, `_tick()`, `_getGreeting()`, `_formatDate()`, `_formatTime()`
    - Reads `username` from storage key `"dashboard-username"`; prompts for name on first load
    - `setInterval` ticks every 1000ms; updates time display in HH:MM:SS format
    - Date format: "Weekday, D Month YYYY" (day not zero-padded)
    - Greeting thresholds: 05–10 → Morning, 11–17 → Afternoon, 18–20 → Evening, 21–04 → Night
    - Greeting includes username: e.g., "Good Morning, userName!"
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

  - [ ]* 4.2 Write property test for greeting correctness and exhaustiveness
    - **Property 1: Greeting is correct and exhaustive for all hours**
    - **Validates: Requirements 1.4, 1.5, 1.6, 1.7**

  - [ ]* 4.3 Write unit tests for GreetingWidget
    - Verify boundary hours: 05:00, 10:59, 11:00, 17:59, 18:00, 20:59, 21:00, 00:00, 04:59
    - Verify date format output matches "Weekday, D Month YYYY"
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7_

- [x] 5. Checkpoint — Ensure StorageUtil, NotificationUtil, and GreetingWidget tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement FocusTimerWidget
  - [x] 6.1 Implement `FocusTimerWidget` with `init()`, `start()`, `stop()`, `reset()`, `_tick()`, `_onComplete()`, `_render()`, `_formatTime()`
    - Initialises with `remainingSeconds = 1500` (25:00)
    - `start()` is a no-op when `isRunning === true`
    - `_onComplete()` uses Web Audio API to generate a 1–3 second beep; falls back silently if unavailable
    - `_onComplete()` also shows a visible on-screen banner/colour change
    - Timer duration is editable by clicking the MM:SS display (inline input replaces display)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [ ]* 6.2 Write property test for timer format
    - **Property 11: Timer format is always MM:SS**
    - **Validates: Requirements 2.7**

  - [ ]* 6.3 Write property test for timer start idempotence
    - **Property 12: Timer start is idempotent when already running**
    - **Validates: Requirements 2.8**

  - [ ]* 6.4 Write unit tests for FocusTimerWidget
    - Verify start/stop/reset state transitions
    - Verify `_onComplete()` fires when `remainingSeconds` reaches 0
    - Verify reset restores display to 25:00
    - _Requirements: 2.1, 2.4, 2.5, 2.6_

- [x] 7. Implement TodoListWidget — core CRUD
  - [x] 7.1 Implement `addTask(description)` and `_validateDescription()`
    - Trims input; rejects empty/whitespace-only strings (shows inline validation message)
    - Generates `id` via `crypto.randomUUID()` or `Date.now().toString()`
    - Sets `completed: false` and `createdAt: Date.now()`
    - Calls `_saveToStorage()` after mutation; rolls back on save failure and shows toast
    - _Requirements: 3.1, 3.2, 3.3, 6.1_

  - [ ]* 7.2 Write property test for task addition round-trip
    - **Property 2: Task addition round-trip**
    - **Validates: Requirements 3.2, 6.1, 6.2**

  - [ ]* 7.3 Write property test for whitespace task rejection
    - **Property 3: Whitespace-only task descriptions are rejected**
    - **Validates: Requirements 3.3**

  - [x] 7.4 Implement `editTask(id, newDescription)`
    - Trims input; rejects empty/whitespace-only strings (retains original description)
    - Updates only the matching task; all other tasks remain unchanged
    - Calls `_saveToStorage()`; rolls back on failure and shows toast
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 7.5 Write property test for task edit round-trip
    - **Property 4: Task edit round-trip**
    - **Validates: Requirements 4.3, 4.5**

  - [ ]* 7.6 Write property test for whitespace edit rejection
    - **Property 5: Whitespace-only edits are rejected**
    - **Validates: Requirements 4.4**

  - [x] 7.7 Implement `toggleComplete(id)` and `deleteTask(id)`
    - `toggleComplete` flips `completed` boolean and persists; rolls back on failure
    - `deleteTask` removes task from array and persists; rolls back on failure
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_

  - [ ]* 7.8 Write property test for completion toggle involution
    - **Property 6: Completion toggle is an involution**
    - **Validates: Requirements 5.2, 5.3**

  - [ ]* 7.9 Write property test for delete removes task from storage
    - **Property 7: Deleted task is absent after reload**
    - **Validates: Requirements 5.5**

- [x] 8. Implement TodoListWidget — rendering and persistence
  - [x] 8.1 Implement `_renderList()`, `_renderTask()`, `_loadFromStorage()`, `_saveToStorage()`
    - Tasks displayed in insertion order (oldest at top, newest at bottom)
    - Empty-state message shown when task list is empty
    - On corrupt/non-array storage data: initialise with `[]` and show 5-second warning banner
    - _Requirements: 3.4, 3.5, 3.6, 6.2, 6.3, 6.4_

  - [ ]* 8.2 Write unit tests for TodoListWidget rendering
    - Verify empty-state message renders when list is empty
    - Verify inline validation message appears on empty/whitespace submit
    - Verify completed task has strikethrough style and reduced opacity
    - _Requirements: 3.3, 3.6, 5.2, 5.3_

- [x] 9. Checkpoint — Ensure all TodoListWidget tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement QuickLinksWidget
  - [x] 10.1 Implement `addLink(label, url)`, `deleteLink(id)`, `_validateUrl()`, `_loadFromStorage()`, `_saveToStorage()`
    - `_validateUrl()` returns `true` only for strings starting with `"http://"` or `"https://"` (case-sensitive)
    - Rejects empty label (inline validation) or invalid URL (inline validation)
    - Persists to storage key `"todo-dashboard-links"`; rolls back on failure
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [ ]* 10.2 Write property test for URL validation consistency
    - **Property 9: URL validation is consistent**
    - **Validates: Requirements 8.2, 8.4**

  - [ ]* 10.3 Write property test for link addition round-trip
    - **Property 10: Link addition round-trip**
    - **Validates: Requirements 8.2**

  - [x] 10.4 Implement `_renderPanel()` and `_renderLink()`
    - Link buttons open URLs with `window.open(url, '_blank', 'noopener,noreferrer')`
    - Invalid stored URLs render button as `disabled` with `title="Invalid URL"` tooltip
    - Label truncated with ellipsis if it exceeds button display width
    - Empty-state message shown when no links exist
    - On load failure: initialise with empty panel and show warning
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [ ]* 10.5 Write unit tests for QuickLinksWidget
    - Verify disabled state renders for invalid stored URLs
    - Verify empty-state message renders when no links exist
    - _Requirements: 7.3, 7.6_

- [x] 11. Implement HTML layout and CSS styling
  - [x] 11.1 Build `index.html` with semantic markup for all four widgets
    - Single page; no navigation required
    - All widgets present in DOM on load
    - No external CDN `<script>` or `<link>` tags
    - _Requirements: 9.1, 10.1, 10.2_

  - [x] 11.2 Write `css/style.css` with responsive grid layout and WCAG-compliant colours
    - Two-column grid at ≥768px; single-column stack below 768px
    - Widget order in single-column: Greeting, Focus Timer, To-Do List, Quick Links
    - Colour contrast ≥4.5:1 for normal text, ≥3:1 for large text (WCAG 2.1 AA)
    - No horizontal overflow at any viewport width
    - _Requirements: 9.2, 9.5, 9.6_

  - [ ]* 11.3 Write integration/smoke tests for layout and rendering
    - Load widgets in jsdom; verify no JS errors on init
    - Verify `localStorage` keys written after task/link mutations
    - Verify responsive layout classes applied at correct viewport widths
    - Run axe-core accessibility checks
    - _Requirements: 9.1, 9.2, 9.5, 9.6, 10.1_

- [x] 12. Wire all widgets together in `js/app.js`
  - [x] 12.1 Implement `DOMContentLoaded` bootstrap in `app.js`
    - Call `StorageUtil.checkAvailability()` first
    - Call `init()` on each widget in order: Greeting, FocusTimer, TodoList, QuickLinks
    - Display one-time warning banner if `StorageUtil.isAvailable === false`
    - _Requirements: 10.3_

  - [ ]* 12.2 Write integration smoke test for full app bootstrap
    - Verify all four widgets render without JS errors in jsdom
    - Verify storage unavailability warning is shown when `localStorage` is blocked
    - _Requirements: 10.1, 10.3_

- [x] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical boundaries
- Property tests use `fast-check` with a minimum of 100 iterations per property
- Unit and integration tests use Vitest + jsdom
- Run tests with `npx vitest --run` (single execution, no watch mode)
- The source files (`index.html`, `css/style.css`, `js/app.js`) require no build step

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 2, "tasks": ["4.1"] },
    { "id": 3, "tasks": ["4.2", "4.3", "6.1"] },
    { "id": 4, "tasks": ["6.2", "6.3", "6.4", "7.1"] },
    { "id": 5, "tasks": ["7.2", "7.3", "7.4"] },
    { "id": 6, "tasks": ["7.5", "7.6", "7.7"] },
    { "id": 7, "tasks": ["7.8", "7.9", "8.1"] },
    { "id": 8, "tasks": ["8.2", "10.1"] },
    { "id": 9, "tasks": ["10.2", "10.3", "10.4"] },
    { "id": 10, "tasks": ["10.5", "11.1"] },
    { "id": 11, "tasks": ["11.2"] },
    { "id": 12, "tasks": ["11.3", "12.1"] },
    { "id": 13, "tasks": ["12.2"] }
  ]
}
```
