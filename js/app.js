/**
 * To-Do Life Dashboard — js/app.js
 * Zero-dependency, client-side SPA using plain Vanilla JavaScript.
 * Requirements: 1.x, 2.x, 3.x, 4.x, 5.x, 6.x, 7.x, 8.x, 9.x, 10.x
 */

/* ============================================================
 * ThemeManager
 * Handles light/dark theme toggle with localStorage persistence.
 * ============================================================ */
const ThemeManager = {
  STORAGE_KEY: 'dashboard-theme',
  _isDark: false,

  init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    this._isDark = saved === 'dark';
    this._apply();
    this._bindToggle();
  },

  _apply() {
    if (this._isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.textContent = this._isDark ? 'Light' : 'Dark';
      btn.setAttribute('aria-label', this._isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  },

  _bindToggle() {
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.addEventListener('click', () => this.toggle());
  },

  toggle() {
    this._isDark = !this._isDark;
    try { localStorage.setItem(this.STORAGE_KEY, this._isDark ? 'dark' : 'light'); } catch (_e) {}
    this._apply();
  },
};

/* ============================================================
 * SettingsDropdown
 * Mobile-only collapse/expand for the settings menu.
 * ============================================================ */
const SettingsDropdown = {
  _isOpen: false,

  init() {
    const toggleBtn = document.getElementById('settings-toggle-btn');
    const menu      = document.getElementById('settings-menu');
    if (!toggleBtn || !menu) return;

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._isOpen = !this._isOpen;
      menu.classList.toggle('is-open', this._isOpen);
      toggleBtn.setAttribute('aria-expanded', String(this._isOpen));
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (this._isOpen && !menu.contains(e.target) && e.target !== toggleBtn) {
        this._isOpen = false;
        menu.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Close when a menu item is clicked
    menu.addEventListener('click', () => {
      // Small delay so the action (theme toggle / edit) fires first
      setTimeout(() => {
        this._isOpen = false;
        menu.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }, 150);
    });
  },
};

/* ============================================================
 * StorageUtil
 * Wraps localStorage with JSON serialization and error handling.
 * Requirements: 6.3, 6.4, 10.3, 10.4
 * ============================================================ */
const StorageUtil = {
  isAvailable: false,

  checkAvailability() {
    const TEST_KEY = '__storage_test__';
    try {
      localStorage.setItem(TEST_KEY, '1');
      const readBack = localStorage.getItem(TEST_KEY);
      localStorage.removeItem(TEST_KEY);
      this.isAvailable = readBack === '1';
    } catch (_err) {
      this.isAvailable = false;
    }
  },

  load(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  },

  save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      if (
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' ||
          err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          err.code === 22 ||
          err.code === 1014)
      ) {
        NotificationUtil.show('Storage full. Changes could not be saved.', 'error', 5000);
      }
      return false;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (_err) {
      // silently ignore
    }
  },
};

/* ============================================================
 * NotificationUtil
 * Non-blocking toast notifications in a fixed overlay container.
 * Requirements: 4.7, 5.7, 5.8, 6.3, 6.4, 10.4
 * ============================================================ */
const NotificationUtil = {
  _getContainer() {
    let el = document.getElementById('notification-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'notification-container';
      document.body.appendChild(el);
    }
    return el;
  },

  _dismiss(toast) {
    if (toast.dataset.dismissing === 'true') return;
    toast.dataset.dismissing = 'true';
    toast.classList.add('toast--fading');
    toast.addEventListener('transitionend', () => { if (toast.parentNode) toast.remove(); }, { once: true });
  },

  show(message, type = 'info', autoDismissMs) {
    let delay;
    if (autoDismissMs !== undefined) {
      delay = autoDismissMs;
    } else {
      delay = type === 'warning' ? 5000 : 0;
    }

    const container = this._getContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');

    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast__message';
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'toast__close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this._dismiss(toast));
    toast.appendChild(closeBtn);

    container.appendChild(toast);

    if (delay > 0) {
      setTimeout(() => this._dismiss(toast), delay);
    }
  },
};

