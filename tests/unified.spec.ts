import { test, expect, type Page } from "@playwright/test";
import { pages } from "../src/content/book";

// Все развороты первой книги с заданием сделаны по одному образцу.
const lessons = ["P01", "P02", "V02", "V01", "V03", "V04"] as const;
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("lessons of the first book share one layout", async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto("./");
  await button(page, "Открыть книгу").click();
  const seen: unknown[] = [];
  for (const id of lessons) {
    await page.getByRole("button", { name: /Оглавление/ }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: pages[id].title })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText(pages[id].title);
    for (const name of [
      "Заглянуть в книгу",
      "Перейти к заданию",
      "Открыть на закладке",
    ])
      if (await button(page, name).isVisible())
        await button(page, name).click();
    await expect(button(page, "Начать сначала")).toBeVisible();
    await expect(button(page, "Вернуть пример")).toHaveCount(0);
    await button(page, "Подсказка").click();
    await expect(page.locator("section aside p")).toHaveCount(1);
    await page.waitForFunction(() => !document.documentElement.dataset.motion);
    seen.push(
      await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const size = (selector: string) =>
          getComputedStyle(document.querySelector(selector)!).fontSize;
        const image = box(document.querySelector("article img")!);
        return {
          picture: [image.left, image.top, image.width].map(Math.round),
          task: size('section [class*="prompt"]'),
          code: size("section textarea"),
          hint: size("section aside"),
          order: [...document.querySelectorAll("section button")]
            .map((e) => e.textContent)
            .filter((name) => name !== "Проверить на черновике"),
        };
      }),
    );
  }
  for (const layout of seen) expect(layout).toEqual(seen[0]);
});

test("a solved lesson only leads forward", async ({ page }) => {
  await page.goto("./");
  await button(page, "Открыть книгу").click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await button(page, "Храм").click();
  await button(page, "Перейти к заданию").click();
  const field = page.getByRole("textbox");
  await field.fill('kirill.speak("ordinary")');
  await field.press("Control+Enter");
  await expect(button(page, "Подсказка")).toBeVisible();
  await button(page, "Подсказка").click();
  await field.fill('let vocabulary = "kirill"\nkirill.speak(vocabulary)');
  await field.press("Control+Enter");
  await expect(button(page, "Продолжить")).toBeVisible();
  for (const name of ["Подсказка", "Ещё подсказка", "Пропустить"])
    await expect(button(page, name)).toHaveCount(0);
  await expect(page.locator("section aside")).toHaveCount(0);
});

test("rereading the juggling scene keeps the code", async ({ page }) => {
  await page.goto("./");
  await button(page, "Открыть книгу").click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await button(page, "На три счёта").click();
  const field = page.getByRole("textbox");
  await expect(button(page, "Перечитать сцену")).toHaveCount(0);
  await field.fill("kirill.startJuggle()");
  await field.press("Control+Enter");
  await expect(page.getByText(/его остановит/)).toBeVisible();
  await button(page, "Перечитать сцену").click();
  await expect(page.getByText("— Подержите, пожалуйста.")).toBeVisible();
  await expect(field).toHaveValue("kirill.startJuggle()");
  await expect(button(page, "Перечитать сцену")).toHaveCount(0);
});
