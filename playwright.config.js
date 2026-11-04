import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('temp/ms-playwright');
export default defineConfig({
  testDir: './tests',
  outputDir: './temp/results',
  workers: 2,
  timeout: 30000,
  expect: { timeout: 10000 },
  use: {
    baseURL: process.env.SITE_BASE_URL || 'http://127.0.0.1:4173',
    viewport: { width: 1440, height: 1000 },
    locale: 'zh-CN',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: process.env.SITE_BASE_URL ? undefined : {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory docs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
