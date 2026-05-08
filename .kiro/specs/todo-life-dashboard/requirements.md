# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application built with HTML, CSS, and Vanilla JavaScript. It serves as a personal productivity hub that combines a time-aware greeting, a Pomodoro-style focus timer, a persistent to-do list, and a quick-access links panel — all stored locally in the browser with no backend required. The app can be used as a standalone web page or packaged as a browser extension.

## Glossary

- **Dashboard**: The single-page web application that hosts all widgets.
- **Greeting_Widget**: The UI component that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The UI component that implements a 25-minute countdown as default, timer can be adjust by clicking the number. timer with start, stop, and reset controls.
- **Todo_List**: The UI component that manages a collection of tasks with add, edit, complete, and delete operations.
- **Task**: A single to-do item with a text description and a completion status.
- **Quick_Links**: The UI component that displays user-defined shortcut buttons that open external URLs.
- **Link**: A single quick-access entry consisting of a label and a URL.
- **Storage**: The browser's Local Storage API used to persist all user data client-side.
- **Local_Storage**: The browser's `localStorage` object used as the persistence layer.

---

## Requirements

### Requirement 1: Time and Date Greeting

**User Story:** As a user, I want to see the current time, date, and a contextual greeting with mu name in it when I open the dashboard, so that I feel oriented and welcomed at a glance.

#### Acceptance Criteria

1. WHEN the Dashboard is first loaded, THE Greeting_Widget SHALL immediately display the current time in HH:MM:SS (24-hour) format derived from the user's local system clock.
2. AFTER the initial display, THE Greeting_Widget SHALL update the displayed time every 60 seconds to reflect the current local time.
3. THE Greeting_Widget SHALL display the current date in the format "Weekday, D Month YYYY" (e.g., "Monday, 5 May 2026"), where the day is not zero-padded.
4. WHEN the local time is between 05:00 and 10:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
5. WHEN the local time is between 11:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
6. WHEN the local time is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
7. WHEN the local time is 21:00 or later, OR is 04:59 or earlier, THE Greeting_Widget SHALL display the greeting "Good Night".
8. greeting will include username (e.g., 'Good Morning, userName!').

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can manage focused work sessions using the Pomodoro technique.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes and 00 seconds (25:00).
2. WHEN the user activates the start control while the timer is not running, THE Focus_Timer SHALL begin counting down one second per real-world second.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN the user activates the stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time; re-activating the start control SHALL resume the countdown from that retained time.
5. WHEN the user activates the reset control, THE Focus_Timer SHALL stop any active countdown and restore the display to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically, display a visible on-screen indicator (e.g., a banner or colour change), and play an audible alert of 1–3 seconds duration.
7. THE Focus_Timer SHALL display the remaining time in MM:SS format at all times.
8. IF the user activates the start control while the timer is already counting down, THEN THE Focus_Timer SHALL ignore the input and continue the countdown uninterrupted.

---

### Requirement 3: To-Do List — Add and Display Tasks

**User Story:** As a user, I want to add tasks to a list and see them displayed, so that I can track what I need to do.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and a submit control for entering new tasks.
2. WHEN the user submits a non-empty task description (maximum 500 characters), THE Todo_List SHALL add the Task to the list and display it within 1 second.
3. IF the user submits an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the submission, keep the submit control active, and display an inline validation message that persists until the input value changes.
4. THE Todo_List SHALL display all Tasks in the order they were added, with the most recently added task appearing at the bottom.
5. WHEN the Dashboard is loaded, THE Todo_List SHALL retrieve and display all previously saved Tasks from Storage.
6. WHEN no Tasks exist in the list, THE Todo_List SHALL display an empty-state message (e.g., "No tasks yet. Add one above!").

---

### Requirement 4: To-Do List — Edit Tasks

**User Story:** As a user, I want to edit the text of an existing task, so that I can correct mistakes or update task descriptions.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an edit control for each Task in the list.
2. WHEN the user activates the edit control for a Task, THE Todo_List SHALL replace the task text with an editable input field pre-filled with the current task description.
3. WHEN the user confirms the edit with a non-empty value (maximum 200 characters), THE Todo_List SHALL update the Task description and return to the display view.
4. IF the user confirms the edit with an empty or whitespace-only value, THEN THE Todo_List SHALL reject the update and retain the original task description.
5. WHEN the user confirms a valid edit, THE Todo_List SHALL persist the updated Task to Storage.
6. WHEN the user cancels an edit (via an explicit cancel control or the Escape key), THE Todo_List SHALL discard the in-progress changes and restore the original task description in the display view without modifying Storage.
7. IF a Storage write fails during an edit confirmation, THEN THE Todo_List SHALL display a non-blocking error notification and revert the displayed task description to its pre-edit value.

---

### Requirement 5: To-Do List — Complete and Delete Tasks

**User Story:** As a user, I want to mark tasks as done and delete tasks I no longer need, so that I can manage my list effectively.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a completion toggle control for each Task.
2. WHEN the user activates the completion toggle for an incomplete Task, THE Todo_List SHALL mark the Task as complete and apply a strikethrough style to the task text and reduce its opacity to 50% or less.
3. WHEN the user activates the completion toggle for a complete Task, THE Todo_List SHALL mark the Task as incomplete and remove the strikethrough style and opacity reduction.
4. THE Todo_List SHALL provide a delete control for each Task.
5. WHEN the user activates the delete control for a Task, THE Todo_List SHALL remove the Task from the list and from Storage such that the Task is absent after a page reload.
6. WHEN a Task's completion status changes, THE Todo_List SHALL persist the updated status to Storage.
7. IF a Storage write fails when persisting a completion status change, THEN THE Todo_List SHALL display a non-blocking error notification and revert the toggle to its previous state.
8. IF a Storage write fails when deleting a Task, THEN THE Todo_List SHALL display a non-blocking error notification and restore the Task to the list.

