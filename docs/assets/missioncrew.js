const $ = (selector) => document.querySelector(selector);

let toastTimer;
function notify(text) {
  window.clearTimeout(toastTimer);
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3000);
}

async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    notify(successMessage);
  } catch {
    notify('复制未成功，请手动选中文本复制。');
  }
}

// Scenario tabs
function activateScenario(name) {
  document.querySelectorAll('[data-sc-tab]').forEach((tab) => {
    const active = tab.dataset.scTab === name;
    tab.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.scenario-panel').forEach((panel) => {
    panel.hidden = panel.id !== `sc-panel-${name}`;
  });
}

document.querySelectorAll('[data-sc-tab]').forEach((tab) => {
  tab.addEventListener('click', () => activateScenario(tab.dataset.scTab));
});

// Copy buttons
$('#copy-agent-prompt')?.addEventListener('click', () => {
  const prompt = $('#agent-prompt-text').textContent.trim();
  copyText(prompt, '安装提示词已复制，直接发送给你的 Agent CLI 即可。');
});

$('#copy-mc-install')?.addEventListener('click', () => {
  const cmd = $('#mc-install-code').textContent.trim();
  copyText(cmd, '安装与启动命令已复制，在终端运行即可。');
});

// Lightbox for real screenshots
const lightbox = $('#lightbox');
const lightboxImg = $('#lightbox-img');
const lightboxCaption = $('#lightbox-caption');

function openLightbox(src, caption) {
  if (!lightbox || !src) return;
  lightboxImg.src = src;
  lightboxImg.alt = caption || 'MissionCrew 实拍截图';
  lightboxCaption.textContent = caption || '';
  if (typeof lightbox.showModal === 'function') lightbox.showModal();
  else lightbox.setAttribute('open', '');
}

function closeLightbox() {
  if (!lightbox) return;
  if (typeof lightbox.close === 'function') lightbox.close();
  else lightbox.removeAttribute('open');
}

document.querySelectorAll('[data-zoom-src]').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    openLightbox(trigger.dataset.zoomSrc, trigger.dataset.zoomCaption || '');
  });
});

$('#lightbox-close')?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
