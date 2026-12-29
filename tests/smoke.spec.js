// Opens one page of each kind in Chromium and WebKit at three widths and fails
// on what `yarn build` cannot see: a page that scrolls sideways, an error in
// the browser console, and a navbar menu that does not show where it should.
const { test, expect } = require("@playwright/test");
const PAGES = require("./pages");

// Below this width the navbar is the mobile drawer and has no mega menus.
const DESKTOP_MIN_WIDTH = 997;

const EMPTY_BODY_TYPE = {
  script: "application/javascript",
  stylesheet: "text/css",
  image: "image/svg+xml",
};

// Analytics, search and embeds get an empty answer, so the check neither
// depends on those hosts nor sends them traffic.
async function answerThirdPartiesEmpty(page, baseURL) {
  const ownHost = new URL(baseURL).host;
  await page.route("**/*", (route) => {
    const request = route.request();
    if (new URL(request.url()).host === ownHost) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: EMPTY_BODY_TYPE[request.resourceType()] ?? "text/plain",
      body: "",
    });
  });
}

// The elements that make the page wider than the window, widest first.
// Content inside its own scroll box (a code block, a table) and fixed
// elements (the skip link) do not widen the page, so they are left out.
function findSidewaysOverflow() {
  const root = document.documentElement;
  const windowWidth = root.clientWidth;
  if (root.scrollWidth <= windowWidth) return [];

  const widensThePage = (element) => {
    if (getComputedStyle(element).position === "fixed") return false;
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
      if (getComputedStyle(box).overflowX !== "visible") return false;
    }
    return true;
  };
  const describe = (element) => {
    const id = element.id ? `#${element.id}` : "";
    const classes = [...element.classList].map((name) => `.${name}`).join("");
    return `<${element.tagName.toLowerCase()}${id}${classes}>`;
  };

  const tooWide = [...document.querySelectorAll("body *")]
    .map((element) => ({ element, right: element.getBoundingClientRect().right }))
    .filter(({ element, right }) => right > windowWidth + 0.5 && widensThePage(element))
    .sort((a, b) => b.right - a.right)
    .slice(0, 5)
    .map(({ element, right }) => `${describe(element)} ends at ${Math.round(right)}px`);

  return [
    `the page is ${root.scrollWidth}px wide in a ${windowWidth}px window`,
    ...tooWide,
  ];
}

// What is wrong with an open menu panel, or null. A panel that an ancestor
// clips still has a box, so the check asks which element is drawn near the
// panel's top centre.
function findPanelProblem(panel) {
  const box = panel.getBoundingClientRect();
  const windowWidth = document.documentElement.clientWidth;
  if (box.left < 0 || box.right > windowWidth) {
    return `spans ${Math.round(box.left)}px to ${Math.round(box.right)}px in a ${windowWidth}px window`;
  }
  const drawn = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(box.height / 2, 60));
  if (!panel.contains(drawn)) {
    return "is not drawn: another element shows where the panel should be, so an ancestor clips or covers it";
  }
  return null;
}

async function expectMegaMenusToOpen(page) {
  const triggers = page.locator(".navbar__item--mega > .megaMenuTrigger");
  const count = await triggers.count();
  expect(
    count,
    "found no .megaMenuTrigger in the navbar. If the menu markup changed, update tests/smoke.spec.js to match"
  ).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const trigger = triggers.nth(index);
    const label = (await trigger.innerText()).trim();
    const panel = page.locator(`[id="${await trigger.getAttribute("aria-controls")}"]`);

    await trigger.click();
    await expect(panel, `the ${label} menu did not open on click`).toBeVisible();
    const problem = await panel.evaluate(findPanelProblem);
    expect(problem, `the ${label} menu ${problem}`).toBeNull();

    await page.keyboard.press("Escape");
    await expect(panel, `the ${label} menu did not close on Escape`).toBeHidden();
  }
}

for (const [name, route] of Object.entries(PAGES).filter(([, value]) => typeof value === "string")) {
  for (const width of PAGES.WIDTHS) {
    test(`${name} at ${width}px`, async ({ page, baseURL }) => {
      const errors = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(String(error)));

      await answerThirdPartiesEmpty(page, baseURL);
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(
        response.status(),
        `${route} answered ${response.status()}. The check serves build/, so run yarn build first; if the page moved, update tests/pages.js`
      ).toBe(200);
      // Docusaurus marks the page once React has taken it over. Measure and click after that.
      await page.locator('html[data-has-hydrated="true"]').waitFor();

      const overflow = await page.evaluate(findSidewaysOverflow);
      expect(overflow, `${route} scrolls sideways at ${width}px:\n${overflow.join("\n")}`).toEqual([]);

      if (width >= DESKTOP_MIN_WIDTH) await expectMegaMenusToOpen(page);

      // One hydration fault repeats per element, so report each message once.
      const distinct = [...new Set(errors)];
      expect(distinct, `${route} logged errors in the browser console:\n${distinct.join("\n")}`).toEqual([]);
    });
  }
}
