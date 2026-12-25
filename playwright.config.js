// Page smoke check. Run `yarn build`, then `yarn test:smoke`. It serves build/
// and opens the pages in tests/pages.js; what it checks is in tests/smoke.spec.js.
const { defineConfig } = require("@playwright/test");

const PORT = 3210;

module.exports = defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A contributor cannot re-run CI, so one retry there; a test that passes
  // on retry is reported as flaky.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Menus and panels animate; without motion a measurement right after a
    // click reads the final position.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command: `yarn serve --port ${PORT} --no-open`,
    url: `http://localhost:${PORT}`,
  },
});