/* ============================================================
 * GreetingWidget
 * Displays current time (HH:MM:SS), date, and time-based greeting.
 * Requirements: 1.1–1.8
 * ============================================================ */
const GreetingWidget = {
  STORAGE_KEY: 'dashboard-username',
  _username: '',
  _intervalId: null,
  _editMode: false,
  // Cached DOM refs — set once in init()
  _timeEl: null,
  _dateEl: null,
  _msgEl:  null,
  _lastHour: -1, // track hour to avoid re-computing greeting every second

  init() {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored && stored.trim().length > 0) {
      this._username = stored.trim();
    } else {
      window.location.replace('login.html');
      return;
    }
    this._timeEl = document.getElementById('greeting-time');
    this._dateEl = document.getElementById('greeting-date');
    this._msgEl  = document.getElementById('greeting-message');
    this.render();
    this._intervalId = setInterval(() => this._tick(), 1000);
    this._bindEditBtn();
  },

  _bindEditBtn() {
    const btn = document.getElementById('greeting-edit-btn');
    if (btn) btn.addEventListener('click', () => this._startEdit());
  },

  _startEdit() {
    if (this._editMode) return;
    this._editMode = true;

    const msgEl = document.getElementById('greeting-message');
    const editBtn = document.getElementById('greeting-edit-btn');
    if (!msgEl) return;

    // Replace message with inline edit form
    const form = document.createElement('form');
    form.className = 'greeting__edit-form';
    form.setAttribute('aria-label', 'Edit username');

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'greeting__edit-input';
    input.value = this._username;
    input.maxLength = 50;
    input.setAttribute('aria-label', 'New username');

    const saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'btn btn--primary';
    saveBtn.style.fontSize = '0.8rem';
    saveBtn.style.padding = '0.25rem 0.6rem';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn--ghost';
    cancelBtn.style.fontSize = '0.8rem';
    cancelBtn.style.padding = '0.25rem 0.6rem';
    cancelBtn.textContent = 'Cancel';

    form.appendChild(input);
    form.appendChild(saveBtn);
    form.appendChild(cancelBtn);
    msgEl.replaceWith(form);
    if (editBtn) editBtn.hidden = true;
    input.focus();
    input.select();

    const commit = (e) => {
      if (e) e.preventDefault();
      const newName = input.value.trim();
      if (newName.length > 0 && newName.length <= 50) {
        this._username = newName;
        try { localStorage.setItem(this.STORAGE_KEY, this._username); } catch (_e) {}
      }
      this._endEdit(form, editBtn);
    };

    const cancel = () => this._endEdit(form, editBtn);

    form.addEventListener('submit', commit);
    cancelBtn.addEventListener('click', cancel);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') cancel();
    });
  },

  _endEdit(form, editBtn) {
    this._editMode = false;
    const newMsg = document.createElement('div');
    newMsg.className = 'greeting__message';
    newMsg.id = 'greeting-message';
    newMsg.setAttribute('aria-live', 'polite');
    form.replaceWith(newMsg);
    this._msgEl = newMsg; // update cache
    if (editBtn) editBtn.hidden = false;
    this._lastHour = -1; // force full re-render
    this.render();
  },

  render() {
    const now  = new Date();
    const hour = now.getHours();
    if (this._timeEl) this._timeEl.textContent = this._formatTime(now);
    // Date and greeting only update when hour changes (saves DOM writes)
    if (hour !== this._lastHour) {
      this._lastHour = hour;
      if (this._dateEl) this._dateEl.textContent = this._formatDate(now);
      const msgEl = this._editMode ? null : document.getElementById('greeting-message');
      if (msgEl) msgEl.textContent = this._getGreeting(hour) + ', ' + this._username + '!';
    } else if (!this._editMode) {
      const msgEl = document.getElementById('greeting-message');
      if (msgEl && msgEl.textContent === 'Welcome!') {
        msgEl.textContent = this._getGreeting(hour) + ', ' + this._username + '!';
      }
    }
  },

  _tick() { this.render(); },

  _getGreeting(hour) {
    if (hour >= 5  && hour <= 10) return 'Good Morning';
    if (hour >= 11 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night';
  },

  _formatDate(date) {
    const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const MONTHS   = ['January','February','March','April','May','June',
                      'July','August','September','October','November','December'];
    return WEEKDAYS[date.getDay()] + ', ' + date.getDate() + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  },

  _formatTime(date) {
    return String(date.getHours()).padStart(2,'0') + ':' +
           String(date.getMinutes()).padStart(2,'0') + ':' +
           String(date.getSeconds()).padStart(2,'0');
  },
};

