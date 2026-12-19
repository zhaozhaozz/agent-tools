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

test('homepage is concise, highlights each tool, and links cleanly to both product pages', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./');
  await expect(page).toHaveTitle(/Agent Tools/);
  await expect(page.locator('h1')).toContainText('把工作');
  await expect(page.locator('.mission-teaser .card-headline')).toContainText('多 Agent 同一话题协作');
  await expect(page.locator('.mission-teaser')).toContainText('适用场景');
  await expect(page.locator('.witden-teaser')).toContainText('适用场景');
  await expect(page.locator('#mission-run')).toHaveCount(0);
  await expect(page.locator('#witden-run')).toHaveCount(0);
  for (const id of ['shellgate', 'dockgate', 'shell-policy', 'corespec']) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px Grotesk'))).toBe(true);
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(pageHeight).toBeLessThan(2600);

  await page.locator('.mission-teaser a.button').click();
  await expect(page).toHaveURL(/\/missioncrew\/$/);
  await expect(page.locator('h1')).toContainText('研发团队');

  await page.goto('./');
  await page.locator('.witden-teaser a.button').click();
  await expect(page).toHaveURL(/\/witden\/$/);
  await expect(page.locator('h1')).toContainText('团队同事');
  expect(errors).toEqual([]);
});

test('MissionCrew page streams all features top-to-bottom with live demos and no tabs/selects', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./missioncrew/');
  await expect(page).toHaveTitle(/MissionCrew/);

  // Strictly no tabs, dropdowns, or static screenshots on MissionCrew page.
  await expect(page.locator('select')).toHaveCount(0);
  await expect(page.locator('[role="tablist"]')).toHaveCount(0);
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(page.locator('[data-live-demo]')).toHaveCount(6);

  // Hero dynamic demo advances automatically into subsequent messages.
  const heroDemo = page.locator('[data-live-demo="hero"]');
  await expect(heroDemo.locator('[data-beat="0"]')).toBeVisible();
  await expect(heroDemo.locator('[data-beat="1"]')).toBeVisible({ timeout: 6000 });

  // Scrolling down triggers downstream live demos automatically.
  const autoDemo = page.locator('[data-live-demo="automation"]');
  await autoDemo.scrollIntoViewIfNeeded();
  await expect(autoDemo.locator('[data-beat="1"]')).toBeVisible({ timeout: 6000 });

  // Clipboard controls still work.
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#copy-mc-install').click();
  await expect(page.locator('#toast')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('uv tool install git+https://github.com/zhaozhaozz/MissionCrew');
  await page.locator('#copy-agent-prompt').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('mc start --open');
  expect(errors).toEqual([]);
});

test('MissionCrew page reveals all live demo content immediately under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./missioncrew/');
  for (const name of ['hero', 'parallel', 'workflow', 'automation', 'skills', 'mobile']) {
    const demo = page.locator(`[data-live-demo="${name}"]`);
    const count = await demo.locator('[data-beat]').count();
    await expect(demo.locator(`[data-beat="${count - 1}"]`)).toBeVisible();
  }
});

test('witden page interactive demo and copy control work', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto('./witden/');
  await expect(page).toHaveTitle(/witden/);
  await expect(page.locator('#demo .playground-note')).toContainText('使用示例数据');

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

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('#copy-witden-deploy').click();
  await expect(page.locator('#toast')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('docker compose up -d');
  expect(errors).toEqual([]);
});

test('keyboard skip link works on homepage', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '跳到主要内容' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main/);
});

for (const width of [1440, 1024, 768, 390, 320]) {
  test(`all three pages fit ${width}px with zero horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const [route, shotPrefix] of [['./', 'home'], ['./missioncrew/', 'mc-page'], ['./witden/', 'witden-page']]) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      if ([1440, 390].includes(width)) {
        await mkdir('temp/shots', { recursive: true });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `temp/shots/${shotPrefix}-${width}.png`, fullPage: true });
      }
    }
  });
}

test('all three pages remain readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const base = test.info().project.use.baseURL || 'http://127.0.0.1:4173';
  await page.goto(base);
  await expect(page.locator('.mission-teaser')).toContainText('适用场景');
  await expect(page.locator('.witden-teaser')).toContainText('适用场景');
  await page.goto(`${base}/missioncrew/`);
  await expect(page.locator('h1')).toContainText('研发团队');
  await expect(page.locator('[data-live-demo="automation"] [data-beat="4"]')).toBeVisible();
  await page.goto(`${base}/witden/`);
  await expect(page.locator('h1')).toContainText('团队同事');
  await expect(page.locator('#witden-deploy-code')).toContainText('docker compose up -d');
  await context.close();
});

test('text contrast and accessible button names hold across all three pages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['./', './missioncrew/', './witden/']) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await auditContrast(page);
    for (const button of await page.getByRole('button').all()) {
      expect((await button.getAttribute('aria-label')) || (await button.innerText()).trim()).toBeTruthy();
    }
  }
});
