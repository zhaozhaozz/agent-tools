import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

async function auditContrast(page) {
  const issues = await page.evaluate(() => {
    const rgb = (color) => color.match(/[\d.]+/g).map(Number);
    const light = (color) => color.slice(0, 3).map((n) => n / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
    const problems = [];
    for (const element of document.querySelectorAll('body *')) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent.trim()).join('');
      if (!text || element.closest('[aria-hidden="true"],script,style,noscript,[hidden],dialog:not([open])')) continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;
      let background = [255, 255, 255];
      for (let parent = element; parent; parent = parent.parentElement) {
        const color = rgb(getComputedStyle(parent).backgroundColor);
        if (color.length === 3 || color[3] > 0.99) { background = color; break; }
      }
      const a = light(rgb(style.color));
      const b = light(background);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      if (ratio + 0.01 < (large ? 3 : 4.5)) {
        problems.push({ text: text.slice(0, 28), ratio: Number(ratio.toFixed(2)), color: style.color, background });
      }
    }
    return problems;
  });
  expect(issues).toEqual([]);
}

test('homepage stays concise, explains the products, loads assets and navigates to MissionCrew page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./');
  await expect(page).toHaveTitle(/Agent Tools/);
  await expect(page.locator('h1')).toContainText('把工作');
  await expect(page.locator('.product-pair')).toContainText('13 款本地 Agent');
  await expect(page.locator('.witden-teaser')).toContainText('Docker 虚拟电脑');
  await expect(page.locator('.playground-note')).toContainText('使用示例数据');
  for (const product of ['missioncrew', 'witden', 'shellgate', 'dockgate', 'shell-policy', 'corespec']) {
    await expect(page.locator(`#${product}`)).toBeAttached();
  }
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px Grotesk'))).toBe(true);
  // Keep homepage compact (previous height was 5359px at 1440px).
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(pageHeight).toBeLessThan(3300);

  await page.getByRole('link', { name: '查看 MissionCrew 介绍页' }).click();
  await expect(page).toHaveURL(/\/missioncrew\/$/);
  await expect(page.locator('h1')).toContainText('研发团队');
  expect(errors).toEqual([]);
});

test('MissionCrew demo supports pause, resume, step jump, replay and scenario switching', async ({ page }) => {
  await page.goto('./#missioncrew');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-run')).toHaveText('暂停演示');
  await expect(page.locator('#mission-messages')).toContainText('N+1 查询');
  await page.locator('#mission-run').click();
  const paused = await page.locator('#mission-messages').innerText();
  await expect(page.locator('#mission-run')).toHaveText('继续协作演示');
  await page.waitForTimeout(1900);
  expect(await page.locator('#mission-messages').innerText()).toBe(paused);
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('已沉淀待验收');
  await expect(page.locator('#mission-messages')).toContainText('业务代码仓零侵入');
  await page.locator('#mission-steps button').nth(0).click();
  await expect(page.locator('#mission-status')).toHaveText('等待开始');
  await page.locator('#mission-scenario').selectOption('github');
  await expect(page.locator('#mission-channel')).toContainText('issue-231');
  await expect(page.locator('#mission-messages')).not.toContainText('N+1 查询');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('已沉淀待验收');
  await expect(page.locator('#mission-messages')).toContainText('code-review Skill');
  await page.locator('#mission-run').click();
  await expect(page.locator('#mission-status')).toHaveText('等待开始');
});

test('witden tab activates cleanly and completes each source workflow', async ({ page }) => {
  await page.goto('./');
  await page.locator('#tab-witden').click();
  await expect(page.locator('#witden')).toBeVisible();
  await expect(page.locator('#missioncrew')).toBeHidden();
  for (const [source, file, destination] of [['feishu', 'weekly-report.md', '飞书项目群'], ['slack', 'release-notes.md', 'Slack #release'], ['github', 'login.test.ts', 'Issue']]) {
    await page.locator(`[data-source="${source}"]`).click();
    await expect(page.locator(`[data-source="${source}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#witden-file')).toHaveText(file);
    await page.locator('#witden-run').click();
    await expect(page.locator('#witden-file-status')).toHaveText('成果已生成');
    await expect(page.locator('#witden-result')).toContainText(destination);
  }
  await page.locator('#witden-run').click();
  await page.locator('[data-source="slack"]').click();
  await page.waitForTimeout(1900);
  await expect(page.locator('#witden-file-status')).toHaveText('等待任务');
  await expect(page.locator('#witden-log')).toContainText('等待接收');
});

test('dedicated MissionCrew page tabs, lightbox and copy controls work', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./missioncrew/');
  await expect(page).toHaveTitle(/MissionCrew/);
  await expect(page.locator('h1')).toContainText('研发团队');
  await expect(page.locator('#sc-panel-parallel')).toBeVisible();
  await page.locator('#sc-tab-workflow').click();
  await expect(page.locator('#sc-panel-workflow')).toBeVisible();
  await expect(page.locator('#sc-panel-parallel')).toBeHidden();
  await page.locator('#sc-tab-github').click();
  await expect(page.locator('#sc-panel-github')).toBeVisible();
  await page.locator('#sc-tab-skills').click();
  await expect(page.locator('#sc-panel-skills')).toBeVisible();

  // Lightbox opens and closes cleanly
  await page.locator('.shot-zoom-btn').click();
  await expect(page.locator('#lightbox')).toBeVisible();
  await page.locator('#lightbox-close').click();
  await expect(page.locator('#lightbox')).toBeHidden();

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#copy-mc-install').click();
  await expect(page.locator('#toast')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('uv tool install git+https://github.com/zhaozhaozz/MissionCrew');

  await page.locator('#copy-agent-prompt').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('mc start --open');
  expect(errors).toEqual([]);
});

test('motion preferences, keyboard focus and clipboard controls work on homepage', async ({ page, context }) => {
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
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('uv tool install git+https://github.com/zhaozhaozz/MissionCrew && mc start --open');
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`both pages fit ${width}px with zero horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.locator('#mission-steps button').nth(3).click();
    await expect(page.locator('#mission-status')).toHaveText('已沉淀待验收');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if ([1440, 390].includes(width)) {
      await mkdir('temp/shots', { recursive: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `temp/shots/home-${width}.png`, fullPage: true });
    }

    await page.goto('./missioncrew/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    if ([1440, 390].includes(width)) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `temp/shots/mc-page-${width}.png`, fullPage: true });
    }
  });
}

test('basic introduction remains readable without JavaScript on both pages', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const base = test.info().project.use.baseURL || 'http://127.0.0.1:4173';
  await page.goto(base);
  await expect(page.locator('.mission-teaser')).toContainText('并肩开发');
  await expect(page.getByRole('link', { name: '查看 MissionCrew 介绍页' })).toBeVisible();
  await page.goto(`${base}/missioncrew/`);
  await expect(page.locator('h1')).toContainText('研发团队');
  await expect(page.locator('#mc-install-code')).toContainText('mc start --open');
  await context.close();
});

test('text contrast and accessible button names hold across both pages', async ({ page }) => {
  for (const route of ['./', './missioncrew/']) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await auditContrast(page);
    for (const button of await page.getByRole('button').all()) {
      expect((await button.getAttribute('aria-label')) || (await button.innerText()).trim()).toBeTruthy();
    }
  }
});
