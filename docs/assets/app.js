const $ = (selector) => document.querySelector(selector);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Timelines contain only local example data. They never call a product API.
// One cancellable timer per demo keeps replay, pause and scenario changes in sync.
function timeline(length, render, updateButton) {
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

function playbackButton(button, labels) {
  return (status) => {
    button.innerHTML = icon(status === 'running' ? 'pause' : 'play') + `<span>${labels[status]}</span>`;
    button.setAttribute('aria-label', labels[status]);
  };
}

const missionScenarios = {
  login: {
    channel: '# 登录问题修复', brief: '修复登录页报错，检查权限边界，补上回归测试。',
    lead: '我来安排：开发定位问题，评审检查权限边界，测试补回归用例。大家在这个频道同步结果。',
    devWorking: '正在复现登录失败，检查请求参数和会话状态。',
    devDone: '已补齐会话过期时的处理，修复后的登录流程可以继续使用。',
    review: '已检查异常和权限边界，过期会话不会沿用之前的登录状态。',
    test: '登录成功、会话过期和错误密码的回归测试已通过。',
    summary: '修复、评审和回归检查都已完成。改动与验证结论已整理，等你验收。',
  },
  release: {
    channel: '# 新版本发布', brief: '整理本次发布的变更，检查兼容性，验证后生成发布说明。',
    lead: '开发整理变更，评审确认兼容性，测试验证关键流程。我来收拢发布说明和检查结果。',
    devWorking: '正在对比版本改动，整理新增能力与升级步骤。',
    devDone: '已整理本次变更和升级步骤，旧配置仍可沿用。',
    review: '已检查兼容性与文档，升级注意事项已补充到说明中。',
    test: '关键工作流程回归通过，发布前的检查结果已记录。',
    summary: '变更说明、升级步骤和验证结果都已准备好，可以审阅这次发布。',
  },
};

let missionScenario = 'login';
const people = {
  human: { label: '你', tool: '', initial: '你', type: '' },
  lead: { label: '主控', tool: 'Claude', initial: 'A', type: 'lead' },
  dev: { label: '开发', tool: 'Codex', initial: 'C', type: 'dev' },
  review: { label: '评审', tool: 'Claude', initial: 'A', type: 'review' },
  test: { label: '测试', tool: 'Kimi', initial: 'K', type: 'test' },
};
function message(who, body, status = '') {
  const person = people[who];
  return `<div class="chat-message"><span class="message-avatar ${person.type}" aria-hidden="true">${person.initial}</span><div class="message-content"><div class="message-meta"><strong>${person.label}</strong><small>${person.tool}</small></div><p>${escape(body)}</p>${status ? `<span class="message-status">${icon('check')}${escape(status)}</span>` : ''}</div></div>`;
}
function renderMission(step) {
  const scene = missionScenarios[missionScenario];
  $('#mission-channel').textContent = scene.channel;
  $('.mock-channel.selected').textContent = scene.channel;
  $('#mission-brief').textContent = scene.brief;
  $('#mission-status').textContent = ['等待开始', '团队协作中', '交叉检查中', '等待你验收'][step];
  const messages = [message('human', `@主控 ${scene.brief}`)];
  if (step >= 1) messages.push(message('lead', scene.lead));
  if (step === 1) messages.push(message('dev', scene.devWorking));
  if (step >= 2) {
    messages.push(message('dev', scene.devDone, '修复已完成'));
    messages.push(message('review', scene.review, '评审通过'));
    messages.push(message('test', scene.test, '验证通过'));
  }
  if (step === 3) messages.push(message('lead', scene.summary, '交付材料已整理'));
  $('#mission-messages').innerHTML = messages.join('');
  $('#mission-composer').textContent = step === 3 ? '继续补充要求，或开始下一件事' : '让大家一起处理这个问题';
  document.querySelectorAll('#mission-steps button').forEach((button) => {
    if (Number(button.dataset.step) === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  const chat = $('#mission-messages');
  chat.scrollTop = step ? chat.scrollHeight : 0;
}
const mission = timeline(4, renderMission, playbackButton($('#mission-run'), {
  idle: '开始协作演示', running: '暂停演示', paused: '继续协作演示', complete: '再演示一次',
}));
$('#mission-run').addEventListener('click', () => mission.toggle());
$('#mission-scenario').addEventListener('change', (event) => { missionScenario = event.target.value; mission.reset(); });
document.querySelectorAll('#mission-steps button').forEach((button) => button.addEventListener('click', () => mission.go(Number(button.dataset.step))));
mission.reset();

const witdenScenarios = {
  feishu: {
    origin: '飞书 · 项目群',
    request: '@Lin 整理本周项目进展，生成一份周报发到群里。',
    file: 'weekly-report.md',
    working: '$ 汇总本话题的项目进展\n$ 整理待办与风险\n$ 写入 weekly-report.md',
    finished: '$ weekly-report.md 已生成\n$ 返回飞书项目群\n✓ 周报已就绪',
    reply: '本周进展、待办和风险已整理到周报，结果已回复到飞书项目群。',
  },
  slack: {
    origin: 'Slack · #release',
    request: '@Lin 对比这次版本变更，帮我们起草一份发布说明。',
    file: 'release-notes.md',
    working: '$ 读取项目变更记录\n$ 整理功能与升级说明\n$ 写入 release-notes.md',
    finished: '$ release-notes.md 已生成\n$ 返回 Slack #release\n✓ 发布说明已就绪',
    reply: '发布说明草稿已生成，变更摘要和升级注意事项已回复到 Slack #release。',
  },
  github: {
    origin: 'GitHub · Issue #128',
    request: '@Lin 复现这个登录问题，修复后补上回归测试。',
    file: 'login.test.ts',
    working: '$ 在虚拟电脑中复现问题\n$ 修改登录处理逻辑\n$ 执行回归测试',
    finished: '$ 回归测试通过\n$ 整理改动与验证结果\n✓ 返回 Issue #128',
    reply: '问题已复现并修复，回归检查通过。改动和验证结果已回复到原来的 Issue。',
  },
};
let witdenSource = 'feishu';
function renderWitden(step) {
  const scene = witdenScenarios[witdenSource];
  $('#witden-origin').textContent = scene.origin;
  $('#witden-request').textContent = scene.request;
  $('#witden-file').textContent = scene.file;
  $('#witden-file-status').textContent = ['等待任务', '正在处理', '成果已生成'][step];
  $('#witden-log').textContent = [ '$ 等待接收团队消息', scene.working, scene.finished ][step];
  const result = $('#witden-result');
  result.classList.toggle('complete', step === 2);
  result.innerHTML = icon('check') + `<span>${escape(step === 2 ? scene.reply : '工作完成后，结果会回到发起消息的地方。')}</span>`;
  $('.computer').classList.toggle('working', step === 1);
  $('.computer').classList.toggle('complete', step === 2);
  document.querySelectorAll('#witden-progress>span').forEach((label, index) => label.classList.toggle('active', index <= step));
  document.querySelectorAll('.source-option').forEach((button) => {
    const selected = button.dataset.source === witdenSource;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('selected', selected);
  });
}
const witden = timeline(3, renderWitden, playbackButton($('#witden-run'), {
  idle: '让 Lin 开始工作', running: '暂停演示', paused: '继续工作演示', complete: '再演示一次',
}));
$('#witden-run').addEventListener('click', () => witden.toggle());
document.querySelectorAll('.source-option').forEach((button) => button.addEventListener('click', () => { witdenSource = button.dataset.source; witden.reset(); }));
witden.reset();

let motionPaused = reducedMotion.matches;
function setHeroMotion() {
  document.body.classList.toggle('motion-paused', motionPaused || document.hidden);
  const button = $('#motion-toggle');
  button.setAttribute('aria-pressed', String(motionPaused));
  button.setAttribute('aria-label', motionPaused ? '播放流程动画' : '暂停流程动画');
  button.innerHTML = icon(motionPaused ? 'play' : 'pause') + `<span>${motionPaused ? '播放动画' : '暂停动画'}</span>`;
}
$('#motion-toggle').addEventListener('click', () => { motionPaused = !motionPaused; setHeroMotion(); });
reducedMotion.addEventListener('change', (event) => { motionPaused = event.matches; setHeroMotion(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { mission.pause(); witden.pause(); }
  setHeroMotion();
});
setHeroMotion();

let toastTimer;
function notify(text) {
  window.clearTimeout(toastTimer);
  $('#toast').textContent = text;
  $('#toast').classList.add('visible');
  toastTimer = window.setTimeout(() => $('#toast').classList.remove('visible'), 3000);
}
$('#copy-install').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('uv sync && uv run mc serve');
    notify('启动命令已复制，请在 MissionCrew 仓库目录运行。');
  } catch {
    notify('复制未成功，请手动选中上方命令复制。');
  }
});
