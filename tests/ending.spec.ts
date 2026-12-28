import { test, expect, type Page } from "@playwright/test";
import { tasks } from "../src/content/book";

const key = "yes-book:book1:v1";
const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
// Стрелка у главной кнопки входит в её доступное имя.
const button = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp("^" + name + "$") });
const settle = (page: Page) =>
  page.waitForFunction(() => !document.documentElement.dataset.motion);
async function open(page: Page) {
  await page.goto("./");
  await button(page, "Открыть книгу").click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await button(page, "Некоторые обстоятельства будущего").click();
  await expect(page.locator("h1")).toHaveText(
    "Некоторые обстоятельства будущего",
  );
  await settle(page);
  return page.getByRole("textbox");
}

test("plan the meeting, close the book, come back later", async ({
  page: first,
  context,
}) => {
  let page = first;
  const field = await open(page);
  const goat = page.getByRole("img", { name: /вислоухая коза/ });
  const street = page.getByRole("img", { name: /улица Тбилиси/ });
  await expect(goat).toBeVisible();
  await expect(page.getByText("— Ты тоже это видишь?")).toBeVisible();
  await expect(page.getByText("— Обязательно.")).toBeVisible();
  await expect(field).toHaveCount(0);
  await button(page, "Открыть на закладке").click();
  await expect(street).toBeVisible();
  await expect(goat).toHaveCount(0);
  await expect(field).toHaveValue("");

  const plan = page.getByRole("list", { name: "План встречи" });
  await expect(plan.getByRole("listitem")).toHaveCount(5);
  await expect(plan.locator("code")).toHaveText([
    "meeting.city",
    "meeting.daysUntil",
    "meeting.isConfirmed",
    "console.log()",
    "true",
  ]);
  const farewell = plan.getByRole("listitem").nth(3);
  await expect(farewell).toHaveText("Пускай Кирилл скажет прощальную фразу.");
  const marks = plan.getByRole("img", { name: "Выполнено" });
  await expect(marks).toHaveCount(0);
  const memo = page.getByRole("complementary", { name: "Памятка" });
  await expect(memo.getByRole("listitem")).toHaveCount(8);
  await field.pressSequentially("meeting.");
  await expect(page.getByRole("option")).toHaveText([
    /city/,
    /daysUntil/,
    /isConfirmed/,
  ]);
  await field.press("Tab");
  await field.pressSequentially(' = "Ереван"');
  await button(page, "Выполнить").click();
  await expect(page.getByText(/через сколько дней/)).toBeVisible();

  await expect(marks).toHaveCount(1);
  // Теория открывается по памятке, а черновик ждёт возвращения.
  await button(page, "Изменить свойство").click();
  await expect(page.locator("h1")).toHaveText("Тише едешь");
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await button(page, "Некоторые обстоятельства будущего").click();
  await expect(field).toHaveValue('meeting.city = "Ереван"');
  await button(page, "Всё изученное — в справочнике").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const run = async (code: string) => {
    await field.fill(code);
    await field.press("Control+Enter");
  };
  await run('meeting.daysUntil = "21"');
  await expect(page.getByRole("alert")).toContainText("без кавычек");
  await run("meeting.daysUntil = 21\nmeeting.isConfirmed = true");
  await expect(page.getByText(/подбирает слова/)).toBeVisible();

  await expect(marks).toHaveCount(3);
  const before = await saved(page);
  await button(page, "Проверить на черновике").click();
  await field.fill("meeting.isConfirmed = false");
  await field.press("Control+Enter");
  await expect(page.getByText(/встреча не подтверждена/)).toBeVisible();
  await button(page, "К заданию").click();
  expect(await saved(page)).toEqual(before);

  await run('let bye = "Береги чемодан, Ес!"\nkirill.say(bye)');
  await expect(marks).toHaveCount(4);
  await expect(farewell).toHaveAttribute("data-done", "true");
  await expect(page.getByText(/Осталось убедиться/)).toBeVisible();
  await expect(button(page, "Закрыть книгу")).toHaveCount(0);
  await run("console.log(meeting.isConfirmed)");
  await expect(page.getByText("Ереван", { exact: true })).toBeVisible();
  await expect(page.getByText("21 день", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Береги чемодан, Ес!", { exact: true }),
  ).toBeVisible();
  await expect(memo).toHaveCount(0);
  await expect(plan).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Вывод программы" })).toHaveText(
    "trueboolean",
  );
  expect((await saved(page)).done).toEqual(["V04"]);
  await page.reload();
  await expect(page.getByText("21 день", { exact: true })).toBeVisible();

  await button(page, "Закрыть книгу").click();
  await expect(page.locator("h1")).toHaveText("Конец первой книги");
  await expect(page.getByText("Продолжение следует…")).toBeVisible();
  await settle(page);
  await page.getByRole("button", { name: "Оглавление" }).click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /До встречи/ }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Закрытая вкладка: книга ждёт на том же месте.
  await page.close();
  page = await context.newPage();
  await page.goto("./");
  await expect(page.locator("h1")).toHaveText("Конец первой книги");
  await button(page, "Закончить чтение").click();
  await expect(button(page, "Продолжить чтение")).toBeVisible();
  await page.close();
  page = await context.newPage();
  await page.goto("./");
  await button(page, "Продолжить чтение").click();
  await expect(page.locator("h1")).toHaveText("Конец первой книги");
  await button(page, "Открыть следующую книгу").click();
  await expect(page.locator("h1")).toHaveText("Много страниц спустя");
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Много страниц спустя");
  const state = await saved(page);
  expect(state.done).toEqual(["V04"]);
  expect(state.meeting.state).toMatchObject({ city: "Ереван", daysUntil: 21 });
});

