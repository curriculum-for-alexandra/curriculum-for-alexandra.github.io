import { test, expect, type Page } from "@playwright/test";

const key = "yes-book:book1:v1";
const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
const button = (page: Page, name: string) =>
  // Стрелка у главной кнопки входит в её доступное имя.
  page.getByRole("button", { name: new RegExp("^" + name + "$") });
const frame = (page: Page, name: "gift" | "juggling" | "caught" | "endless") =>
  page.getByRole("img", {
    name: {
      gift: /вручает/,
      juggling: /жонглирует тремя/,
      caught: /поймал все/,
      endless: /никак не может остановиться/,
    }[name],
  });
const both = "kirill.startJuggle()\nkirill.stopJuggle()";
async function open(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "На три счёта" }).click();
  await expect(page.locator("h1")).toHaveText("На три счёта");
  await page.waitForFunction(() => !document.documentElement.dataset.motion);
  return page.getByRole("textbox");
}

test("two commands: the middle frame stays and the line is in step", async ({
  page,
}) => {
  const field = await open(page);
  await expect(field).toHaveValue("");
  await expect(frame(page, "gift")).toBeVisible();
  await expect(page.getByText("В книге, разумеется.")).toBeVisible();
  await expect(page.locator("article svg")).toHaveCount(0);

  await field.fill("");
  await field.pressSequentially("kirill.");
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options).toHaveCount(3);
  await expect(options.nth(0)).toContainText("canJuggle");
  await page.getByRole("option", { name: "startJuggle()" }).click();
  await field.press("End");
  await field.press("Enter");
  await field.pressSequentially("kirill.sto");
  await field.press("Tab");
  await expect(field).toHaveValue(both);

  // Время каждого кадра и подсвеченной строки измеряется в самой странице.
  await page.evaluate(() => {
    const log: [string, number, number][] = [];
    Object.assign(window, { log });
    const look = () => {
      const shown = document.querySelector<HTMLImageElement>(
        'article img[data-shown="true"]',
      )!;
      const lines = [...document.querySelector("section pre")!.children];
      const line = lines.findIndex((el) => el.className);
      if (log.at(-1)?.[0] !== shown.alt || log.at(-1)?.[1] !== line)
        log.push([shown.alt, line, performance.now()]);
    };
    look();
    new MutationObserver(look).observe(document.querySelector("main")!, {
      subtree: true,
      childList: true,
      attributes: true,
    });
  });
  await button(page, "Выполнить").click();
  await expect(frame(page, "juggling")).toBeVisible();
  await expect(button(page, "Выполнить")).toBeDisabled();
  expect((await saved(page)).done).toEqual([]);
  await expect(frame(page, "caught")).toBeVisible();
  const log = await page.evaluate(
    () => (window as unknown as { log: [string, number, number][] }).log,
  );
  expect(log.map(([alt, line]) => [alt.split(" ")[1], line])).toEqual([
    ["с", -1],
    ["жонглирует", 0],
    ["поймал", 1],
  ]);
  const held = log[2][2] - log[1][2];
  expect(held).toBeGreaterThan(2400);
  expect(held).toBeLessThan(3200);

  await expect(page.getByText(/с небольшими перерывами/)).toBeVisible();
  await expect(page.getByText(/Надо поискать senseOfHumor/)).toBeVisible();
  await expect(page.getByText(/Третий положила между ними/)).toBeVisible();
  await expect(page.getByText("— Вот и будет о чём поговорить.")).toBeVisible();
  expect(await saved(page)).toMatchObject({ done: ["P02"], glossary: ["P02"] });
  await button(page, "Продолжить").click();
  await expect(page.locator("h1")).toHaveText("Мандарин неопределённого типа");
});