/* ============================================================
 * FocusTimerWidget
 * 25-minute countdown with Google-style digit-entry edit mode.
 * Input algorithm: digits fill from right → last 2 = seconds,
 * next 2 = minutes, first 2 = hours.
 * Display: MM:SS when hours = 0, HH:MM:SS when hours > 0.
 * Requirements: 2.1–2.8
 * ============================================================ */
const FocusTimerWidget = {
  DEFAULT_SECONDS: 1500, // 25 * 60 — never changes
  _customSeconds: 1500,  // last user-set duration
  _remainingSeconds: 1500,
  _totalSeconds: 1500,
  _isRunning: false,
  _intervalId: null,
  _rafId: null,          // requestAnimationFrame id for smooth bar
  _startTime: 0,         // performance.now() when last started/resumed
  _elapsedAtStart: 0,    // accumulated elapsed ms before this run segment

  // Edit-mode state
  _editMode: false,
  _digitBuffer: '',

  init() {
    this._customSeconds    = this.DEFAULT_SECONDS;
    this._totalSeconds     = this.DEFAULT_SECONDS;
    this._remainingSeconds = this.DEFAULT_SECONDS;
    this._isRunning        = false;
    this._intervalId       = null;
    this._rafId            = null;
    this._startTime        = 0;
    this._elapsedAtStart   = 0;
    this._editMode         = false;
    this._digitBuffer      = '';
    this._render();
    this._bindEvents();
  },

  _bindEvents() {
    const startBtn  = document.getElementById('timer-start');
    const stopBtn   = document.getElementById('timer-stop');
    const resetBtn  = document.getElementById('timer-reset');
    const displayEl = document.getElementById('timer-display');

    if (startBtn) startBtn.addEventListener('click', () => this.start());
    if (stopBtn)  stopBtn.addEventListener('click',  () => this.stop());
    if (resetBtn) resetBtn.addEventListener('click', () => this.reset());

    if (displayEl) {
      displayEl.addEventListener('click',   () => this._enterEditMode());
      displayEl.addEventListener('keydown', (e) => this._onKeyDown(e));
    }
  },

  // ── Public controls ──────────────────────────────────────

  start() {
    if (this._editMode) this._commitEdit();
    if (this._isRunning) return;
    if (this._remainingSeconds <= 0) return;
    this._isRunning = true;

    // Fresh start: snapshot total and reset elapsed
    if (this._remainingSeconds === this._customSeconds || this._remainingSeconds === this.DEFAULT_SECONDS) {
      this._totalSeconds   = this._remainingSeconds;
      this._elapsedAtStart = 0;
    }
    if (!this._totalSeconds) this._totalSeconds = this._remainingSeconds;

    // Show progress track, reset bar on fresh start
    const track = document.getElementById('timer-progress-track');
    if (track) track.hidden = false;
    const bar = document.getElementById('timer-progress-bar');
    if (bar && this._elapsedAtStart === 0) {
      bar.style.width = '0%';
      bar.style.backgroundColor = '';
    }

    // Record start timestamp for smooth RAF bar
    this._startTime = performance.now();

    // Countdown tick (per second)
    this._intervalId = setInterval(() => this._tick(), 1000);

    // Smooth bar RAF loop
    this._startRaf();

    this._render();
  },

  stop() {
    if (!this._isRunning) return;
    this._isRunning = false;
    clearInterval(this._intervalId);
    this._intervalId = null;
    // Accumulate elapsed so resume continues from correct position
    this._elapsedAtStart += performance.now() - this._startTime;
    this._stopRaf();
    this._render();
  },

  reset() {
    this.stop();
    if (this._editMode) this._exitEditMode();
    this._remainingSeconds = this.DEFAULT_SECONDS;
    this._customSeconds    = this.DEFAULT_SECONDS;
    this._totalSeconds     = this.DEFAULT_SECONDS;
    this._elapsedAtStart   = 0;
    this._startTime        = 0;
    const banner = document.getElementById('timer-complete-banner');
    if (banner) banner.hidden = true;
    const displayEl = document.getElementById('timer-display');
    if (displayEl) displayEl.classList.remove('timer--complete');
    // Reset bar instantly (no transition), then hide track
    const bar = document.getElementById('timer-progress-bar');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
      bar.style.backgroundColor = '';
      requestAnimationFrame(() => { bar.style.transition = ''; });
    }
    const track = document.getElementById('timer-progress-track');
    if (track) track.hidden = true;
    this._render();
  },

  // ── Smooth progress bar (RAF) ────────────────────────────

  _startRaf() {
    this._stopRaf();
    const bar = document.getElementById('timer-progress-bar');
    const loop = () => {
      if (!this._isRunning) return;
      const elapsedMs = this._elapsedAtStart + (performance.now() - this._startTime);
      const totalMs   = this._totalSeconds * 1000;
      const pct       = totalMs > 0 ? Math.min(100, (elapsedMs / totalMs) * 100) : 0;
      if (bar) bar.style.width = pct + '%';
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  },

  _stopRaf() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  },

  // ── Edit mode ────────────────────────────────────────────

  _enterEditMode() {
    if (this._isRunning) return;
    if (this._editMode) return;
    this._editMode = true;
    this._digitBuffer = '';
    // Clear complete styling and banner when user starts editing
    const displayEl = document.getElementById('timer-display');
    if (displayEl) displayEl.classList.remove('timer--complete');
    const banner = document.getElementById('timer-complete-banner');
    if (banner) banner.hidden = true;
    this._renderEditDisplay('');
    if (displayEl) displayEl.focus();
  },

  _onKeyDown(e) {
    if (!this._editMode) {
      // Enter edit mode on Enter/Space when display is focused
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._enterEditMode();
      }
      return;
    }

    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      if (this._digitBuffer.length < 6) {
        this._digitBuffer += e.key;
      }
      this._renderEditDisplay(this._digitBuffer);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      this._digitBuffer = this._digitBuffer.slice(0, -1);
      this._renderEditDisplay(this._digitBuffer);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this._commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this._exitEditMode();
    }
  },

  /**
   * Parse digit buffer into total seconds.
   * Pad buffer to 6 chars from the right, then:
   *   digits[0..1] = HH, digits[2..3] = MM, digits[4..5] = SS
   */
  _parseBuffer(buf) {
    if (!buf || buf.length === 0) return 0;
    const padded = buf.padStart(6, '0');
    const hh = parseInt(padded.slice(0, 2), 10);
    const mm = parseInt(padded.slice(2, 4), 10);
    const ss = parseInt(padded.slice(4, 6), 10);
    return hh * 3600 + mm * 60 + ss;
  },

  _commitEdit() {
    const total = this._parseBuffer(this._digitBuffer);
    if (total > 0) {
      this._remainingSeconds = total;
      this._customSeconds    = total;
      this._totalSeconds     = total;
      this._elapsedAtStart   = 0;
    }
    this._exitEditMode();
  },

  _exitEditMode() {
    this._editMode = false;
    this._digitBuffer = '';
    this._render();
  },

  // ── Rendering ────────────────────────────────────────────

  /**
   * Render the edit-mode display.
   * Shows a blinking cursor placeholder when buffer is empty,
   * otherwise formats the buffer as HH:MM:SS or MM:SS preview.
   */
  _renderEditDisplay(buf) {
    const displayEl = document.getElementById('timer-display');
    if (!displayEl) return;

    if (buf.length === 0) {
      displayEl.textContent = '00:00:00';
      displayEl.classList.add('timer--editing');
      // If coming from a completed state, disable start (nothing to run)
      const startBtn = document.getElementById('timer-start');
      if (startBtn) startBtn.disabled = true;
      return;
    }

    const padded = buf.padStart(6, '0');
    const hh = parseInt(padded.slice(0, 2), 10);
    const mm = parseInt(padded.slice(2, 4), 10);
    const ss = parseInt(padded.slice(4, 6), 10);

    const mmStr = String(mm).padStart(2, '0');
    const ssStr = String(ss).padStart(2, '0');

    if (hh > 0) {
      const hhStr = String(hh).padStart(2, '0');
      displayEl.textContent = hhStr + ':' + mmStr + ':' + ssStr;
    } else {
      displayEl.textContent = mmStr + ':' + ssStr;
    }
    displayEl.classList.add('timer--editing');

    // Enable start only when buffer represents a non-zero duration
    const totalFromBuf = hh * 3600 + mm * 60 + ss;
    const startBtn = document.getElementById('timer-start');
    if (startBtn) startBtn.disabled = totalFromBuf === 0;
  },

  _render() {
    const displayEl = document.getElementById('timer-display');
    if (displayEl) {
      displayEl.textContent = this._formatTime(this._remainingSeconds);
      displayEl.classList.remove('timer--editing');
      if (this._remainingSeconds > 0) displayEl.classList.remove('timer--complete');
    }
    const startBtn = document.getElementById('timer-start');
    const stopBtn  = document.getElementById('timer-stop');
    const isComplete = !this._isRunning && this._remainingSeconds === 0;
    if (startBtn) startBtn.disabled = this._isRunning || isComplete;
    if (stopBtn)  stopBtn.disabled  = !this._isRunning;
  },

  /**
   * Format seconds → MM:SS or HH:MM:SS depending on whether hours > 0.
   */
  _formatTime(totalSeconds) {
    const hh = Math.floor(totalSeconds / 3600);
    const mm = Math.floor((totalSeconds % 3600) / 60);
    const ss = totalSeconds % 60;
    const mmStr = String(mm).padStart(2, '0');
    const ssStr = String(ss).padStart(2, '0');
    if (hh > 0) {
      return String(hh).padStart(2, '0') + ':' + mmStr + ':' + ssStr;
    }
    return mmStr + ':' + ssStr;
  },

  // ── Tick & completion ────────────────────────────────────

  _tick() {
    if (this._remainingSeconds <= 0) return;
    this._remainingSeconds--;
    this._render();
    if (this._remainingSeconds === 0) {
      this._isRunning = false;
      clearInterval(this._intervalId);
      this._intervalId = null;
      this._onComplete();
    }
  },

  _onComplete() {
    // Stop the RAF loop
    this._stopRaf();

    const banner = document.getElementById('timer-complete-banner');
    if (banner) {
      banner.hidden = false;
      banner.textContent = "✨ Time's up! Great work!";
    }
    const displayEl = document.getElementById('timer-display');
    if (displayEl) displayEl.classList.add('timer--complete');

    // Render to update button states (start & stop both disabled)
    this._render();

    // Set bar to exactly 100% + green
    const bar = document.getElementById('timer-progress-bar');
    if (bar) {
      bar.style.width = '100%';
      bar.style.backgroundColor = 'var(--color-success)';
    }

    // Calm & chill alarm — soft singing bowl chime (3 gentle bell tones)
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Play 3 soft bell tones with gentle decay
      const tones = [
        { freq: 528, startAt: 0,   duration: 3.5 },
        { freq: 396, startAt: 0.6, duration: 3.0 },
        { freq: 432, startAt: 1.2, duration: 4.0 },
      ];

      tones.forEach(({ freq, startAt, duration }) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();

        // Slight detune for warmth
        const detune = ctx.createOscillator();
        const detuneGain = ctx.createGain();
        detune.type = 'sine';
        detune.frequency.setValueAtTime(freq * 1.002, ctx.currentTime + startAt);
        detuneGain.gain.setValueAtTime(0.04, ctx.currentTime + startAt);
        detuneGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);
        detune.connect(detuneGain);
        detuneGain.connect(ctx.destination);
        detune.start(ctx.currentTime + startAt);
        detune.stop(ctx.currentTime + startAt + duration);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);

        // Soft attack, long gentle decay — like a singing bowl
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
        gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startAt);
        osc.stop(ctx.currentTime + startAt + duration);
      });
    } catch (_e) {
      // Web Audio unavailable — silent fallback
    }
  },
};

