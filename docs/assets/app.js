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
  parallel: {
    channel: '# 订单接口变慢',
    brief: '默认无主控：同时 @claude、@codex 排查 P99 变慢，再接力修复、检视与补回归测试。',
    claudeRole: '默认',
    mention: '@claude @codex',
    composerIdle: '输入 @ 选择一个或多个角色并行执行',
    composerDone: '继续 @ 任意角色接力，无需复制粘贴上下文',
    triggerWho: 'human',
    triggerText: '@claude @codex 订单列表接口 /api/orders 的 P99 从 200ms 涨到 2s，各自看看可能是什么原因。',
    step1: [
      { who: 'claude', text: '看了 api/orders.py 近期提交：list_orders 对 order.items 懒加载，一页 50 条触发 51 次 SQL（N+1 查询）。' },
      { who: 'codex', text: '同意 N+1 的判断，另外 orders.created_at 缺少索引，按时间倒序分页走了 120 万行全表扫描。' },
    ],
    step2: [
      { who: 'claude', text: '已在独立 worktree fix/orders-perf 改用 selectinload 预加载并补上索引迁移，P99 降到 140ms。', status: 'Worktree 修复完成' },
      { who: 'codex', text: '检视通过：大表迁移已改为 CREATE INDEX CONCURRENTLY 避免锁表，本地 local-ci 全部通过。', status: '交叉检视通过' },
      { who: 'kimi', text: '补齐空列表、恰好一页、跨页游标与并发下单 4 组边界用例，全部通过。', status: '回归测试通过' },
    ],
    step3: { who: 'claude', text: '排查根因与索引建议已沉淀至项目文档 reports/orders-p99.md（存在 ~/.missioncrew/，业务代码仓零侵入）。', status: '文档已沉淀' },
  },
  github: {
    channel: '# issue-231-退款库存回滚',
    brief: '有主控 + GitHub 轮询：无需公网 IP，捕捉新 Issue 自动唤醒 @claude 按准则闭环交付。',
    claudeRole: '主控',
    mention: '@claude',
    composerIdle: '有主控模式下，不 @ 也默认交给主控按准则编排',
    composerDone: '随时插一句补充要求，或查看 PR 与更新后的本地 Skill',
    triggerWho: 'bot',
    triggerText: '@claude 收到 GitHub 新 Issue #231「退款成功后商品库存没有回滚」，请按 dev-workflow 复现修复并提 PR。',
    step1: [
      { who: 'claude', text: '已收到事件通知。按 dev-workflow 准则派发 @codex 在独立 worktree 复现 #231、修复并跑通本地 local-ci。' },
      { who: 'codex', text: '正在 worktree 复现退款路径，检查 refunds/service.py 的状态回调与库存扣减逻辑。' },
    ],
    step2: [
      { who: 'codex', text: 'on_refund_succeeded() 漏调 inventory.release()；已补齐含部分退款逻辑、跑通 local-ci 并创建 PR #233。', status: 'PR #233 已创建' },
      { who: 'kimi', text: '已复核 PR #233：全额退款、多次部分退款与并发退款 3 组边界回归全部通过。', status: '回归验证通过' },
    ],
    step3: { who: 'claude', text: '已在原 Issue 回复 PR #233，复盘写入项目文档，并顺手把「退款路径检查库存回滚」写入本地 code-review Skill。', status: '文档与 Skill 已更新' },
  },
};

let missionScenario = 'parallel';
const people = {
  human: { label: '你', tool: '', initial: '你', type: '' },
  bot: { label: 'GitHub 轮询', tool: 'automation', initial: 'G', type: 'bot' },
  claude: { label: '@claude', tool: 'Claude Code', initial: 'C', type: 'lead' },
  codex: { label: '@codex', tool: 'Codex', initial: 'X', type: 'dev' },
  kimi: { label: '@kimi', tool: 'Kimi CLI', initial: 'K', type: 'test' },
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
  $('#role-claude-tag').textContent = scene.claudeRole;
  $('#mission-mention').textContent = scene.mention;
  $('#mission-status').textContent = ['等待开始', '多角色协作中', '修复与验证中', '已沉淀待验收'][step];
  const messages = [message(scene.triggerWho, scene.triggerText)];
  if (step >= 1) scene.step1.forEach((item) => messages.push(message(item.who, item.text, item.status)));
  if (step >= 2) scene.step2.forEach((item) => messages.push(message(item.who, item.text, item.status)));
  if (step === 3) messages.push(message(scene.step3.who, scene.step3.text, scene.step3.status));
  $('#mission-messages').innerHTML = messages.join('');
  $('#mission-composer').textContent = step === 3 ? scene.composerDone : scene.composerIdle;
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
  $('#witden-log').textContent = ['$ 等待接收团队消息', scene.working, scene.finished][step];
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

// Tab switcher between MissionCrew and witden keeps the homepage compact while both demos stay interactive.
function activateDemo(name) {
  if (name !== 'missioncrew' && name !== 'witden') return;
  if (name === 'missioncrew') witden.pause(); else mission.pause();
  document.querySelectorAll('[data-demo-tab]').forEach((tab) => {
    const active = tab.dataset.demoTab === name;
    tab.setAttribute('aria-selected', String(active));
  });
  $('#missioncrew').hidden = name !== 'missioncrew';
  $('#witden').hidden = name !== 'witden';
}
document.querySelectorAll('[data-demo-tab]').forEach((tab) => {
  tab.addEventListener('click', () => activateDemo(tab.dataset.demoTab));
});
document.querySelectorAll('[data-open-demo]').forEach((link) => {
  link.addEventListener('click', () => activateDemo(link.dataset.openDemo));
});
function syncDemoFromHash() {
  if (location.hash === '#witden') activateDemo('witden');
  else if (location.hash === '#missioncrew') activateDemo('missioncrew');
}
window.addEventListener('hashchange', syncDemoFromHash);
syncDemoFromHash();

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
const INSTALL_CMD = 'uv tool install git+https://github.com/zhaozhaozz/MissionCrew && mc start --open';
$('#copy-install').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(INSTALL_CMD);
    notify('安装与启动命令已复制，在终端运行即可（需先安装 uv）。');
  } catch {
    notify('复制未成功，请手动选中上方命令复制。');
  }
});
