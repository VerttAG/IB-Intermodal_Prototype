const { defineConfig, devices } = require('@playwright/test')

module.exports = defineConfig({
  testDir: './tests',
  // A trip search may take up to 30 s.
  timeout: 120000,
  expect: { timeout: 15000 },
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.BASE_URL || 'https://ib.vertt.ch',
    timezoneId: 'Europe/Zurich',
    // No traces: they would contain the demo password, and this repository is public.
    trace: 'off',
    screenshot: 'only-on-failure',
    actionTimeout: 15000,
  },
})
