import { defineConfig, devices } from '@playwright/test';

const channel = process.env['MENU_CHROME_CHANNEL'];
const basePath = (process.env['MENU_BASE'] || '/demo-menudigital').replace(/\/+$/, '');
const baseURL = process.env['MENU_TEST_URL'] ?? `http://127.0.0.1:4322${basePath}/`;

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  fullyParallel: false,
  use: { baseURL, trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}) } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'android', use: { ...devices['Pixel 7'], ...(channel ? { channel } : {}) } },
    { name: 'ios', use: { ...devices['iPhone 13'] } },
  ],
  ...(process.env['MENU_TEST_URL'] ? {} : {
    webServer: {
      command: 'npm run dev -- --host 127.0.0.1 --port 4322',
      url: baseURL,
      env: { ASTRO_TELEMETRY_DISABLED: '1' },
    },
  }),
});