test("single commands are experiments, reset returns the scene", async ({
  page,
}) => {
  const field = await open(page);
  const run = async (code: string) => {
    await field.fill(code);
    await field.press("Control+Enter");
  };
  await run("kirill.canJuggle");
  await expect(page.getByText("kirill.canJuggle → true")).toBeVisible();
  await expect(frame(page, "gift")).toBeVisible();
  await run("kirill.stopJuggle()");
  await expect(page.getByText(/Ловить пока нечего/)).toBeVisible();
  await run("kirill.startJuggle()");
  await expect(frame(page, "endless")).toBeVisible();
  await page.waitForTimeout(3000);
  await field.fill("");
  await expect(frame(page, "endless")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await run("kirill.stopJuggle()");
  await expect(frame(page, "caught")).toBeVisible();
  await expect(page.getByText(/в два приёма/)).toBeVisible();
  expect((await saved(page)).done).toEqual([]);

  await run("kirill.startJuggle()");
  await button(page, "Начать сначала").click();
  await expect(frame(page, "gift")).toBeVisible();
  await expect(field).toHaveValue("");
  await expect(page.getByText("В книге, разумеется.")).toBeVisible();

  // Правка посреди трюка отменяет отложенную команду.
  await run(both);
  await expect(frame(page, "juggling")).toBeVisible();
  await field.fill("kirill.");
  await page.waitForTimeout(3000);
  await expect(frame(page, "endless")).toBeVisible();
  expect((await saved(page)).done).toEqual([]);
});

test("console, old bookmark and a second visit", async ({ page }) => {
  await page.addInitScript((key) => {
    // Закладка прежней версии, где разворот решали через juggle() и stop().
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          page: "P02",
          resume: "P02",
          done: ["P01", "P02"],
          skipped: [],
          glossary: ["P01", "P02"],
          secrets: ["F04"],
          ticketLine: "Старая реплика",
          selectedCancelled: true,
          lastRunCancelled: null,
          steps: {},
        }),
      );
  }, key);
  await page.goto("./");
  const field = page.getByRole("textbox");
  await expect(frame(page, "caught")).toBeVisible();
  await expect(field).toHaveValue(both);
  await expect(button(page, "Продолжить")).toBeVisible();
  await button(page, "Начать сначала").click();
  await expect(frame(page, "gift")).toBeVisible();
  await expect(field).toHaveValue("");

  const names = await page.evaluate(() => Object.keys(window.kirill!));
  expect(names).toEqual(
    expect.arrayContaining(["canJuggle", "startJuggle", "stopJuggle"]),
  );
  expect(names).not.toContain("juggle");
  expect(names).not.toContain("stop");
  expect(await page.evaluate(() => window.kirill!.canJuggle)).toBe(true);
  await page.evaluate(() => window.kirill!.startJuggle());
  await expect(frame(page, "endless")).toBeVisible();
  await page.evaluate(() => window.kirill!.stopJuggle());
  await expect(frame(page, "caught")).toBeVisible();

  await field.fill(both);
  await button(page, "Выполнить").click();
  await expect(button(page, "Продолжить")).toBeVisible();
  await page.reload();
  await expect(page.getByText(/поймал последний мандарин/)).toBeVisible();
  const state = await saved(page);
  expect(state.done).toEqual(["P01", "P02"]);
  expect(state.ticketLine).toBe("Старая реплика");
  await page.getByRole("button", { name: /Справочник/ }).click();
  await expect(page.getByRole("dialog")).toContainText("startJuggle");
});

for (const [width, height] of [
  [1280, 800],
  [1440, 900],
  [1512, 982],
])
  test("P02 states fit " + width + "x" + height, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    const field = await open(page);
    const shot = async (name: string) => {
      await page
        .locator("article img")
        .evaluateAll((all) =>
          Promise.all(all.map((img) => (img as HTMLImageElement).decode())),
        );
      const scale = await page
        .locator("main")
        .evaluate((el) => getComputedStyle(el).getPropertyValue("--fit"));
      expect(Number(scale), name).toBeGreaterThan(0.89);
      expect(
        await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
        ]),
      ).toEqual([width, height]);
      await page.screenshot({
        path: `screenshots/P02-${name}-${width}-${info.project.name}.png`,
      });
    };
    await shot("gift");
    await field.fill("kirill.startJuggle()");
    await button(page, "Выполнить").click();
    await expect(frame(page, "endless")).toBeVisible();
    await shot("endless");
    await button(page, "Начать сначала").click();
    for (const name of ["Подсказка", "Ещё подсказка", "Ещё подсказка"])
      await button(page, name).click();
    await shot("hints");
    await button(page, "Показать решение").click();
    await expect(field).toHaveValue(both);
    await button(page, "Выполнить").click();
    await expect(frame(page, "juggling")).toBeVisible();
    await shot("juggling");
    await expect(button(page, "Продолжить")).toBeVisible();
    await shot("caught");
  });
