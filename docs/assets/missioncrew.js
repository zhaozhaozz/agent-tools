import { $, copyText } from './demo-core.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupLiveDemo(root) {
  const beats = [...root.querySelectorAll('[data-beat]')];
  if (!beats.length) return null;
  const statusEl = root.querySelector('[data-status]');
  const wsEl = root.querySelector('[data-ws-badge]');
  const stream = root.querySelector('[data-stream]');
  const typingBar = root.querySelector('[data-typing]');
  const typingText = root.querySelector('[data-typing-text]');
  const defaultWs = wsEl ? wsEl.textContent : '';

  let timer;
  let visible = false;
  let index = 0;

  const clearTimer = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };

  const hideTyping = () => {
    if (typingBar) typingBar.classList.remove('active');
  };

  const showTyping = (text) => {
    if (!typingBar || !typingText || !text) return;
    typingText.textContent = text;
    typingBar.classList.add('active');
  };

  const applyUpTo = (lastIndex) => {
    let latestWs = defaultWs;
    let latestStatus = '';
    beats.forEach((beat, i) => {
      const shown = i <= lastIndex;
      beat.classList.toggle('is-shown', shown);
      if (shown) {
        if (beat.dataset.ws) latestWs = beat.dataset.ws;
        if (beat.dataset.statusText) latestStatus = beat.dataset.statusText;
      }
    });
    if (wsEl) wsEl.textContent = latestWs;
    if (statusEl && latestStatus) statusEl.textContent = latestStatus;
    if (stream) {
      stream.scrollTop = lastIndex === 0 ? 0 : stream.scrollHeight;
    }
  };

  const showAllStatic = () => {
    clearTimer();
    hideTyping();
    root.classList.remove('is-animated');
    applyUpTo(beats.length - 1);
  };

  const stepForward = () => {
    if (!visible || document.hidden || reducedMotion.matches) return;
    const next = index + 1;
    if (next >= beats.length) {
      hideTyping();
      timer = window.setTimeout(() => {
        if (!visible || document.hidden || reducedMotion.matches) return;
        index = 0;
        applyUpTo(0);
        timer = window.setTimeout(stepForward, 1500);
      }, 5200);
      return;
    }

    const nextBeat = beats[next];
    const hint = nextBeat.dataset.thinking;
    if (hint) {
      showTyping(hint);
      timer = window.setTimeout(() => {
        if (!visible || document.hidden || reducedMotion.matches) return;
        hideTyping();
        index = next;
        applyUpTo(index);
        timer = window.setTimeout(stepForward, 1650);
      }, 1150);
    } else {
      index = next;
      applyUpTo(index);
      timer = window.setTimeout(stepForward, 1650);
    }
  };

  const start = () => {
    if (reducedMotion.matches) {
      showAllStatic();
      return;
    }
    root.classList.add('is-animated');
    clearTimer();
    hideTyping();
    index = 0;
    applyUpTo(0);
    timer = window.setTimeout(stepForward, 1300);
  };

  const pause = () => {
    clearTimer();
    hideTyping();
  };

  if (reducedMotion.matches) {
    showAllStatic();
  } else {
    root.classList.add('is-animated');
    applyUpTo(0);
  }

  return {
    setVisible(isVisible) {
      if (visible === isVisible) return;
      visible = isVisible;
      if (visible && !document.hidden) start();
      else pause();
    },
    onMotionChange() {
      if (reducedMotion.matches) showAllStatic();
      else if (visible && !document.hidden) start();
    },
    onVisibilityChange() {
      if (document.hidden) pause();
      else if (visible && !reducedMotion.matches) start();
    },
  };
}

const controllers = [...document.querySelectorAll('[data-live-demo]')]
  .map((el) => ({ el, ctrl: setupLiveDemo(el) }))
  .filter((item) => item.ctrl);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const match = controllers.find((item) => item.el === entry.target);
        if (match) match.ctrl.setVisible(entry.isIntersecting);
      });
    },
    { threshold: 0.16 },
  );
  controllers.forEach(({ el }) => observer.observe(el));
} else {
  controllers.forEach(({ ctrl }) => ctrl.setVisible(true));
}

reducedMotion.addEventListener('change', () => {
  controllers.forEach(({ ctrl }) => ctrl.onMotionChange());
});

document.addEventListener('visibilitychange', () => {
  controllers.forEach(({ ctrl }) => ctrl.onVisibilityChange());
});

$('#copy-agent-prompt')?.addEventListener('click', () => {
  copyText($('#agent-prompt-text').textContent.trim(), '安装提示词已复制，直接发送给你的 Agent CLI 即可。');
});

$('#copy-mc-install')?.addEventListener('click', () => {
  copyText($('#mc-install-code').textContent.trim(), '安装与启动命令已复制，在终端运行即可。');
});
