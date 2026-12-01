const STORAGE_KEY = "goodtime-state-v1";

const startForm = document.querySelector("#start-form");
const activityInput = document.querySelector("#activity-input");
const sessionPanel = document.querySelector("#session-panel");
const currentActivity = document.querySelector("#current-activity");
const timerDisplay = document.querySelector("#timer-display");
const sessionStatus = document.querySelector("#session-status");
const pauseButton = document.querySelector("#pause-button");
const stopButton = document.querySelector("#stop-button");
const activityLog = document.querySelector("#activity-log");
const emptyState = document.querySelector("#empty-state");
const sessionCount = document.querySelector("#session-count");
const totalTime = document.querySelector("#total-time");
const notice = document.querySelector("#notice");

let state = loadState();
let tickHandle;

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { current: null, sessions: [] };
    const parsed = JSON.parse(saved);
    if (!parsed || !Array.isArray(parsed.sessions)) throw new Error("Saved timer data has an invalid format.");
    const current = parsed.current;
    if (current !== null && current !== undefined &&
      (typeof current.activity !== "string" || !Number.isFinite(current.createdAt) ||
        !Number.isFinite(current.elapsedMs) || current.elapsedMs < 0 ||
        (current.startedAt !== null && !Number.isFinite(current.startedAt)))) {
      throw new Error("Saved active session has an invalid format.");
    }
    return {
      current: current || null,
      sessions: parsed.sessions.filter((session) =>
        session && typeof session.activity === "string" &&
        Number.isFinite(session.durationMs) && Number.isFinite(session.endedAt)
      )
    };
  } catch (error) {
    showNotice(`Could not load saved sessions: ${error.message}`);
    return { current: null, sessions: [] };
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    notice.textContent = "";
    return true;
  } catch (error) {
    showNotice(`Could not save your session. Check browser storage: ${error.message}`);
    return false;
  }
}

function showNotice(message) {
  notice.textContent = message;
}

function getElapsedMs(session, now = Date.now()) {
  return session.elapsedMs + (session.startedAt === null ? 0 : now - session.startedAt);
}

function formatClock(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

function formatDuration(milliseconds) {
  const totalMinutes = Math.floor(milliseconds / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function formatSessionDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return formatDuration(milliseconds);
}

function renderTimer() {
  if (!state.current) {
    clearInterval(tickHandle);
    tickHandle = undefined;
    startForm.hidden = false;
    sessionPanel.hidden = true;
    return;
  }

  startForm.hidden = true;
  sessionPanel.hidden = false;
  currentActivity.textContent = state.current.activity;
  timerDisplay.textContent = formatClock(getElapsedMs(state.current));
  const paused = state.current.startedAt === null;
  sessionStatus.classList.toggle("paused", paused);
  sessionStatus.lastChild.textContent = paused ? " Paused" : " Focusing";
  pauseButton.textContent = paused ? "Resume" : "Pause";

  if (!paused && !tickHandle) {
    tickHandle = setInterval(() => {
      timerDisplay.textContent = formatClock(getElapsedMs(state.current));
    }, 250);
  } else if (paused) {
    clearInterval(tickHandle);
    tickHandle = undefined;
  }
}

function renderLog() {
  activityLog.replaceChildren();
  emptyState.hidden = state.sessions.length > 0;
  activityLog.hidden = state.sessions.length === 0;
  const sessions = state.sessions
    .map((session, index) => ({ session, index }))
    .sort((a, b) => b.session.endedAt - a.session.endedAt);
  const totalMs = sessions.reduce((sum, { session }) => sum + session.durationMs, 0);

  sessionCount.textContent = `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`;
  totalTime.textContent = formatDuration(totalMs);

  for (const { session, index } of sessions) {
    const row = document.createElement("article");
    row.className = "log-row";

    const main = document.createElement("div");
    main.className = "log-main";
    const activity = document.createElement("p");
    activity.className = "log-activity";
    activity.textContent = session.activity;
    const meta = document.createElement("div");
    meta.className = "log-meta";
    const date = document.createElement("span");
    date.textContent = new Date(session.endedAt).toLocaleDateString(undefined, {
      month: "short", day: "numeric", year: "numeric"
    });
    const separator = document.createElement("span");
    separator.className = "separator";
    separator.textContent = "·";
    const time = document.createElement("span");
    time.textContent = new Date(session.endedAt).toLocaleTimeString(undefined, {
      hour: "numeric", minute: "2-digit"
    });
    meta.append(date, separator, time);
    main.append(activity, meta);

    const duration = document.createElement("span");
    duration.className = "log-duration";
    duration.textContent = formatSessionDuration(session.durationMs);
    const deleteButton = document.createElement("button");
    deleteButton.className = "log-delete";
    deleteButton.type = "button";
    deleteButton.dataset.sessionIndex = String(index);
    deleteButton.setAttribute("aria-label", `Delete ${session.activity} session`);
    deleteButton.title = "Delete session";
    deleteButton.textContent = "×";
    row.append(main, duration, deleteButton);
    activityLog.append(row);
  }
}

activityLog.addEventListener("click", (event) => {
  const button = event.target.closest(".log-delete");
  if (!button) return;
  const index = Number(button.dataset.sessionIndex);
  if (!Number.isInteger(index) || index < 0 || index >= state.sessions.length) return;
  const session = state.sessions[index];
  if (!window.confirm(`Delete the "${session.activity}" session? This cannot be undone.`)) return;
  state.sessions.splice(index, 1);
  saveState();
  renderLog();
});

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const activity = activityInput.value.trim();
  if (!activity) {
    activityInput.focus();
    return;
  }
  const now = Date.now();
  state.current = { activity, createdAt: now, startedAt: now, elapsedMs: 0 };
  saveState();
  renderTimer();
});

pauseButton.addEventListener("click", () => {
  if (!state.current) return;
  if (state.current.startedAt === null) {
    state.current.startedAt = Date.now();
  } else {
    state.current.elapsedMs = getElapsedMs(state.current);
    state.current.startedAt = null;
  }
  saveState();
  renderTimer();
});

stopButton.addEventListener("click", () => {
  if (!state.current) return;
  const endedAt = Date.now();
  state.sessions.push({
    activity: state.current.activity,
    startedAt: state.current.createdAt,
    endedAt,
    durationMs: getElapsedMs(state.current, endedAt)
  });
  state.current = null;
  saveState();
  renderTimer();
  renderLog();
  activityInput.value = "";
});

renderTimer();
renderLog();
