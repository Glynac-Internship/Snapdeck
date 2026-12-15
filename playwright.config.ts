import { defineConfig } from '@playwright/test'

const baseURL = process.env.SNAPDECK_TEST_URL ?? 'http://127.0.0.1:4179'
const executablePath = process.env.SNAPDECK_CHROME

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL, launchOptions: { executablePath }, trace: 'retain-on-failure' },
  webServer: process.env.SNAPDECK_TEST_URL ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort --bypass-lock',
    url: baseURL,
  },
})
