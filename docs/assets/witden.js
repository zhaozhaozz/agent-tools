import { $, copyText, escape, icon, playbackButton, timeline } from './demo-core.js';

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
document.addEventListener('visibilitychange', () => { if (document.hidden) witden.pause(); });
witden.reset();

$('#copy-witden-deploy')?.addEventListener('click', () => {
  copyText($('#witden-deploy-code').textContent.trim(), 'Docker Compose 启动命令已复制。');
});
