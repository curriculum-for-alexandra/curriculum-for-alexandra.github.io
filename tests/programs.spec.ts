import { test, expect, type Page } from "@playwright/test";
import { cards } from "../src/content/chapters/programs";
import { pages, tasks } from "../src/content/book";

const key = "yes-book:book1:v1";
const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
// Стрелка у главной кнопки входит в её доступное имя.
const button = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp("^" + name + "$") });
const output = (page: Page) =>
  page.getByRole("list", { name: "Вывод программы" }).getByRole("listitem");
async function open(page: Page, id: "V01" | "V02" | "V03") {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: pages[id].title })
    .click();
  await expect(page.locator("h1")).toHaveText(pages[id].title);
  await page.waitForFunction(() => !document.documentElement.dataset.motion);
  return page.getByRole("textbox");
}

test("V02: lessons, own experiments and sharing the mandarin", async ({
  page,
}) => {
  const field = await open(page, "V02");
  const whole = page.locator('article img[alt*="последний мандарин"]');
  const shared = page.locator('article img[alt*="по половинке мандарина"]');
  await expect(whole).toBeVisible();
  await expect(page.getByText("— Пополам?")).toBeVisible();
  await expect(page.getByAltText(/последний мандарин/)).toBeVisible();
  for (const [i, card] of cards.V02.entries()) {
    await expect(page.getByRole("heading", { name: card.title })).toBeVisible();
    await expect(field).toHaveValue(card.code);
    await button(page, "Выполнить").click();
    await expect(output(page).first()).toBeVisible();
    if (i < cards.V02.length - 1) await button(page, "Дальше ›").click();
  }
  await expect(button(page, "Дальше ›")).toBeDisabled();
  await button(page, "‹ Назад").click();
  // Главный опыт пособия: число превращается в строку.
  await button(page, "Выполнить").click();
  await expect(output(page)).toHaveText(["5number", "numberstring"]);
  await field.fill(cards.V02[3].code.replace("3", '"3"'));
  await field.press("Control+Enter");
  await expect(output(page)).toHaveText(["32string", "stringstring"]);
  await expect(page.getByText(/соединил их, а не сложил/)).toBeVisible();
  await field.fill("console.log(a");
  await field.press("Control+Enter");
  await expect(page.getByRole("alert")).toContainText("скобки");
  expect((await saved(page)).glossary).toEqual([]);

  await button(page, "Перейти к заданию").click();
  await expect(field).toHaveValue(tasks.V02.starter);
  await button(page, "Выполнить").click();
  await expect(output(page)).toHaveText(["0.5number"]);
  await expect(page.getByText(/сам превратил её в число/)).toBeVisible();
  await expect(whole).toBeVisible();
  expect((await saved(page)).done).toEqual([]);

  const before = await saved(page);
  await button(page, "Проверить на черновике").click();
  await field.fill("typeof mandarins");
  await field.press("Control+Enter");
  await expect(
    page.locator("section code", { hasText: '"string"' }),
  ).toBeVisible();
  expect(await saved(page)).toEqual(before);
  await button(page, "К заданию").click();
  await expect(field).toHaveValue(tasks.V02.starter);

  const own =
    "const mandarins = 1 // последний\nconst people = 2\nconst portion = mandarins / people\nconsole.";
  await field.fill(own);
  await expect(page.getByRole("option", { name: "log()" })).toBeVisible();
  await field.press("Tab");
  await field.pressSequentially("por");
  await field.press("Tab");
  await expect(field).toHaveValue(own + "log(portion)");
  await page.reload();
  await expect(field).toHaveValue(own + "log(portion)");
  await button(page, "Выполнить").click();
  await expect(page.getByText("— Удивительная точность.")).toBeVisible();
  await expect(shared).toBeVisible();
  expect(await saved(page)).toMatchObject({
    done: ["V02"],
    glossary: ["V02"],
    programs: { V02: { complete: true, task: true } },
  });
  await page.reload();
  await expect(shared).toBeVisible();
  await expect(page.getByText("— Удивительная точность.")).toBeVisible();
  await page.getByRole("button", { name: /Справочник/ }).click();
  for (const term of ["typeof", "Присваивание", "Комментарий", "Соединение"])
    await expect(page.getByRole("dialog")).toContainText(term);
  await page.keyboard.press("Escape");
  await button(page, "Продолжить").click();
  await expect(page.locator("h1")).toHaveText("Храм");
});

