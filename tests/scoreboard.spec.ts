import { test, expect, type Page } from "@playwright/test";

async function open(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.waitForFunction(() => !document.documentElement.dataset.motion);
  return {
    refresh: page.getByRole("button", { name: "Обновить табло" }),
    status: page.getByRole("table").getByRole("cell").last(),
    outage: page.getByRole("alert"),
  };
}
const clicks = (el: Element, count: number) => {
  for (let i = 0; i < count; i++) (el as HTMLButtonElement).click();
};

test("the button rests for half a second", async ({ page }) => {
  const { refresh, status, outage } = await open(page);
  await refresh.evaluate(clicks, 3);
  await expect(refresh).toBeDisabled();
  // Два нетерпеливых клика табло ещё прощает и лишний раз не обновляется.
  await expect(status).toHaveText("Задержан на 2 часа");
  await expect(refresh).toBeEnabled();
  await expect(outage).toHaveCount(0);
  const rested = await refresh.evaluate(
    (el) =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        const watch = new MutationObserver(() => {
          if (el.getAttribute("aria-disabled") !== "false") return;
          watch.disconnect();
          resolve(performance.now() - start);
        });
        watch.observe(el, { attributes: true });
        (el as HTMLButtonElement).click();
      }),
  );
  expect(rested).toBeGreaterThan(480);
  expect(rested).toBeLessThan(900);
  await expect(status).toHaveText("Задержан на 6 часов");
});

test("three impatient clicks break the board, the console repairs it", async ({
  page,
}, info) => {
  const warnings: string[] = [];
  page.on("console", (m) => m.type() === "warning" && warnings.push(m.text()));
  const { refresh, status, outage } = await open(page);
  expect(await page.evaluate(() => window.scoreboard!.reload())).toContain(
    "Табло работает",
  );
  await refresh.evaluate(clicks, 4);
  await expect(status).toContainText("Нет св");
  await expect(outage).toContainText("scoreboard.reload()");
  expect(warnings.join()).toContain("scoreboard.reload()");
  await page.waitForTimeout(700);
  await expect(refresh).toBeDisabled();
  await refresh.evaluate(clicks, 5);
  await expect(status).toContainText("Нет св");
  await page.screenshot({
    path: `screenshots/scoreboard-${info.project.name}.png`,
  });
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  ).toEqual([1280, 800]);

  expect(await page.evaluate(() => window.scoreboard!.reload())).toContain(
    "перезагружено",
  );
  await expect(outage).toHaveCount(0);
  await expect(status).toHaveText("Задержан на 2 часа");
  for (let i = 0; i < 9; i++) await refresh.click();
  // Последнее обновление меняет кнопку, но паузу всё равно выдерживает.
  const leave = page.getByRole("button", { name: /искать маршрутку/ });
  await leave.evaluate(clicks, 5);
  await expect(page.locator("h1")).toHaveText("Звартноц");
  await leave.click();
  await expect(page.locator("h1")).toHaveText("Непредусмотренный багаж");
  expect(await page.evaluate(() => "scoreboard" in window)).toBe(false);
});

test("a broken board never traps the reader", async ({ page }) => {
  const { refresh, status, outage } = await open(page);
  await refresh.evaluate(clicks, 4);
  await expect(outage).toBeVisible();
  await page.reload();
  await expect(status).toHaveText("Задержан на 2 часа");
  await expect(outage).toHaveCount(0);
  await expect(refresh).toBeEnabled();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("the way out does not need a console", async ({ page }) => {
    const { refresh, outage } = await open(page);
    await refresh.evaluate(clicks, 4);
    await expect(outage).toContainText("обнови страницу");
    await page.reload();
    await expect(refresh).toBeEnabled();
  });
});
