import { test, expect, type Page } from "@playwright/test";
import { exercises, ids, pages, type Page as Scene } from "../src/content/book";

async function open(page: Page, id: Scene) {
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: id === "cover" ? "Обложка" : pages[id].title })
    .first()
    .click();
  await expect(page.locator("h1")).toHaveText(pages[id].title);
}

test("solutions never run without a reader action", async ({ page }) => {
  await page.goto("./");
  for (const id of exercises) {
    await open(page, id);
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    for (const name of [
      "Подсказка",
      "Ещё подсказка",
      id === "I03" ? "Показать оба пути" : "Показать решение",
    ]) {
      await btn(name).press("Enter");
    }
    if (id === "I03") await btn("По воздуху").press("Enter");
    await expect(btn("Пропустить")).toBeVisible();
    await btn("Вернуть пример").press("Enter");
    const state = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("yes-book:book1:v1")!),
    );
    expect(state.page).toBe(id);
    expect(state.glossary).toEqual([]);
    expect(state.done).toEqual([]);
    expect(state.lastRunCancelled).toBeNull();
  }
});

test("changing pages during a reaction and resetting preserves unrelated keys", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.setItem("unrelated", "kept"));
  await open(page, "P02");
  await page.getByRole("button", { name: "Поменять местами" }).click();
  await page.getByRole("button", { name: "Выполнить" }).dblclick();
  await expect(page.locator("h1")).toHaveText(pages.P02.title);
  await page.getByRole("button", { name: "Продолжить" }).click();
  await expect(page.locator("h1")).toHaveText(pages.road.title);
  await page.reload();
  await expect(page.locator("h1")).toHaveText(pages.road.title);
  const state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("yes-book:book1:v1")!),
  );
  expect(state.done).toEqual(["P02"]);
  expect(state.glossary).toEqual(["P02"]);
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "Стереть закладку" }).click();
  await page.getByRole("button", { name: "Стереть", exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe(
    "kept",
  );
});

for (const [width, height] of [
  [1280, 650],
  [1280, 800],
  [1440, 900],
  [640, 400],
]) {
  test.describe(width + "x" + height, () => {
    test.use({
      viewport: { width, height },
      deviceScaleFactor: width === 640 ? 2 : 1,
    });
    test("all spreads fit and load resources under the base URL", async ({
      page,
      baseURL,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (
          r.status() >= 400 ||
          !r.url().startsWith(new URL("./", baseURL).href)
        )
          errors.push(r.status() + " " + r.url());
      });
      await page.goto("./");
      for (const id of ids) {
        if (id !== "cover") await open(page, id);
        await page
          .locator("img")
          .evaluateAll((nodes) =>
            Promise.all(nodes.map((img) => (img as HTMLImageElement).decode())),
          );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          id,
        ).toBeLessThanOrEqual(width);
        const clipped = await page
          .locator("main button, main textarea, main select")
          .evaluateAll((nodes) =>
            nodes
              .filter((el) => {
                const { left, right } = el.getBoundingClientRect();
                return (
                  (left < 0 || right > window.innerWidth) &&
                  !el.closest('[class*="_code_"]')
                );
              })
              .map((el) => el.textContent),
          );
        expect(clipped, id).toEqual([]);
        if (id === "I01") {
          await expect(page.getByRole("combobox")).toHaveCount(2);
          await page.screenshot({
            fullPage: true,
            path:
              "screenshots/layout-" +
              info.project.name +
              "-" +
              width +
              "x" +
              height +
              ".png",
          });
        }
      }
      await page.reload();
      await expect(page.locator("h1")).toHaveText(pages.letter.title);
      expect(errors).toEqual([]);
    });
  });
}

test("I01 selection includes the current name without menu arrows", async ({
  page,
}) => {
  await page.goto("./");
  await open(page, "I01");
  const name = page.getByRole("combobox").first();
  for (const value of ["Тоник", "Джин"]) {
    await name.selectOption(value);
    const text = await name.evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el.parentElement!.parentElement!);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(r);
      return selection.toString().trim();
    });
    expect(text).toBe('kirill.say("Привет, ' + value + '!")');
  }
});