test("hints lead to the full example, reset and the browser console", async ({
  page,
}) => {
  const field = await open(page);
  await button(page, "Открыть на закладке").click();
  await button(page, "Подсказка").click();
  for (let i = 1; i < tasks.V04.hints.length; i++) {
    await expect(
      page.getByText(tasks.V04.hints[i - 1].replaceAll("`", "")),
    ).toBeVisible();
    await button(page, "Ещё подсказка").click();
  }
  await button(page, "Показать решение").click();
  await expect(field).toHaveValue(tasks.V04.example);
  expect((await saved(page)).done).toEqual([]);
  await button(page, "Выполнить").click();
  await expect(page.getByText("3 дня", { exact: true })).toBeVisible();
  await expect(
    page.getByText("До встречи, Ес!", { exact: true }),
  ).toBeVisible();

  await button(page, "Начать сначала").click();
  await expect(field).toHaveValue("");
  await expect(page.getByText("3 дня", { exact: true })).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const { meeting, kirill } = window;
      const before = [meeting!.city, meeting!.daysUntil, meeting!.isConfirmed];
      meeting!.city = "Dilijan";
      meeting!.daysUntil = 1;
      meeting!.isConfirmed = true;
      kirill!.say("Увидимся!");
      let error = "";
      try {
        meeting!.daysUntil = -1;
      } catch (e) {
        error = (e as Error).message;
      }
      return [...before, meeting!.city, meeting!.daysUntil, error];
    }),
  ).toEqual([
    "",
    0,
    false,
    "Dilijan",
    1,
    "Количество дней — это целое число больше нуля.",
  ]);
  await field.fill("meeting.isConfirmed");
  await field.press("Control+Enter");
  await expect(page.getByText("1 день", { exact: true })).toBeVisible();
  await expect(page.getByText("Увидимся!", { exact: true })).toBeVisible();
});

test("old bookmark with the former exercise opens the new spread", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          page: "V04",
          resume: "V04",
          done: ["P01", "V04"],
          skipped: ["V02"],
          glossary: ["P01", "V04"],
          secrets: ["F04"],
          answers: { V04: "energy = 80" },
          ticketLine: "Старая реплика",
          selectedCancelled: true,
          lastRunCancelled: null,
          steps: {},
        }),
      ),
    key,
  );
  await page.reload();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByText(/вислоухая коза/)).toBeVisible();
  await button(page, "Пропустить").click();
  await expect(page.locator("h1")).toHaveText("Конец первой книги");
  expect(await saved(page)).toMatchObject({
    done: ["P01", "V04"],
    skipped: ["V02"],
    ticketLine: "Старая реплика",
  });
});

for (const [width, height] of [
  [1280, 800],
  [1440, 900],
  [1512, 982],
  [390, 844],
])
  test("the ending fits " + width + "x" + height, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    const shot = async (name: string) => {
      await page
        .locator("article img")
        .evaluateAll((all) =>
          Promise.all(all.map((img) => (img as HTMLImageElement).decode())),
        );
      await page.screenshot({
        path: `screenshots/V04-${name}-${width}-${info.project.name}.png`,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (width < 1100) return;
      const scale = await page
        .locator("main")
        .evaluate(
          (el) => getComputedStyle(el).getPropertyValue("--fit") || "1",
        );
      expect.soft(Number(scale), name).toBeGreaterThan(0.8);
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight),
      ).toBe(height);
    };
    const field = await open(page);
    await shot("goat");
    await button(page, "Открыть на закладке").click();
    await shot("task");
    await field.fill('meeting.city = "Yerevan"');
    await button(page, "Выполнить").click();
    await button(page, "Подсказка").click();
    await shot("progress");
    await field.fill(tasks.V04.example);
    await button(page, "Выполнить").click();
    await shot("done");
    await button(page, "Закрыть книгу").click();
    await shot("back");
  });
