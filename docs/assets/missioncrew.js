import { $, copyText, escape, icon, playbackButton, timeline } from './demo-core.js';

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
document.addEventListener('visibilitychange', () => { if (document.hidden) mission.pause(); });
mission.reset();

// Real screenshot scenario tabs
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
  copyText($('#agent-prompt-text').textContent.trim(), '安装提示词已复制，直接发送给你的 Agent CLI 即可。');
});

$('#copy-mc-install')?.addEventListener('click', () => {
  copyText($('#mc-install-code').textContent.trim(), '安装与启动命令已复制，在终端运行即可。');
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
