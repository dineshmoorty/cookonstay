import { test, expect, type Page } from "@playwright/test";

const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920, 2560];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe("Homepage cinematic story", () => {
  for (const width of WIDTHS) {
    test(`no horizontal overflow and all story images load at ${width}px`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }));
      expect(
        Math.max(overflow.document, overflow.body),
        `Horizontal overflow at ${width}px: ${JSON.stringify(overflow)}`
      ).toBeLessThanOrEqual(overflow.viewport + 1);

      const images = page.locator("main img");
      await images.evaluateAll((elements) =>
        elements.forEach((element) => ((element as HTMLImageElement).loading = "eager"))
      );
      const broken = await images.evaluateAll(async (elements) =>
        Promise.all(
          elements.map(async (element) => {
            const image = element as HTMLImageElement;
            if (!image.complete) {
              await new Promise<void>((resolve) => {
                image.addEventListener("load", () => resolve(), { once: true });
                image.addEventListener("error", () => resolve(), { once: true });
                window.setTimeout(() => resolve(), 15000);
              });
            }
            return { src: image.currentSrc || image.src, ok: image.complete && image.naturalWidth > 0 };
          })
        )
      );
      expect(broken.filter((image) => !image.ok)).toEqual([]);

      expect(errors, `Runtime errors at ${width}px`).toEqual([]);
    });
  }

  test("reduced motion renders the static story with every beat visible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const section = page.locator("section[data-story-mode]");
    await expect(section).toHaveAttribute("data-story-mode", "static");
    await expect(page.getByRole("heading", { name: "Fresh idlis, made at home." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "From Our Home to Your Heart." })).toBeVisible();
  });

  test("mobile uses the stacked story and keeps every beat readable", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.locator("section[data-story-mode]")).toHaveAttribute("data-story-mode", "stacked");
    for (const title of [
      "Fresh idlis, made at home.",
      "Packed with care.",
      "Served hot from our cart.",
      "From our hands to yours.",
    ]) {
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    }
  });

  test("desktop pins the story and advances through the steps on scroll", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const section = page.locator("section[data-story-mode]");
    await expect(section).toHaveAttribute("data-story-mode", "pinned");

    // Each step panel is `inert` unless it is the active step.
    const activeStep = () =>
      page.evaluate(() => {
        const panels = Array.from(
          document.querySelectorAll('section[data-story-mode="pinned"] ol + div > div')
        );
        return panels.findIndex((panel) => !panel.hasAttribute("inert"));
      });

    expect(await activeStep()).toBe(0);

    const box = await section.boundingBox();
    const scrollTo = (box?.height ?? 0) * 0.95;
    await page.evaluate((y) => window.scrollTo({ top: y + window.scrollY, behavior: "instant" }), scrollTo);
    await expect.poll(activeStep, { timeout: 5000 }).toBe(4);
    await expect(page.getByRole("heading", { name: "From Our Home to Your Heart." })).toBeVisible();
  });
});