test("V01: a style, a variable and the browser console", async ({ page }) => {
  const field = await open(page, "V01");
  await expect(page.getByAltText(/древний храм/)).toBeVisible();
  await field.fill("");
  await field.pressSequentially("kirill.");
  await page.getByRole("option", { name: "speak()" }).click();
  await field.pressSequentially('"poetic"');
  await field.press("Control+Enter");
  await expect(page.getByRole("alert")).toContainText("Такого стиля");
  await button(page, "Дальше ›").click();
  await button(page, "Выполнить").click();
  await expect(page.getByText(/поразительную сохранность/)).toHaveCount(2);

  await button(page, "Перейти к заданию").click();
  await button(page, "Выполнить").click();
  await expect(page.getByText("Смотри, какой красивый храм.")).toBeVisible();
  await field.fill('kirill.speak("kirill")');
  await button(page, "Выполнить").click();
  await expect(page.getByText(/дуализме\?/)).toBeVisible();
  await expect(page.getByText(/через переменную/)).toBeVisible();
  await page.evaluate(() => window.kirill!.speak("academic"));
  await expect(page.getByText(/поразительную сохранность/)).toBeVisible();
  expect(await page.evaluate(() => window.kirill!.speak("poetic"))).toContain(
    "Такого стиля",
  );
  expect((await saved(page)).done).toEqual([]);

  await field.fill("let mood = 'kirill'\nkirill.speak(mood)");
  await button(page, "Выполнить").click();
  await expect(page.getByText(/хочу выйти посмотреть храм/)).toBeVisible();
  await button(page, "Продолжить").click();
  await expect(page.locator("h1")).toHaveText("Тише едешь");
  expect((await saved(page)).done).toEqual(["V01"]);
});

test("V03: the music has a real state", async ({ page }) => {
  const field = await open(page, "V03");
  const on = page.getByRole("img", { name: /гремит музыка/ });
  const off = page.getByRole("img", { name: /Радио молчит/ });
  const singing = page.getByRole("img", { name: /Водитель поёт/ });
  await expect(on).toBeVisible();
  await expect(off).toHaveCount(0);
  await expect(page.getByText(/внезапно включил музыку/)).toBeVisible();
  await button(page, "Выполнить").click();
  await expect(output(page)).toHaveText([
    "trueboolean",
    "booleanstring",
    "stringstring",
  ]);
  await button(page, "Дальше ›").click();
  await expect(field).toHaveValue(/turnOffTheMusic/);
  await button(page, "Выполнить").click();
  await expect(output(page)).toHaveText(["falseboolean"]);
  await expect(off).toBeVisible();
  await button(page, "Дальше ›").click();
  await expect(on).toBeVisible();

  // Опыты в пособии не решают задание заранее.
  await button(page, "Выполнить").click();
  await button(page, "Перейти к заданию").click();
  await expect(field).toHaveValue("marshrutka.");
  await expect(on).toBeVisible();
  await expect(page.getByText("Музыка включена")).toBeVisible();
  await field.click();
  await expect(page.getByRole("option")).toHaveCount(7);
  await page.getByRole("option", { name: "volume", exact: true }).click();
  await field.press("Control+Enter");
  await expect(output(page)).toHaveText(["100number"]);

  const run = async (code: string) => {
    await field.fill(code);
    await field.press("Control+Enter");
  };
  await run('marshrutka.isMusicOn = "false"');
  await expect(page.getByRole("alert")).toContainText("это строка");
  await run("marshrutka.setVolume(0)");
  await expect(page.getByText(/с громкостью 0/)).toBeVisible();
  await expect(singing).toBeVisible();
  await expect(page.getByText(/сольное исполнение/)).toBeVisible();
  await run("marshrutka.volume = 100");
  await expect(on).toBeVisible();
  await run("marshrutka.volume = 40");
  await expect(page.getByText(/всё ещё играет/)).toBeVisible();
  await expect(singing).toBeVisible();
  await expect(page.getByLabel("Громкость 40")).toBeVisible();

  const before = await saved(page);
  await button(page, "Проверить на черновике").click();
  await field.fill("marshrutka.turnOffTheMusic()");
  await field.press("Control+Enter");
  await expect(page.getByText("Музыка выключена, громкость 40.")).toBeVisible();
  await expect(singing).toBeVisible();
  await button(page, "К заданию").click();
  expect(await saved(page)).toEqual(before);

  await run("marshrutka.isMusicOn = false");
  await expect(page.getByText("Музыка резко оборвалась.")).toBeVisible();
  await expect(
    page.getByText(/— Продолжай, — тихо сказала Саша/),
  ).toBeVisible();
  await expect(page.getByText(/Осталось проверить/)).toBeVisible();
  expect((await saved(page)).done).toEqual([]);
  await page.reload();
  await expect(off).toBeVisible();
  await run("console.log(marshrutka.isMusicOn)");
  await expect(
    page.getByText(/— Продолжай, — тихо сказала Саша/),
  ).toBeVisible();
  // Фраза видна ещё до проверки, поэтому ждём саму закладку.
  await expect.poll(async () => (await saved(page)).done).toEqual(["V03"]);
  await page.reload();
  await expect(
    page.getByText(/— Продолжай, — тихо сказала Саша/),
  ).toBeVisible();

  // Консоль браузера управляет той же маршруткой.
  expect(
    await page.evaluate(() => {
      const bus = window.marshrutka!;
      bus.turnOnTheMusic();
      bus.volume = 70;
      return [bus.from, bus.isMusicOn, bus.volume, bus.setVolume(300)];
    }),
  ).toEqual(["Yerevan", true, 70, "Громкость — это число от 0 до 100."]);
  await expect(singing).toBeVisible();
  await expect(page.getByLabel("Громкость 70")).toBeVisible();
  await expect(page.getByText(/— Продолжай, — тихо сказала Саша/)).toHaveCount(
    0,
  );
  await run("marshrutka.volume");
  await expect(output(page)).toHaveText(["70number"]);
  await run("marshrutka.turnOffTheMusic()\nmarshrutka.isMusicOn");
  await expect(
    page.getByText(/— Продолжай, — тихо сказала Саша/),
  ).toBeVisible();
  await page.getByRole("button", { name: /Справочник/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Состояние объекта");
  await page.keyboard.press("Escape");
  await button(page, "Продолжить").click();
  await expect(page.locator("h1")).toHaveText(
    "Некоторые обстоятельства будущего",
  );
  expect(await page.evaluate(() => "marshrutka" in window)).toBe(false);
});

test("old bookmark from the removed spread keeps its progress", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          page: "road",
          resume: "road",
          done: ["P01", "P02", "V01", "V02"],
          skipped: [],
          glossary: ["P01", "V01"],
          secrets: ["F04"],
          answers: {
            V01: '"academic"',
            V02: "3",
            V03: "false",
            V04: "energy = 80",
          },
          ticketLine: "Старая реплика",
          selectedCancelled: true,
          lastRunCancelled: null,
          steps: {},
        }),
      ),
    key,
  );
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Мандарин неопределённого типа");
  await expect(page.getByRole("status")).toHaveCount(0);
  await button(page, "Дальше ›").click();
  await expect(page.getByText("2 из 5")).toBeVisible();
  expect(await saved(page)).toMatchObject({
    page: "V02",
    done: ["P01", "P02", "V01", "V02"],
    ticketLine: "Старая реплика",
  });
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await expect(page.getByRole("dialog")).not.toContainText("На дорогу");
  const entries = await page
    .getByRole("dialog")
    .getByRole("button")
    .allTextContents();
  const at = (title: string) => entries.findIndex((t) => t.startsWith(title));
  expect(at("Храм")).toBe(at("Мандарин неопределённого типа") + 1);
});

