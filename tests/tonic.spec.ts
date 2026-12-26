import { test, expect, type Page } from "@playwright/test";
import { pages, tasks } from "../src/content/book";
import { tonicIds, type TonicId } from "../src/content/chapters/tonic";
test.use({ reducedMotion: "reduce" });
const key = "yes-book:book1:v1";
const read = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
const click = (page: Page, name: string) =>
  page.getByRole("button", { name }).first().click();
async function open(page: Page, id: TonicId) {
  if (page.url() === "about:blank") {
    await page.goto("./");
    await click(page, "Открыть книгу");
  }
  await click(page, "Оглавление");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: pages[id].title })
    .first()
    .click();
  await expect(page.locator("h1")).toHaveText(pages[id].title);
}
for (const [width, height] of [
  [1280, 800],
  [1440, 900],
  [1512, 982],
]) {
  test("chapter IV, steps and results " + width, async ({ page }, info) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height });
    const press = (s: string) => click(page, s);
    const field = page.getByRole("textbox");
    const shot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(
        () =>
          new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      for (const el of [
        page.locator("main"),
        field,
        page.getByRole("button", { name: "Пропустить" }),
      ]) {
        const box = (await el.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(-1);
        expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
      }
      await page.screenshot({
        path:
          "screenshots/IV-" +
          info.project.name +
          "-" +
          width +
          "-" +
          name +
          ".png",
        animations: "disabled",
      });
    };
    await open(page, "T01");
    for (const id of tonicIds) {
      await expect(page.locator("h1")).toHaveText(pages[id].title);
      await shot(id + "-start");
      if (id === "T01") {
        await press("+ Флакон духов");
        await press("+ Ещё один флакон духов");
      } else if (id === "T02") {
        await field.fill("items[4]");
        await press("Выполнить");
        await expect(page.getByText(/пятый предмет/)).toBeVisible();
        await field.fill("items.length");
        await press("Выполнить");
        await page.reload();
        await field.fill("tonic.pushSlowly(items[2])");
      } else if (id === "T03") {
        await field.fill(
          [0, 1, 2, 3]
            .map((n) => "tonic.pushSlowly(items[" + n + "])")
            .join("\n"),
        );
        await press("Выполнить");
        await press("Добавить ещё два предмета");
        await field.fill(tasks.T03.example);
        for (let i = 0; i < 5; i++) await press("Следующий шаг");
        await shot(id);
      } else if (id === "T04") {
        await field.fill(tasks.T04.example);
        for (let i = 0; i < 4; i++) await press("Следующий шаг");
        await press("Саша входит");
        await press("Следующий шаг");
        await press("Следующий шаг");
        await press("Следующий шаг");
        await expect(
          page.getByRole("img", { name: "Тоник смотрит на Сашу" }),
        ).toBeVisible();
        await shot(id);
      } else if (id === "T07") {
        await press("Выполнить");
        await press("Второй опыт");
        await page.reload();
        await field.fill(
          (await field.inputValue()) + "conductExperiment(otherItems)",
        );
      } else {
        await field.fill(tasks[id].example);
        if (id === "T06")
          await page.getByRole("combobox").selectOption("Останется");
      }
      await press(
        id === "T03" || id === "T04" ? "Продолжить выполнение" : "Выполнить",
      );
      await expect(
        page.getByRole("button", { name: /^Продолжить( →)?$/ }),
      ).toBeVisible();
      const state = await read(page);
      expect(state.done).toContain(id);
      expect(state.glossary).toContain(id);
      if (id === "T05" || id === "T06" || id === "T07") {
        expect(state.tonic[id].fallen).toEqual(
          id === "T06" ? [0, 1] : id === "T05" ? [0, 1, 3] : [0, 1, 2],
        );
        await shot(id);
      }
      await press("Продолжить");
    }
    await expect(page.locator("h1")).toHaveText(pages.I03.title);
    await press("Прожить эту версию");
    await press("Открыть письмо");
    await press("Вернуться к развилке");
    await expect(page.locator("h1")).toHaveText(pages.I03.title);
  });
}
test("an isolated experiment pauses and restores the real table", async ({
  page,
}) => {
  await open(page, "T04");
  const press = (s: string) => click(page, s);
  const field = page.getByRole("textbox");
  await field.fill(tasks.T04.example);
  await press("Следующий шаг");
  await press("Следующий шаг");
  const before = await read(page);
  await press("Попробовать отдельно");
  await press("Саша входит");
  await field.fill("tonic.fly()");
  await press("Выполнить");
  await expect(page.getByRole("alert")).toBeVisible();
  await field.fill("tonic.pushSlowly(items[2])");
  await press("Выполнить");
  await expect(page.getByText(/На полу/)).toBeVisible();
  await press("К заданию");
  await expect(field).toHaveValue(tasks.T04.example);
  await expect(page.getByText(/На полу/)).toHaveCount(0);
  await expect(page.getByText("alexandra.isWatching = false")).toBeVisible();
  expect(await read(page)).toEqual(before);
  await press("Начать сначала");
  await field.fill("for (const thing of items) {\n  tonic.lo");
  await page.getByRole("option", { name: "lookAt()" }).click();
  await expect(field).toHaveValue(/lookAt\(alexandra\)$/);
});
test("previous bookmark survives a damaged chapter and a paused automatic run", async ({
  page,
}) => {
  await page.goto("./");
  await click(page, "Открыть книгу");
  await page.evaluate((k) => {
    const b = JSON.parse(localStorage.getItem(k)!);
    localStorage.setItem(
      k,
      JSON.stringify({
        ...b,
        page: "T03",
        resume: "T03",
        ticketLine: "Привет!",
        secrets: ["F01", "F04"],
        done: ["P01"],
        glossary: ["P01"],
        tonic: { T03: { code: 33 } },
      }),
    );
  }, key);
  await page.reload();
  const field = page.getByRole("textbox");
  await expect(field).toHaveValue("tonic.pushSlowly(items[0])");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await field.fill(tasks.T03.example);
  await click(page, "Выполнить");
  await click(page, "Пауза");
  const paused = await read(page);
  await click(page, "Попробовать отдельно");
  await field.fill("tonic.pushSlowly(items[3])");
  await click(page, "Выполнить");
  await click(page, "К заданию");
  expect(await read(page)).toEqual(paused);
  await expect(
    page.getByRole("button", { name: "Продолжить выполнение" }),
  ).toBeVisible();
  await page.reload();
  await expect(field).toHaveValue(tasks.T03.example);
  await expect(page.getByRole("button", { name: "Пауза" })).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click(page, "Выполнить");
  await expect(
    page.getByRole("button", { name: /^Продолжить( →)?$/ }),
  ).toBeVisible();
  expect(await read(page)).toMatchObject({
    ticketLine: "Привет!",
    secrets: ["F01", "F04"],
    done: ["P01", "T03"],
    glossary: ["P01", "T03"],
  });
});
test("T06 compares three outcomes without losing the solution", async ({
  page,
}) => {
  await open(page, "T06");
  const field = page.getByRole("textbox");
  await field.fill(tasks.T06.example);
  await click(page, "Выполнить");
  await expect(page.getByText(/Сначала выбери прогноз/)).toBeVisible();
  await page.getByRole("combobox").selectOption("Упадёт");
  await click(page, "Выполнить");
  await expect(page.getByText(/Кольцо осталось/)).toBeVisible();
  const before = await read(page);
  for (const [label, result] of [
    ["Без условия", "Столик пуст."],
    ["continue", "На столике · Кофе"],
    ["break", "На столике · Кофе, Ещё одно кольцо"],
  ]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByText(result, { exact: true })).toBeVisible();
  }
  expect(await read(page)).toEqual(before);
  await expect(field).toHaveValue(tasks.T06.example);
});
test("long programs keep the live line and controls in view", async ({
  page,
}) => {
  await open(page, "T04");
  const field = page.getByRole("textbox");
  const code = "// наблюдение\n".repeat(32) + tasks.T04.example;
  await field.fill(code);
  await field.press("Control+Enter");
  await expect(
    page.getByRole("button", { name: /^Продолжить( →)?$/ }),
  ).toBeVisible();
  await click(page, "Начать сначала");
  await click(page, "Следующий шаг");
  await expect
    .poll(() =>
      field.evaluate((t: HTMLTextAreaElement) => {
        const pre = t.previousElementSibling!;
        const active = pre.querySelector('[class*="active"]');
        if (!active) return false;
        const line = active.getBoundingClientRect(),
          bounds = t.getBoundingClientRect();
        return (
          t.scrollTop === pre.scrollTop &&
          line.top >= bounds.top &&
          line.bottom <= bounds.bottom
        );
      }),
    )
    .toBe(true);
  await field.fill(
    "// строка\n".repeat(25) + "for (const bottle of items) {\n  bottle.",
  );
  await field.press("Control+Space");
  await expect(page.getByRole("option")).toHaveCount(4);
  await field.press("ArrowDown");
  await field.press("Tab");
  await expect(field).toHaveValue(/bottle.toUpperCase\(\)$/);
  await expect(
    page.getByRole("button", { name: "Следующий шаг" }),
  ).toBeInViewport();
});
