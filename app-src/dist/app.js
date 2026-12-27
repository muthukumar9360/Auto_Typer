const STORAGE_KEY = 'autotyper_code_v2';

const codeInput = document.getElementById('code-input');
const statsEl = document.getElementById('stats');
const statusBadge = document.getElementById('status-badge');
const pasteBtn = document.getElementById('paste-btn');
const clearBtn = document.getElementById('clear-btn');
const actionBtn = document.getElementById('action-btn');

let isTyping = false;
let countdownTimer = null;

function updateStats() {
  const val = codeInput.value;
  const lines = val ? val.split(/\r\n|\r|\n/).length : 0;
  statsEl.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'} \u00b7 ${val.length} chars`;
}

function setStatus(text, type) {
  statusBadge.textContent = text;
  statusBadge.className = `badge badge-${type}`;
}

function setIdleUI() {
  isTyping = false;
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  actionBtn.textContent = 'Start Typing (F9)';
  actionBtn.className = 'btn btn-primary';
  codeInput.disabled = false;
  pasteBtn.disabled = false;
  clearBtn.disabled = false;
}

function setActiveUI() {
  isTyping = true;
  actionBtn.textContent = 'Stop Typing (F9)';
  actionBtn.className = 'btn btn-danger';
  codeInput.disabled = true;
  pasteBtn.disabled = true;
  clearBtn.disabled = true;
}

async function startTyping(delaySecs = 0) {
  const text = codeInput.value;
  if (!text) {
    setStatus('Paste code first', 'stopped');
    return;
  }
  if (!window.electron) {
    alert('Auto typing is available only in the desktop app.');
    return;
  }

  setActiveUI();

  if (delaySecs > 0) {
    let remaining = delaySecs;
    setStatus(`Starting in ${remaining}s...`, 'typing');
    const cancelled = await new Promise((resolve) => {
      countdownTimer = setInterval(() => {
        if (!isTyping) {
          clearInterval(countdownTimer);
          countdownTimer = null;
          resolve(true);
          return;
        }
        remaining--;
        if (remaining <= 0) {
          clearInterval(countdownTimer);
          countdownTimer = null;
          resolve(false);
        } else {
          setStatus(`Starting in ${remaining}s...`, 'typing');
        }
      }, 1000);
    });

    if (cancelled || !isTyping) {
      setIdleUI();
      setStatus('Stopped', 'stopped');
      return;
    }
  }

  setStatus('Typing...', 'typing');
  try {
    const res = await window.electron.startTyping(text, 0);
    if (res && res.success) {
      setStatus('Completed', 'done');
    } else if (res && res.cancelled) {
      setStatus('Stopped', 'stopped');
    } else {
      setStatus('Error', 'stopped');
    }
  } catch (err) {
    console.error(err);
    setStatus('Error', 'stopped');
  } finally {
    setIdleUI();
  }
}

async function stopTyping() {
  isTyping = false;
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (window.electron) {
    try {
      await window.electron.stopTyping();
    } catch (err) {
      console.error(err);
    }
  }
  setIdleUI();
  setStatus('Stopped', 'stopped');
}

// Load saved code
const saved = localStorage.getItem(STORAGE_KEY);
if (saved !== null) {
  codeInput.value = saved;
}
updateStats();

codeInput.addEventListener('input', () => {
  localStorage.setItem(STORAGE_KEY, codeInput.value);
  updateStats();
});

// Support Tab key inside textarea
codeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    codeInput.value = codeInput.value.substring(0, start) + '    ' + codeInput.value.substring(end);
    codeInput.selectionStart = codeInput.selectionEnd = start + 4;
    localStorage.setItem(STORAGE_KEY, codeInput.value);
    updateStats();
  }
});

pasteBtn.addEventListener('click', async () => {
  try {
    const clip = await navigator.clipboard.readText();
    if (clip) {
      codeInput.value = clip;
      localStorage.setItem(STORAGE_KEY, clip);
      updateStats();
      setStatus('Ready', 'ready');
    }
  } catch (err) {
    codeInput.focus();
  }
});

clearBtn.addEventListener('click', () => {
  codeInput.value = '';
  localStorage.removeItem(STORAGE_KEY);
  updateStats();
  setStatus('Ready', 'ready');
  codeInput.focus();
});

actionBtn.addEventListener('click', () => {
  if (isTyping) {
    stopTyping();
  } else {
    startTyping(0);
  }
});

if (window.electron) {
  window.electron.onHotkeyStart(() => {
    if (isTyping) {
      stopTyping();
    } else {
      // Instant start when triggered via global F9 hotkey
      startTyping(0);
    }
  });
}
