export const $ = (selector) => document.querySelector(selector);
export const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
export const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Timelines contain only local example data. They never call a product API.
// One cancellable timer per demo keeps replay, pause and scenario changes in sync.
export function timeline(length, render, updateButton) {
  let step = 0;
  let status = 'idle';
  let timer;
  const stopTimer = () => window.clearTimeout(timer);
  const paint = () => { render(step); updateButton(status); };
  const schedule = () => {
    stopTimer();
    timer = window.setTimeout(() => {
      step += 1;
      if (step === length - 1) status = 'complete';
      paint();
      if (status === 'running') schedule();
    }, 1750);
  };
  return {
    toggle() {
      if (status === 'running') { this.pause(); return; }
      if (status !== 'paused') step = 0;
      status = 'running'; paint(); schedule();
    },
    pause() {
      if (status !== 'running') return;
      stopTimer(); status = 'paused'; updateButton(status);
    },
    go(index) {
      stopTimer(); step = index;
      status = step === length - 1 ? 'complete' : 'idle'; paint();
    },
    reset() { this.go(0); },
  };
}

export function playbackButton(button, labels) {
  return (status) => {
    button.innerHTML = icon(status === 'running' ? 'pause' : 'play') + `<span>${labels[status]}</span>`;
    button.setAttribute('aria-label', labels[status]);
  };
}

let toastTimer;
export function notify(text) {
  const toast = $('#toast');
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.textContent = text;
  toast.classList.add('visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3000);
}

export async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    notify(successMessage);
  } catch {
    notify('复制未成功，请手动选中文本复制。');
  }
}
