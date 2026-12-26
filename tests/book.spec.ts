import { tonicIds } from "../src/content/chapters/tonic";
import { tasks } from "../src/content/book";
import { test, expect, type Page } from "@playwright/test";
async function waitForTurn(page: Page) {
  await page.waitForFunction(() => !document.documentElement.dataset.motion);
}
async function clickButton(page: Page, name: string) {
  await page.getByRole("button", { name }).first().click();
  await waitForTurn(page);
}
async function takeMinibus(page: Page) {
  const refresh = page.getByRole("button", { name: "Обновить табло" });
  for (let i = 0; i < 10; i++) await refresh.click();
  await page
    .getByRole("button", { name: "Отправиться искать маршрутку" })
    .click();
  await clickButton(page, "Открыть найденную книгу");
  await clickButton(page, "Перелистнуть страницу");
  await clickButton(page, "Сесть в маршрутку");
  await clickButton(page, "Заглянуть в книгу");
}

test("first reading", async ({ page: original, context }, info) => {
  let page = original;
  test.setTimeout(Math.max(info.timeout, 480000));
  const click = (name: string) => clickButton(page, name);
  const snap = async (name: string) => {
    await waitForTurn(page);
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.evaluate(async () => {
      const urls = new Set(
        Array.from(document.querySelectorAll("main,main *")).flatMap((el) =>
          [null, "::before", "::after"].flatMap((pseudo) =>
            Array.from(
              getComputedStyle(el, pseudo).backgroundImage.matchAll(
                /url\("([^"]+)"\)/g,
              ),
              (m) => m[1],
            ),
          ),
        ),
      );
      await Promise.all(
        [...urls].map((src) => {
          const img = new Image();
          img.src = src;
          return img.decode();
        }),
      );
    });
    await page
      .locator("img")
      .evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
      );
    await page.screenshot({
      animations: "disabled",
      fullPage: true,
      path:
        "screenshots/" +
        name +
        (info.project.name === "webkit" ? "-webkit" : "") +
        ".png",
    });
  };
  await page.goto("./");
  await snap("cover");
  await click("Открыть книгу");
  await snap("airport");
  await takeMinibus(page);
  await snap("P01");
  const text = "А «Мы» ты читал?";
  const input = page.getByRole("textbox");
  await input.fill("kirill.say(" + JSON.stringify(text) + ")");
  await input.press("Meta+Enter");
  await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  await snap("P01-result");
  await click("Продолжить");
  await page.reload();
  await snap("P02");
  await click("Выполнить");
  await expect(
    page.getByText("А теперь кто-нибудь его остановит?"),
  ).toBeVisible();
  await page.getByRole("textbox").fill("kirill.juggle()\nkirill.stop()");
  await click("Выполнить");
  await expect(page.getByText("Все три снова в руках")).toBeVisible();
  await click("Продолжить");
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await click("Дальше по дороге");
  const choose = async (value: string) => {
    const input = page.getByRole("textbox");
    if (await page.getByRole("combobox").count())
      await page.getByRole("combobox").selectOption(value);
    else {
      const code = await input.inputValue();
      const lines = code.split("\n");
      if (code.startsWith("const nickname")) lines[2] = value;
      else if (code.startsWith("const coffee"))
        lines[2] = "let water = coffee " + value + " ratio";
      else if (code.startsWith("hasCoffee"))
        lines[0] = "hasCoffee " + value + " bookOpen";
      else lines[0] = lines[0].split(" = ")[0] + " = " + value;
      await input.fill(lines.join("\n"));
    }
    await click("Выполнить");
  };
  await snap("V01");
  await click("Выполнить");
  await expect(page.getByText(/Смотри, какой красивый храм/)).toBeVisible();
  await choose('"academic"');
  await expect(page.getByText(/сохранность сооружения/)).toBeVisible();
  await choose('"kirill"');
  await expect(page.getByText(/дуализме/)).toBeVisible();
  await snap("V01-result");
  await click("Продолжить");
  await click("Выполнить");
  await expect(page.getByText(/Пока на бумаге/)).toBeVisible();
  await choose("2");
  await expect(page.getByRole("img", { name: "Два мандарина" })).toBeVisible();
  await choose("3");
  await expect(page.getByText('typeof "3" → "string"')).toBeVisible();
  await expect(page.getByText('typeof 3 → "number"')).toBeVisible();
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((animation) => animation.playState !== "running"),
  );
  await snap("V02-result");
  await click("Оглавление");
  await snap("contents");
  await click("Обложка");
  await page.reload();
  await click("Продолжить чтение");
  await expect(page.getByRole("textbox")).toHaveValue(
    "let jugglingItems = 3\ntypeof jugglingItems",
  );
  await click("Продолжить");
  await click("Выполнить");
  await expect(page.getByText(/весьма непоследовательно/)).toBeVisible();
  await page.getByRole("textbox").fill("let isTalking = false");
  await expect(page.getByText(/весьма непоследовательно/)).toBeVisible();
  await expect(page.getByRole("img", { name: /половинки/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("textbox")).toHaveValue("let isTalking = true");
  await choose("false");
  await expect(page.getByRole("img", { name: /половинки/ })).toBeVisible();
  await expect(page.getByText(/весьма непоследовательно/)).toHaveCount(0);
  await snap("V03-result");
  await click("Продолжить");
  await click("Выполнить");
  await expect(page.getByText(/TypeError/)).toBeVisible();
  await snap("V04-error");
  await choose("energy = 80");
  await expect(page.getByText(/→ 80/)).toBeVisible();
  await snap("V04-result");
  await click("Справочник");
  await expect(page.getByRole("dialog").locator("section")).toHaveCount(6);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Йес/ })
    .scrollIntoViewIfNeeded();
  await snap("glossary");
  await click("Закрыть");
  await click("Перевернуть страницу");
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await click("Перейти к главе II");
  await snap("C01");
  await click("Выполнить");
  await expect(page.getByText(/Ты прибавила/)).toBeVisible();
  await choose("*");
  await expect(page.getByText(/288 г/)).toBeVisible();
  await page.close();
  page = await context.newPage();
  await page.goto("./");
  await expect(page.getByRole("textbox")).toHaveValue(/coffee \* ratio/);
  await expect(page.getByRole("textbox")).toHaveValue(/^const coffee = 15/);
  await click("Выполнить");
  await expect(page.getByText(/240 г/)).toBeVisible();
  await snap("C01-result");
  await click("Продолжить");
  await snap("C02");
  await click("Выполнить");
  await page.reload();
  await expect(page.getByText("Шу на блюдце · 1")).toBeVisible();
  await click("Выполнить");
  await click("Ещё раз");
  await expect(page.getByText("Третье придётся заказать")).toBeVisible();
  await snap("C02-result");
  await click("Продолжить");
  await choose("true");
  await expect(page.getByText("1 не равно 0")).toBeVisible();
  await choose("false");
  await page.reload();
  await choose("false");
  await expect(page.getByText("0 равно 0")).toBeVisible();
  await choose("true");
  await click("Продолжить");
  await click("Выполнить");
  await expect(page.getByRole("img", { name: "Светло" })).toHaveCount(3);
  await choose("&&");
  await expect(page.getByRole("img", { name: "Светло" })).toHaveCount(1);
  await click("А если наоборот?");
  await click("Книга открыта");
  await expect(page.getByText("!bookOpen → true")).toBeVisible();
  await snap("C04");
  await click("Читать дальше");
  await snap("I01");
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    800,
  );
  await click("Подсказка");
  await snap("hint");
  await expect(page.getByAltText(/Саша и Кирилл/)).toBeInViewport({
    ratio: 0.99,
  });
  const cats = page.getByRole("textbox");
  await cats.fill(
    (await cats.inputValue()).replace("Привет, Тоник!", "Привет, Джин!"),
  );
  await click("Выполнить");
  await expect(page.getByText(/Сейчас к Кириллу подошёл Тоник/)).toBeVisible();
  await cats.fill(
    (await cats.inputValue()).replace(/Джин!([^!]+)$/, "Тоник!$1"),
  );
  await click("Выполнить");
  await expect(page.getByText(/Я их, между прочим/)).toBeVisible();
  await click("Продолжить");
  await choose("Кирилл слушает джаз");
  await expect(page.getByText(/До музыки/)).toBeVisible();
  await choose("Саша читает");
  await page.reload();
  await choose("Кирилл слушает джаз");
  await snap("I02");
  await click("Продолжить");
  await choose("Кирилл каламбурит");
  await click("А если есть только книга?");
  await choose("Саша читает");
  await click("Продолжить");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const experiment = page.getByRole("textbox");
  for (const id of tonicIds) {
    if (id === "T06")
      await page.getByRole("combobox").selectOption("Останется");
    if (id !== "T07") await experiment.fill(tasks[id].example);
    await click("Выполнить");
    if (id === "T07") {
      await click("Второй опыт");
      await experiment.fill(
        (await experiment.inputValue()) + "conductExperiment(otherItems)",
      );
      await click("Выполнить");
    }
    await click("Продолжить");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click("Прожить эту версию");
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await click("Посмотреть другую версию");
  await page.reload();
  await expect(page.getByText(/Выбор изменён/)).toBeVisible();
  await expect(page.getByText("Рейс отменили.")).toBeVisible();
  await click("Прожить эту версию");
  await expect(page.getByText("Самолёт вылетел вовремя.")).toBeVisible();
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  await snap("I03-sky");
  await click("Открыть письмо");
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await click("Вернуться к развилке");
  await click("Посмотреть другую версию");
  await click("Прожить эту версию");
  await snap("I03-road");
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await click("Открыть письмо");
  await snap("letter");
  await expect(page.getByText(/С Новым годом/)).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("yes-book:book1:v1")!).done,
    ),
  ).toHaveLength(20);
  await click("Перечитать с начала");
  await click("Продолжить чтение");
  await expect(page.getByText("Вылет в 15:00")).toBeVisible();
});
test("demo, keyboard, storage, skips and reset", async ({ page }) => {
  test.slow();
  const click = (name: string) => clickButton(page, name);
  await page.goto("./");
  await click("Открыть книгу");
  await takeMinibus(page);
  const input = page.getByRole("textbox");
  await expect(input).toHaveValue("kirill");
  await input.fill('kirill.say("   ")');
  await click("Выполнить");
  await expect(page.getByText(/выразительно промолчал/)).toBeVisible();
  await click("Подсказка");
  await click("Ещё подсказка");
  await click("Показать решение");
  await expect(input).toHaveValue('kirill.say("Привет!")');
  await click("Выполнить");
  await click("Справочник");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Справочник/ })).toBeFocused();
  await click("Продолжить");
  await click("Пропустить");
  await click("Дальше по дороге");
  for (let i = 0; i < 4; i++) await click("Пропустить");
  await click("Перейти к главе II");
  for (let i = 0; i < 14; i++) await click("Пропустить");
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("yes-book:book1:v1")!));
  expect((await read()).ticketLine).toBeUndefined();
  expect((await read()).skipped).toEqual([
    "P02",
    "V01",
    "V02",
    "V03",
    "V04",
    "C01",
    "C02",
    "C03",
    "C04",
    "I01",
    "I02",
    ...tonicIds,
    "I03",
  ]);
  await click("Оглавление");
  await click("Стереть закладку");
  await click("Оставить");
  expect((await read()).page).toBe("letter");
  await click("Оглавление");
  await click("Стереть закладку");
  await click("Стереть");
  expect(await read()).toBeNull();
});
test("memory mode and narrow screens", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error();
      },
    }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.getByText(/После закрытия/)).toBeVisible();
  await clickButton(page, "Открыть книгу");
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByText("Вопрос о тождестве").click();
  for (const [width, height] of [
    [1440, 900],
    [1280, 650],
    [640, 400],
    [375, 720],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByText("Выполнить").click();
  await expect(page.getByText(/Сейчас к Кириллу подошёл/)).toHaveCount(2);
});
test("corrupt bookmark is preserved and unknown scene opens contents", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.setItem("yes-book:book1:v1", "{"));
  await page.reload();
  await clickButton(page, "Открыть книгу");
  expect(
    await page.evaluate(() => localStorage.getItem("yes-book:book1:v1")),
  ).toBe("{");
  await page.evaluate(() => localStorage.removeItem("yes-book:book1:v1"));
  await page.reload();
  await clickButton(page, "Открыть книгу");
  await page.evaluate(() => {
    const key = "yes-book:book1:v1";
    localStorage.setItem(
      key,
      JSON.stringify({
        ...JSON.parse(localStorage.getItem(key)!),
        page: "missing",
        ticketLine: "тест",
      }),
    );
  });
  await page.reload();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByText("Право первого слова").click();
  await expect(page.getByRole("textbox")).toHaveValue('kirill.say("тест")');
});
test("skip all, return to cats and solve with hints", async ({ page }) => {
  test.slow();
  const click = (name: string) => clickButton(page, name);
  await page.goto("./");
  await click("Открыть книгу");
  await takeMinibus(page);
  await click("Пропустить");
  await click("Пропустить");
  await click("Дальше по дороге");
  for (let i = 0; i < 4; i++) await click("Пропустить");
  await click("Перейти к главе II");
  for (let i = 0; i < 14; i++) await click("Пропустить");
  await expect(page.getByText(/С Новым годом/)).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Две дольки мандарина" }),
  ).toBeVisible();
  await click("Оглавление");
  await click("Вопрос о тождестве");
  await click("Подсказка");
  await click("Ещё подсказка");
  await click("Показать решение");
  await click("Выполнить");
  await page.reload();
  const b = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("yes-book:book1:v1")!),
  );
  expect(b.done).toEqual(["I01"]);
  expect(b.skipped).toEqual([
    "P01",
    "P02",
    "V01",
    "V02",
    "V03",
    "V04",
    "C01",
    "C02",
    "C03",
    "C04",
    "I02",
    ...tonicIds,
    "I03",
  ]);
});
test("console gestures share the scene without completing P02", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) => clickButton(page, name);
  expect(await page.evaluate(() => window.kirill!.juggle())).toContain(
    "На три счёта",
  );
  await click("Открыть книгу");
  await click("Оглавление");
  await click("Право первого слова");
  await page.evaluate(() => window.kirill!.say("А «Мы» ты читал?"));
  await expect(page.getByRole("textbox")).toHaveValue(
    'kirill.say("А «Мы» ты читал?")',
  );
  await click("Продолжить");
  await page.evaluate(() => window.kirill!.juggle());
  await expect(
    page.getByRole("img", { name: "Мандарины в воздухе" }),
  ).toBeVisible();
  await page.evaluate(() => window.kirill!.stop());
  await expect(
    page.getByRole("img", { name: "Три мандарина в руках" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("yes-book:book1:v1")!).done,
    ),
  ).toEqual(["P01"]);
  await click("Оглавление");
  await click("Вопрос о тождестве");
  await page.evaluate(() => window.kirill!.listenToJazz());
  await expect(page.getByText(/слушает джаз/)).toBeVisible();
  expect(await page.evaluate(() => window.kirill!.say("Мимо"))).toContain(
    "Право первого слова",
  );
});
test("quota failure, draft preservation, keyboard and chapter navigation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("quota", "QuotaExceededError");
    };
  });
  await page.goto("./");
  const click = (name: string) => clickButton(page, name);
  await click("Открыть книгу");
  await click("Оглавление");
  await click("Храм");
  await expect(page.getByText(/После закрытия/)).toBeVisible();
  await page.getByRole("textbox").fill('let vocabulary = "academic"');
  await click("Справочник");
  await expect(page.getByText(/Здесь появятся/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox")).toHaveValue(
    'let vocabulary = "academic"',
  );
  await click("Подсказка");
  await click("Ещё подсказка");
  await click("Показать решение");
  await expect(page.getByText(/дуализме/)).toHaveCount(0);
  await page.getByRole("button", { name: "Выполнить" }).press("Enter");
  await click("Ещё раз");
  await click("Справочник");
  await expect(page.getByRole("dialog").locator("section")).toHaveCount(1);
  await click("Закрыть");
  await click("Продолжить");
  await click("Оглавление");
  await click("Обложка");
  await click("Продолжить чтение");
  await expect(
    page.getByRole("heading", { name: "Мандариновая опись" }),
  ).toBeVisible();
  for (const [width, height] of [
    [1440, 900],
    [1280, 650],
    [640, 400],
    [375, 720],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
test("book emblem, saved demonstration and glossary return", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) => clickButton(page, name);
  await click("Открыть книгу");
  await click("Оглавление");
  await click("Право первого слова");
  await click("Заглянуть в книгу");
  await click("Подсказка");
  await click("Ещё подсказка");
  await click("Показать решение");
  await click("Выполнить");
  await page.reload();
  await click("Продолжить");
  await click("Пропустить");
  await expect(page.getByText("Привет!", { exact: true })).toBeVisible();
  await click("Открыть справочник по тиснению");
  await click("Право первого слова");
  await expect(
    page.getByRole("heading", { name: "Право первого слова" }),
  ).toBeFocused();
  await click("Выполнить");
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("yes-book:book1:v1")!).ticketLine,
    ),
  ).toBeUndefined();
});
test("memory only flight and letter with no ticket line", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("offline");
      },
    }),
  );
  await page.goto("./");
  const click = (name: string) => clickButton(page, name);
  await expect(page.getByText(/После закрытия/)).toBeVisible();
  await click("Открыть книгу");
  await takeMinibus(page);
  for (let i = 0; i < 2; i++) await click("Пропустить");
  await click("Дальше по дороге");
  for (let i = 0; i < 4; i++) await click("Пропустить");
  await click("Перейти к главе II");
  for (let i = 0; i < 13; i++) await click("Пропустить");
  const flight = page.getByRole("textbox");
  await flight.fill((await flight.inputValue()).replace("true", "false"));
  await click("Прожить эту версию");
  await expect(page.getByText("Самолёт вылетел вовремя.")).toBeVisible();
  await click("Открыть письмо");
  await expect(
    page.getByRole("img", { name: "Две дольки мандарина" }),
  ).toBeVisible();
  await click("Вернуться к развилке");
  await expect(page.getByText("Самолёт вылетел вовремя.")).toBeVisible();
});
test("coffee reset, hints and narrow layout", async ({ page }) => {
  const click = (name: string) => clickButton(page, name);
  await page.goto("./");
  await click("Открыть книгу");
  await click("Оглавление");
  await click("На расстоянии");
  await click("Подсказка");
  await click("Ещё подсказка");
  await click("Показать решение");
  await click("Выполнить");
  await click("Продолжить");
  await expect(page.getByRole("textbox")).toHaveValue(/^const coffee = 15/);
  await click("Выполнить");
  await click("Продолжить");
  await click("Выполнить");
  await click("Выполнить");
  await click("Вернуть пример");
  await expect(page.getByText("Шу на блюдце · 2")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Шу на блюдце · 2")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 720 });
  for (let i = 0; i < 13; i++) {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
    await click("Пропустить");
  }
  await expect(page.getByText(/С Новым годом/)).toBeVisible();
});
test("exact multiline ticket survives both routes and markup stays literal", async ({
  page,
}) => {
  const text = '  «А „Мы“ ты читал?» "да"\n<b>  ';
  const click = (name: string) => clickButton(page, name);
  await page.goto("./");
  await click("Открыть книгу");
  await takeMinibus(page);
  await page
    .getByRole("textbox")
    .fill("kirill.say(" + JSON.stringify(text) + ")");
  await click("Выполнить");
  await click("Оглавление");
  await click("А что, если?");
  await click("Прожить эту версию");
  await page.reload();
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await click("Посмотреть другую версию");
  await click("Прожить эту версию");
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  await click("Открыть письмо");
  expect(await page.getByText(text, { exact: true }).textContent()).toBe(text);
  await expect(page.locator("main b")).toHaveCount(0);
});
