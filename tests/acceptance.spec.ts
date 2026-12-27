import { test, expect, type Page } from "@playwright/test";
import {
  exercises,
  ids,
  pages,
  tasks,
  type Page as Scene,
} from "../src/content/book";

async function open(page: Page, id: Scene) {
  const start = page.getByRole("button", { name: "Открыть книгу" });
  if (await start.isVisible()) await start.click();
  if (id !== "airport") {
    await page.getByRole("button", { name: /Оглавление/ }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: id === "cover" ? "Обложка" : pages[id].title,
      })
      .first()
      .click();
  }
  await expect(page.locator("h1")).toHaveText(
    id === "farewell" ? "Конец первой книги" : pages[id].title,
  );
  const enter = page.getByRole("button", { name: "Заглянуть в книгу" });
  if (id === "P01" && (await enter.isVisible())) await enter.click();
  const bookmark = page.getByRole("button", { name: "Открыть на закладке" });
  if (id === "V04" && (await bookmark.isVisible())) await bookmark.click();
  const task = page.getByRole("button", { name: "Перейти к заданию" });
  if (
    (id === "V01" || id === "V02" || id === "V03") &&
    (await task.isVisible())
  )
    await task.click();
}

test("solutions never run without a reader action", async ({ page }) => {
  await page.goto("./");
  for (const id of exercises) {
    await open(page, id);
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    for (const name of [
      "Подсказка",
      ...tasks[id].hints.slice(1).map(() => "Ещё подсказка"),
      id === "I03" ? "Показать оба пути" : "Показать решение",
    ]) {
      await btn(name).press("Enter");
    }
    if (id === "I03") await btn("По воздуху").press("Enter");
    await expect(btn("Пропустить")).toBeVisible();
    await btn(
      id === "P02" || id === "V04" ? "Начать сначала" : "Вернуть пример",
    ).press("Enter");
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
  await expect(
    page.getByRole("button", { name: "Поменять местами" }),
  ).toHaveCount(0);
  await page
    .getByRole("textbox")
    .fill("kirill.startJuggle()\nkirill.stopJuggle()");
  await page.getByRole("button", { name: "Выполнить" }).dblclick();
  await expect(page.locator("h1")).toHaveText(pages.P02.title);
  await page.getByRole("button", { name: "Продолжить" }).click();
  await expect(page.locator("h1")).toHaveText(pages.V02.title);
  await page.reload();
  await expect(page.locator("h1")).toHaveText(pages.V02.title);
  const state = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("yes-book:book1:v1")!),
  );
  expect(state.done).toEqual(["P02"]);
  expect(state.glossary).toEqual(["P02"]);
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "Стереть закладку" }).click();
  await page.getByRole("button", { name: "Стереть", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Открыть книгу" }),
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe(
    "kept",
  );
});

for (const [width, height] of [
  [1280, 650],
  [1280, 800],
  [1440, 900],
  [1494, 747],
  [640, 400],
]) {
  test.describe(width + "x" + height, () => {
    test.setTimeout(90000);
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
        if (width >= 1100 && id !== "cover") {
          await expect
            .poll(
              () =>
                page.locator("main").evaluate((el) => {
                  const rect = el.getBoundingClientRect();
                  return (
                    rect.top >= 0 &&
                    rect.bottom <= innerHeight &&
                    document.documentElement.scrollHeight <= innerHeight
                  );
                }),
              { message: id },
            )
            .toBe(true);
        }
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
          await expect(page.getByRole("textbox")).toHaveValue(/Привет, Тоник!/);
          await page.waitForFunction(
            () => !document.documentElement.dataset.motion,
          );
          await page.screenshot({
            animations: "disabled",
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

test("all exercises accept complete edits, reject unrelated code and restore the example", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  for (const id of exercises) {
    await open(page, id);
    const editor = page.getByRole("textbox");
    const original = await editor.inputValue();
    if (id === "I01")
      expect(original).toContain('kirill.say("Привет, Тоник!")');
    await editor.fill("window.bad = true");
    await expect(editor).toHaveValue("window.bad = true");
    if (await page.getByRole("combobox").count())
      await page.getByRole("combobox").selectOption({ index: 1 });
    await editor.press("Control+Enter");
    await expect(page.getByRole("alert")).toBeVisible();
    expect(await page.evaluate(() => "bad" in window)).toBe(false);
    await page
      .getByRole("button", {
        name:
          id === "P02" || id === "V04" ? "Начать сначала" : "Вернуть пример",
      })
      .click();
    await expect(editor).toHaveValue(original);
  }
});

test("CosmoScript accepts a typed phrase and rejects incomplete JS", async ({
  page,
}) => {
  await page.goto("./");
  await open(page, "P01");
  const input = page.getByRole("textbox");
  await input.fill('kirill.say("Ты любишь джаз?"');
  await input.press("Meta+Enter");
  await expect(page.getByRole("alert")).toContainText("круглой скобке");
  await input.fill("kirill.say('Ты любишь джаз?'); // первая реплика");
  await input.press("Meta+Enter");
  await expect(
    page.getByText("Ты любишь джаз?", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("main pre span span")).not.toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("contents fits desktop windows and keeps its actions visible", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await open(page, "P02");
  await page.getByRole("button", { name: /Оглавление/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { level: 3 })).toHaveText([
    "Пролог",
    /^Книга I · /,
    /^Книга II · /,
    /^Книга III · /,
    /^Книга IV · /,
    "Развилка",
    "Эпилог",
  ]);
  for (const height of [857, 800, 540]) {
    await page.setViewportSize({ width: height === 857 ? 1594 : 1280, height });
    const close = dialog.getByRole("button", { name: "Закрыть" });
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect(
      dialog.getByRole("heading", { name: "Оглавление" }),
    ).toBeInViewport({ ratio: 1 });
    if (height >= 800) {
      for (const entry of await dialog.getByRole("button").all())
        await expect(entry).toBeInViewport({ ratio: 1 });
      if (height === 800)
        await page.screenshot({
          path: "screenshots/contents-fit-" + info.project.name + ".png",
        });
    }
  }
  await dialog.getByRole("button", { name: "На обороте" }).click();
  await expect(page.locator("h1")).toHaveText("На обороте");
});