for (const [width, height] of [
  [1280, 800],
  [1440, 900],
  [1512, 982],
])
  test(
    "program spreads fit " + width + "x" + height,
    async ({ page }, info) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height });
      for (const id of ["V02", "V01", "V03"] as const) {
        const shot = async (name: string) => {
          await page
            .locator("article img")
            .evaluateAll((all) =>
              Promise.all(all.map((img) => (img as HTMLImageElement).decode())),
            );
          await page.screenshot({
            path: `screenshots/${id}-${name}-${width}-${info.project.name}.png`,
          });
          const scale = await page
            .locator("main")
            .evaluate((el) => getComputedStyle(el).getPropertyValue("--fit"));
          expect.soft(Number(scale), id + " " + name).toBeGreaterThan(0.82);
          expect(
            await page.evaluate(() => [
              document.documentElement.scrollWidth,
              document.documentElement.scrollHeight,
            ]),
          ).toEqual([width, height]);
        };
        const field = await open(page, id).catch(async () => {
          throw Error(id);
        });
        for (const i of cards[id].keys()) {
          await button(page, "Выполнить").click();
          await shot("card" + (i + 1));
          if (i < cards[id].length - 1) await button(page, "Дальше ›").click();
        }
        await button(page, "Перейти к заданию").click();
        await shot("task");
        await button(page, "Выполнить").click();
        await button(page, "Подсказка").click();
        await button(page, "Ещё подсказка").click();
        if (id === "V03") await button(page, "Ещё подсказка").click();
        await shot("hints");
        await field.fill(tasks[id].example);
        await button(page, "Выполнить").click();
        await shot("done");
        await page.evaluate(() => localStorage.clear());
      }
    },
  );
