import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 6,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4199', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4199 --strictPort',
    url: 'http://127.0.0.1:4199',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'may-tinh', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'dien-thoai', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
})
