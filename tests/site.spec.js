import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('the page explains the products, loads its assets and has working navigation', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./');
  await expect(page).toHaveTitle(/Agent Tools/);
  await expect(page.locator('h1')).toContainText('把工作');
  await expect(page.locator('.product-pair')).toContainText('本机 CLI');
  await expect(page.locator('.witden-teaser')).toContainText('Docker 虚拟电脑');
  await expect(page.locator('.playground-heading')).toContainText('使用示例数据');
  await page.getByRole('link', { name: '看它们怎么工作' }).click();
  await expect(page).toHaveURL(/#playground/);
  for (const product of ['missioncrew', 'witden', 'shellgate', 'dockgate', 'shell-policy', 'corespec']) {
    await expect(page.locator(`#${product}`)).toBeAttached();
  }
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px Grotesk'))).toBe(true);
  expect(errors).toEqual([]);
});

test('MissionCrew can pause, resume, inspect steps, replay and change tasks', async ({ page }) => {
  await page.goto('./#missioncrew');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-run')).toHaveText('暂停演示');
  await expect(page.locator('#mission-messages')).toContainText('正在复现');
  await page.locator('#mission-run').click();
  const paused = await page.locator('#mission-messages').innerText();
  await expect(page.locator('#mission-run')).toHaveText('继续协作演示');
  await page.waitForTimeout(1900); // exceed a frame interval to detect an uncancelled timer
  expect(await page.locator('#mission-messages').innerText()).toBe(paused);
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('等待你验收');
  await expect(page.locator('#mission-messages')).toContainText('回归测试已通过');
  await page.locator('#mission-steps button').nth(0).click();
  await expect(page.locator('#mission-status')).toHaveText('等待开始');
  await page.locator('#mission-scenario').selectOption('release');
  await expect(page.locator('#mission-channel')).toContainText('新版本发布');
  await expect(page.locator('#mission-messages')).not.toContainText('错误密码');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('等待你验收');
  await expect(page.locator('#mission-messages')).toContainText('发布说明');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('等待开始');
});

test('witden sends each source through its own computer task and returns the matching result', async ({ page }) => {
  await page.goto('./#witden');
  for (const [source, file, destination] of [ ['feishu', 'weekly-report.md', '飞书项目群'], ['slack', 'release-notes.md', 'Slack #release'], ['github', 'login.test.ts', 'Issue'] ]) {
    await page.locator(`[data-source="${source}"]`).click();
    await expect(page.locator(`[data-source="${source}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#witden-file')).toHaveText(file);
    await page.locator('#witden-run').click();
    await expect(page.locator('#witden-file-status')).toHaveText('成果已生成');
    await expect(page.locator('#witden-result')).toContainText(destination);
  }
  // Changing the source mid-task cancels the old timeline.
  await page.locator('#witden-run').click();
  await page.locator('[data-source="slack"]').click();
  await page.waitForTimeout(1900);
  await expect(page.locator('#witden-file-status')).toHaveText('等待任务');
  await expect(page.locator('#witden-log')).toContainText('等待接收');
});

test('motion preferences, keyboard focus and clipboard controls work', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.travel-line').evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '跳到主要内容' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main/);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#copy-install').click();
  await expect(page.locator('#toast')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('uv sync && uv run mc serve');
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`layout fits ${width}px and the demos remain usable`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.locator('#mission-steps button').nth(3).click();
    await expect(page.locator('#mission-status')).toHaveText('等待你验收');
    await page.locator('[data-source="github"]').click();
    await page.locator('#witden-run').click();
    await expect(page.locator('#witden-file-status')).toHaveText('成果已生成');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if ([1440, 390].includes(width)) {
      await mkdir('temp/shots', { recursive: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `temp/shots/page-${width}.png`, fullPage: true });
      await page.screenshot({ path: `temp/shots/hero-${width}.png` });
      await page.evaluate(() => document.activeElement?.blur());
      if (width < 600) await page.setViewportSize({ width, height: 1500 });
      await page.locator('#missioncrew').screenshot({ path: `temp/shots/missioncrew-${width}.png` });
      await page.locator('#witden').screenshot({ path: `temp/shots/witden-${width}.png` });
    }
  });
}

test('the basic product introduction is still available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(test.info().project.use.baseURL || 'http://127.0.0.1:4173');
  await expect(page.locator('.mission-teaser')).toContainText('组织成一支团队');
  await expect(page.locator('#mission-messages .chat-message')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '开始使用 MissionCrew' })).toBeVisible();
  await context.close();
});

test('text contrast and control names remain readable throughout the page', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.evaluate(() => {
    const rgb = (color) => color.match(/[\d.]+/g).map(Number);
    const light = (color) => color.slice(0, 3).map((n) => n / 255).map((n) => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
    const problems = [];
    for (const element of document.querySelectorAll('body *')) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent.trim()).join('');
      if (!text || element.closest('[aria-hidden="true"],script,style,noscript')) continue;
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || style.visibility === 'hidden') continue;
      let background = [255, 255, 255];
      for (let parent = element; parent; parent = parent.parentElement) {
        const color = rgb(getComputedStyle(parent).backgroundColor);
        if (color.length === 3 || color[3] > .99) { background = color; break; }
      }
      const a = light(rgb(style.color)), b = light(background);
      const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      if (ratio + .01 < (large ? 3 : 4.5)) problems.push({ text: text.slice(0, 24), ratio: Number(ratio.toFixed(2)), color: style.color, background });
    }
    return problems;
  });
  expect(issues).toEqual([]);
  for (const button of await page.getByRole('button').all()) {
    expect((await button.getAttribute('aria-label')) || (await button.innerText()).trim()).toBeTruthy();
  }
});