/* ============================================================
 * TodoListWidget
 * Full task CRUD with localStorage persistence.
 * Requirements: 3.x, 4.x, 5.x, 6.x
 * ============================================================ */
const TodoListWidget = {
  STORAGE_KEY: 'todo-dashboard-tasks',
  _tasks: [],
  _sortOrder: 'newest', // newest | oldest | az | za | completed | uncompleted

  init() {
    this._loadFromStorage();
    this._renderList();
    this._bindFormEvents();
    this._bindSortControl();
  },

  _bindSortControl() {
    const select = document.getElementById('todo-sort-select');
    if (!select) return;
    select.value = this._sortOrder;
    select.addEventListener('change', () => {
      this._sortOrder = select.value;
      this._renderList();
    });
  },

  /**
   * Returns a sorted copy of _tasks without mutating the original array.
   * Original order (insertion) is preserved in _tasks for storage.
   */
  _getSortedTasks() {
    const copy = [...this._tasks];
    switch (this._sortOrder) {
      case 'newest':
        return copy.sort((a, b) => b.createdAt - a.createdAt);
      case 'oldest':
        return copy.sort((a, b) => a.createdAt - b.createdAt);
      case 'az':
        return copy.sort((a, b) => a.description.localeCompare(b.description));
      case 'za':
        return copy.sort((a, b) => b.description.localeCompare(a.description));
      case 'completed':
        return copy.sort((a, b) => Number(b.completed) - Number(a.completed));
      case 'uncompleted':
        return copy.sort((a, b) => Number(a.completed) - Number(b.completed));
      default:
        return copy;
    }
  },

  _bindFormEvents() {
    const form    = document.getElementById('todo-form');
    const input   = document.getElementById('todo-input');
    const validEl = document.getElementById('todo-validation');

    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = input ? input.value : '';
      const trimmed = this._validateDescription(raw, 500);
      if (trimmed === null) {
        if (validEl) {
          validEl.textContent = 'Task description cannot be empty.';
          // Clear message when user starts typing again
          const clearMsg = () => { validEl.textContent = ''; input.removeEventListener('input', clearMsg); };
          input.addEventListener('input', clearMsg);
        }
        return;
      }
      if (validEl) validEl.textContent = '';
      this.addTask(trimmed);
      if (input) input.value = '';
    });
  },

  _validateDescription(text, maxLen) {
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (trimmed.length === 0) return null;
    return trimmed.slice(0, maxLen);
  },

  addTask(description) {
    // Prevent duplicate — case-insensitive trim comparison
    const isDuplicate = this._tasks.some(
      t => t.description.trim().toLowerCase() === description.trim().toLowerCase()
    );
    if (isDuplicate) {
      NotificationUtil.show('Task already exists.', 'warning', 3000);
      return;
    }

    const task = {
      id:          (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(),
      description: description,
      completed:   false,
      createdAt:   Date.now(),
    };
    this._tasks.push(task);
    const saved = this._saveToStorage();
    if (!saved) {
      this._tasks.pop(); // rollback
      NotificationUtil.show('Could not save task. Storage may be full.', 'error', 5000);
      return;
    }
    this._renderList();
  },

  editTask(id, newDescription) {
    const idx = this._tasks.findIndex(t => t.id === id);
    if (idx === -1) return;

    const trimmed = this._validateDescription(newDescription, 200);
    if (trimmed === null) return;

    // Prevent duplicate — ignore the task being edited itself
    const isDuplicate = this._tasks.some(
      t => t.id !== id && t.description.trim().toLowerCase() === trimmed.trim().toLowerCase()
    );
    if (isDuplicate) {
      NotificationUtil.show('A task with that name already exists.', 'warning', 3000);
      return;
    }

    const original = this._tasks[idx].description;
    this._tasks[idx].description = trimmed;

    const saved = this._saveToStorage();
    if (!saved) {
      this._tasks[idx].description = original; // rollback
      NotificationUtil.show('Could not save edit. Storage may be full.', 'error', 5000);
    }
    this._renderList();
  },

  toggleComplete(id) {
    const idx = this._tasks.findIndex(t => t.id === id);
    if (idx === -1) return;

    const prev = this._tasks[idx].completed;
    this._tasks[idx].completed = !prev;

    const saved = this._saveToStorage();
    if (!saved) {
      this._tasks[idx].completed = prev; // rollback
      NotificationUtil.show('Could not save status change. Storage may be full.', 'error', 5000);
    }
    this._renderList();
  },

  deleteTask(id) {
    const idx = this._tasks.findIndex(t => t.id === id);
    if (idx === -1) return;

    const removed = this._tasks.splice(idx, 1)[0];
    const saved = this._saveToStorage();
    if (!saved) {
      this._tasks.splice(idx, 0, removed); // rollback
      NotificationUtil.show('Could not delete task. Storage may be full.', 'error', 5000);
    }
    this._renderList();
  },

  _loadFromStorage() {
    const data = StorageUtil.load(this.STORAGE_KEY);
    if (data === null) {
      this._tasks = [];
      return;
    }
    if (!Array.isArray(data)) {
      this._tasks = [];
      NotificationUtil.show('Task data was corrupted and has been reset.', 'warning', 5000);
      return;
    }
    this._tasks = data;
  },

  _saveToStorage() {
    return StorageUtil.save(this.STORAGE_KEY, this._tasks);
  },

  _renderList() {
    const listEl = document.getElementById('todo-list');
    if (!listEl) return;

    listEl.innerHTML = '';

    if (this._tasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'todo-list__empty';
      empty.textContent = 'No tasks yet. Add one above!';
      listEl.appendChild(empty);
      return;
    }

    this._getSortedTasks().forEach(task => {
      listEl.appendChild(this._renderTask(task));
    });
  },

  _renderTask(task) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (task.completed ? ' todo-item--completed' : '');
    li.dataset.id = task.id;

    // Completion toggle checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-item__checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark task complete');
    checkbox.addEventListener('change', () => this.toggleComplete(task.id));

    // Task text
    const textSpan = document.createElement('span');
    textSpan.className = 'todo-item__text';
    textSpan.textContent = task.description;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'todo-item__btn todo-item__btn--edit';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.addEventListener('click', () => this._startEditUI(task.id, li, textSpan));

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'todo-item__btn todo-item__btn--delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(textSpan);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    return li;
  },

  _startEditUI(id, li, textSpan) {
    const task = this._tasks.find(t => t.id === id);
    if (!task) return;

    // Replace text span with input
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-item__edit-input';
    input.value = task.description;
    input.maxLength = 200;
    input.setAttribute('aria-label', 'Edit task description');
    textSpan.replaceWith(input);
    input.focus();
    input.select();

    // Replace edit button with confirm + cancel
    const editBtn = li.querySelector('.todo-item__btn--edit');

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'todo-item__btn todo-item__btn--confirm';
    confirmBtn.textContent = 'Save';
    confirmBtn.setAttribute('aria-label', 'Save edit');

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'todo-item__btn todo-item__btn--cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.setAttribute('aria-label', 'Cancel edit');

    editBtn.replaceWith(confirmBtn);
    li.insertBefore(cancelBtn, confirmBtn.nextSibling);

    const commit = () => {
      this.editTask(id, input.value);
    };

    const cancel = () => {
      this._renderList(); // restore original view
    };

    confirmBtn.addEventListener('click', commit);
    cancelBtn.addEventListener('click',  cancel);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter')  commit();
      if (e.key === 'Escape') cancel();
    });
  },
};