---

### Requirement 6: To-Do List — Persistence

**User Story:** As a user, I want my tasks to be saved automatically, so that my list is preserved across browser sessions without any manual save action.

#### Acceptance Criteria

1. WHEN any Task is added, edited, completed, or deleted, THE Todo_List SHALL write the full current task collection to Local_Storage under the key `"todo-dashboard-tasks"` as a JSON array where each element contains at minimum `id`, `description`, and `completed` fields.
2. WHEN the Dashboard is loaded, THE Todo_List SHALL read the task collection from Local_Storage under the key `"todo-dashboard-tasks"` and restore all Tasks with their `description` and `completed` state.
3. IF Local_Storage returns a value that is not valid JSON or does not parse to an array, THEN THE Todo_List SHALL initialise with an empty task list and display a non-blocking warning banner that auto-dismisses after 5 seconds.
4. IF a Local_Storage write operation throws an exception (e.g., quota exceeded), THEN THE Todo_List SHALL catch the exception, display a non-blocking error notification, and leave the in-memory task list unchanged.

---

### Requirement 7: Quick Links — Display and Open

**User Story:** As a user, I want to see my saved quick-access links as clickable buttons, so that I can navigate to my favourite websites with a single click.

#### Acceptance Criteria

1. THE Quick_Links SHALL display each saved Link as a button labelled with the Link's name (maximum 50 characters), truncating with an ellipsis if the name exceeds the button's display width.
2. WHEN the user activates a Link button via mouse click or keyboard (Enter or Space), THE Quick_Links SHALL open the associated URL in a new browser tab.
3. IF the stored URL for a Link is empty or malformed, THEN THE Quick_Links SHALL display the Link button in a disabled state and show a tooltip indicating the URL is invalid.
4. WHEN the Dashboard is loaded, THE Quick_Links SHALL retrieve and display all previously saved Links from Storage.
5. IF Storage retrieval fails or returns malformed data, THEN THE Quick_Links SHALL initialise with an empty links panel and display a non-blocking warning message.
6. WHEN no Links exist in the panel, THE Quick_Links SHALL display an empty-state message (e.g., "No links saved yet. Add one below!").

---

### Requirement 8: Quick Links — Add and Delete

**User Story:** As a user, I want to add and remove quick-access links, so that I can customise my shortcut panel to match my browsing habits.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a text input field for a link label (maximum 50 characters), a text input field for a URL, and a submit control to add a new Link.
2. WHEN the user submits a Link with a non-empty label and a URL that begins with `http://` or `https://`, THE Quick_Links SHALL add the Link to the panel and persist it to Local_Storage.
3. IF the user submits a Link with an empty label, THEN THE Quick_Links SHALL reject the submission and display an inline validation message on the label field.
4. IF the user submits a Link with an empty URL or a URL that does not begin with `http://` or `https://`, THEN THE Quick_Links SHALL reject the submission and display an inline validation message on the URL field.
5. THE Quick_Links SHALL provide a delete control for each Link.
6. WHEN the user activates the delete control for a Link, THE Quick_Links SHALL remove the Link from the panel and from Local_Storage such that the Link is absent after a page reload.

---

### Requirement 9: Layout and Visual Design

**User Story:** As a user, I want a clean, readable, and visually organised dashboard, so that I can use all features without confusion or visual clutter.

#### Acceptance Criteria

1. THE Dashboard SHALL present all widgets (Greeting_Widget, Focus_Timer, Todo_List, Quick_Links) within a single HTML page without requiring page navigation.
2. THE Dashboard SHALL apply colour contrast ratios of at least 4.5:1 for normal text and 3:1 for large text, conforming to WCAG 2.1 AA guidelines.
3. THE Dashboard SHALL use a single CSS file located at `css/style.css` for all styling.
4. THE Dashboard SHALL use a single JavaScript file located at `js/app.js` for all behaviour.
5. WHILE the viewport width is 768 px or wider, THE Dashboard SHALL display widgets in a layout with at least 2 columns and no horizontal overflow.
6. WHILE the viewport width is below 768 px, THE Dashboard SHALL display widgets stacked vertically in the order: Greeting_Widget, Focus_Timer, Todo_List, Quick_Links, with no horizontal overflow.

---

### Requirement 10: Browser Compatibility and Storage

**User Story:** As a developer, I want the dashboard to work in all modern browsers without a build step or server, so that it can be deployed as a simple static file or browser extension.

#### Acceptance Criteria

1. THE Dashboard SHALL render and operate without JavaScript errors in Chrome 120+, Firefox 120+, Edge 120+, and Safari 17+ when opened as a local HTML file or served from a static file server.
2. THE Dashboard SHALL use only standard Web APIs (DOM, Local Storage, `setTimeout`, `setInterval`) with no third-party libraries or frameworks; the absence of any `<script src>` or `<link>` tags pointing to external CDNs SHALL be verifiable in the HTML source.
3. IF a required Web API (e.g., `localStorage`) is not available in the browser, THEN THE Dashboard SHALL detect the absence on load, display a non-blocking notification identifying the unavailable feature, and continue operating all other features that do not depend on that API.
4. IF Local_Storage write operations fail (e.g., storage quota exceeded), THEN THE Dashboard SHALL catch the error, display a non-blocking notification that auto-dismisses after 5 seconds, and not crash or lose in-memory state.
