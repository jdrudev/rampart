import { defineConfig, devices } from '@playwright/test';

if (process.env.RAMPART_CONTAINER !== '1') {
  throw new Error('Playwright runs only inside the test container: docker compose run --rm test');
}

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: '/out/artifacts',
  reporter: [['list'], ['html', { outputFolder: '/out/report', open: 'never' }]],
  fullyParallel: true,
  forbidOnly: true,
  use: { baseURL: 'http://127.0.0.1:4321', reducedMotion: 'reduce' },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4321', url: 'http://127.0.0.1:4321/', reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ]
});