/* ============================================================
 * QuickLinksWidget
 * Manage and display user-defined shortcut links.
 * Requirements: 7.x, 8.x
 * ============================================================ */
const QuickLinksWidget = {
  STORAGE_KEY: 'todo-dashboard-links',
  _links: [],

  init() {
    this._loadFromStorage();
    this._renderPanel();
    this._bindFormEvents();
  },

  _bindFormEvents() {
    const form        = document.getElementById('links-form');
    const labelInput  = document.getElementById('link-label-input');
    const urlInput    = document.getElementById('link-url-input');
    const labelValEl  = document.getElementById('link-label-validation');
    const urlValEl    = document.getElementById('link-url-validation');

    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const label = labelInput ? labelInput.value.trim() : '';
      const url   = urlInput   ? urlInput.value.trim()   : '';

      if (label.length === 0) {
        if (labelValEl) labelValEl.textContent = 'Label cannot be empty.';
        valid = false;
      } else {
        if (labelValEl) labelValEl.textContent = '';
      }

      if (!this._validateUrl(url)) {
        if (urlValEl) urlValEl.textContent = 'URL must start with http:// or https://';
        valid = false;
      } else {
        if (urlValEl) urlValEl.textContent = '';
      }

      if (!valid) return;

      this.addLink(label.slice(0, 50), url);
      if (labelInput) labelInput.value = '';
      if (urlInput)   urlInput.value   = '';
    });
  },

  _validateUrl(url) {
    if (typeof url !== 'string') return false;
    return url.startsWith('http://') || url.startsWith('https://');
  },

  addLink(label, url) {
    const link = {
      id:    (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(),
      label: label,
      url:   url,
    };
    this._links.push(link);
    const saved = this._saveToStorage();
    if (!saved) {
      this._links.pop(); // rollback
      NotificationUtil.show('Could not save link. Storage may be full.', 'error', 5000);
      return;
    }
    this._renderPanel();
  },

  deleteLink(id) {
    const idx = this._links.findIndex(l => l.id === id);
    if (idx === -1) return;

    const removed = this._links.splice(idx, 1)[0];
    const saved = this._saveToStorage();
    if (!saved) {
      this._links.splice(idx, 0, removed); // rollback
      NotificationUtil.show('Could not delete link. Storage may be full.', 'error', 5000);
    }
    this._renderPanel();
  },

  _loadFromStorage() {
    const data = StorageUtil.load(this.STORAGE_KEY);
    if (data === null) {
      this._links = [];
      return;
    }
    if (!Array.isArray(data)) {
      this._links = [];
      NotificationUtil.show('Links data was corrupted and has been reset.', 'warning', 5000);
      return;
    }
    this._links = data;
  },

  _saveToStorage() {
    return StorageUtil.save(this.STORAGE_KEY, this._links);
  },

  _renderPanel() {
    const panel = document.getElementById('links-panel');
    if (!panel) return;

    panel.innerHTML = '';

    if (this._links.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'links-panel__empty';
      empty.textContent = 'No links saved yet. Add one below!';
      panel.appendChild(empty);
      return;
    }

    this._links.forEach(link => {
      panel.appendChild(this._renderLink(link));
    });
  },

  _renderLink(link) {
    const wrapper = document.createElement('div');
    wrapper.className = 'link-item';

    const btn = document.createElement('button');
    btn.className = 'link-item__btn';
    btn.textContent = link.label;

    const isValid = this._validateUrl(link.url);
    if (!isValid) {
      btn.disabled = true;
      btn.title = 'Invalid URL';
      btn.classList.add('link-item__btn--invalid');
    } else {
      btn.addEventListener('click', () => {
        window.open(link.url, '_blank', 'noopener,noreferrer');
      });
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'link-item__delete';
    deleteBtn.textContent = '×';
    deleteBtn.setAttribute('aria-label', 'Delete link ' + link.label);
    deleteBtn.addEventListener('click', () => this.deleteLink(link.id));

    wrapper.appendChild(btn);
    wrapper.appendChild(deleteBtn);
    return wrapper;
  },
};

/* ============================================================
 * Bootstrap — DOMContentLoaded
 * Requirements: 10.1, 10.3
 * ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  StorageUtil.checkAvailability();

  if (!StorageUtil.isAvailable) {
    NotificationUtil.show(
      'localStorage is unavailable. Your data will not be saved across sessions.',
      'warning',
      0
    );
  }

  ThemeManager.init();
  SettingsDropdown.init();
  GreetingWidget.init();
  FocusTimerWidget.init();
  TodoListWidget.init();
  QuickLinksWidget.init();
});
