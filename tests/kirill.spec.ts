import { test, expect, type Page } from "@playwright/test";

const idle = (page: Page) =>
  page.waitForFunction(() => !document.documentElement.dataset.motion);
async function openP01(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "Право первого слова" }).click();
  await page.getByRole("button", { name: "Заглянуть в книгу" }).click();
  await idle(page);
  return page.getByRole("textbox");
}
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("yes-book:book1:v1")!));

test("discover, complete with keyboard and mouse, then speak", async ({
  page,
}) => {
  const editor = await openP01(page);
  const list = page.getByRole("listbox");
  await editor.click();
  await page.keyboard.press("End");
  await page.keyboard.type(".");
  await expect(list.getByRole("option")).toHaveCount(9);
  await expect(page.getByText(/есть свойства/)).toBeVisible();
  await page.keyboard.type("is");
  await expect(list.getByRole("option")).toHaveCount(2);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(editor).toHaveValue("kirill.isHungry");
  await expect(list).toHaveCount(0);
  expect((await saved(page)).kirill.reaction).toBeUndefined();

  await editor.fill("kirill.");
  await list.getByRole("option", { name: "standUp()" }).click();
  await expect(editor).toHaveValue("kirill.standUp()");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("img", { name: "Кирилл стоит" })).toBeVisible();
  await idle(page);
  expect(await page.evaluate(() => window.kirill!.isStanding)).toBe(true);
  await page.evaluate(() => window.kirill!.sitDown());
  await expect(page.getByRole("img", { name: "Кирилл сидит" })).toBeVisible();

  await editor.fill("kirill.");
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await page.keyboard.press("Control+Space");
  await expect(list).toBeVisible();
  await editor.blur();
  await expect(list).toHaveCount(0);

  await editor.fill("");
  await editor.pressSequentially("kirill.sa");
  await page.keyboard.press("Tab");
  await page.keyboard.type("А вы любите Параджанова?");
  await expect(list).toHaveCount(0);
  await page.keyboard.press("Meta+Enter");
  await expect(page.getByText("Александра медленно закрыла")).toBeVisible();
  await idle(page);
  await page.reload();
  const state = await saved(page);
  expect(state.done).toEqual(["P01"]);
  expect(state.ticketLine).toBe("А вы любите Параджанова?");
});

test("illustrates each command and comments only on the first actual seat change", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const editor = await openP01(page);
  const run = async (code: string) => {
    await editor.fill(code);
    await editor.press("Control+Enter");
    await idle(page);
  };
  const question = page.getByText(/Физкультурник/);
  await run("kirill.sitDown()");
  await expect(question).toHaveCount(0);
  await run("kirill.standUp()");
  await run("kirill.sitDown()");
  await expect(question).toBeVisible();
  await run("kirill.standUp()");
  await run("kirill.sitDown()");
  await expect(question).toHaveCount(0);
  for (const alt of [
    "Кирилл смотрит в окно маршрутки",
    "Кирилл смотрит, как Александра читает книгу",
    "Золотая коза на брошке подмигивает Кириллу",
    "Кирилл смотрит в окно маршрутки",
  ]) {
    await run("kirill.lookAround()");
    await expect(page.getByAltText(alt)).toHaveJSProperty("complete", true);
    expect(
      await page
        .getByAltText(alt)
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  }
  await run("kirill.think()");
  await expect(
    page
      .locator('[data-kind="thought"]')
      .filter({ hasText: "Корпускулярно-волновой дуализм." }),
  ).toBeVisible();
  await page.screenshot({ path: "screenshots/p01-think-1280.png" });
  await run('kirill.say("За окном горы!")');
  await expect(page.locator('[data-kind="speech"]')).toHaveText(
    "За окном горы!",
  );
  await expect(page.getByAltText("Кирилл говорит")).toBeVisible();
  await expect(page.getByRole("button", { name: /Послушать/ })).toHaveCount(0);
  await page.screenshot({ path: "screenshots/p01-say-1280.png" });
});

test("draft, eggs and old bookmarks survive reload", async ({ page }) => {
  const editor = await openP01(page);
  await editor.fill("kirill.look");
  await page.reload();
  await expect(editor).toHaveValue("kirill.look");
  for (let i = 0; i < 5; i++)
    await page.evaluate(() => window.kirill!.lookAround());
  await expect.poll(async () => (await saved(page)).secrets).toEqual(["F05"]);
  expect((await saved(page)).done).toEqual([]);

  await page.evaluate(() => {
    const b = JSON.parse(localStorage.getItem("yes-book:book1:v1")!);
    delete b.kirill;
    Object.assign(b, {
      done: ["P01"],
      ticketLine: "Старая реплика",
      spellsOpen: true,
    });
    localStorage.setItem("yes-book:book1:v1", JSON.stringify(b));
  });
  await page.reload();
  await expect(editor).toHaveValue('kirill.say("Старая реплика")');
  await editor.fill('kirill.say("Новая")');
  await editor.press("Control+Enter");
  await expect
    .poll(async () => (await saved(page)).kirill?.reaction?.text)
    .toBe("Новая");
  expect((await saved(page)).ticketLine).toBe("Старая реплика");
});

test("rereading starts the scene over and keeps the progress", async ({
  page,
}) => {
  const editor = await openP01(page);
  const click = async (name: string) => {
    await page.getByRole("button", { name }).click();
    await idle(page);
  };
  const run = async (code: string) => {
    await editor.fill(code);
    await editor.press("Control+Enter");
    await idle(page);
  };
  const ending = page.getByText("Александра медленно закрыла");
  const next = page.getByRole("button", { name: "Продолжить" });
  const fresh = async () => {
    await expect(editor).toHaveValue("kirill");
    await expect(page.getByRole("img", { name: "Кирилл сидит" })).toBeVisible();
    await expect(page.getByText(/Поставь точку/)).toBeVisible();
    await expect(page.locator("aside")).toHaveCount(0);
    await expect(ending).toHaveCount(0);
    await expect(next).toHaveCount(0);
  };
  await click("Подсказка");
  await run("kirill.standUp()");
  await editor.fill("kirill.jump()");
  await click("Выполнить");
  await click("Перечитать сцену");
  await expect(editor).toHaveCount(0);
  await click("Заглянуть в книгу");
  await fresh();
  await expect(page.getByRole("button", { name: "Подсказка" })).toBeVisible();

  await run('kirill.say("Первая")');
  await expect(ending).toBeVisible();
  await click("Перечитать сцену");
  await page.reload();
  await click("Заглянуть в книгу");
  await fresh();
  await page.reload();
  await fresh();
  expect(await saved(page)).toMatchObject({
    done: ["P01"],
    ticketLine: "Первая",
  });
  expect(await page.evaluate(() => window.kirill!.isStanding)).toBe(false);
  await click("Справочник");
  await expect(page.getByRole("dialog").locator("dt")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await run('kirill.say("")');
  await expect(ending).toHaveCount(0);
  await run('kirill.say("Вторая")');
  await expect(ending).toBeVisible();
  await expect(next).toBeVisible();
});

for (const [width, height] of [
  [1280, 650],
  [1280, 800],
  [1440, 900],
  [1512, 982],
])
  test("P01 states fit " + width + "x" + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const shot = async (name: string) => {
      await idle(page);
      await page.screenshot({
        animations: "disabled",
        path: `screenshots/p01-${name}-${width}.png`,
      });
    };
    await page.goto("./");
    await page.getByRole("button", { name: "Открыть книгу" }).click();
    await page.getByRole("button", { name: /Оглавление/ }).click();
    await page.getByRole("button", { name: "Непредусмотренный багаж" }).click();
    await shot("bench");
    await page.getByRole("button", { name: /Оглавление/ }).click();
    await page.getByRole("button", { name: "Право первого слова" }).click();
    await shot("intro");
    const bottom = async (selector: string) => {
      const box = (await page.locator(selector).last().boundingBox())!;
      return box.y + box.height;
    };
    const folio = (await page.locator("footer").boundingBox())!;
    expect(await bottom("article p")).toBeLessThan(folio.y);
    await page.getByRole("button", { name: "Заглянуть в книгу" }).click();
    await shot("discovery");
    const editor = page.getByRole("textbox");
    await editor.click();
    await page.keyboard.press("End");
    await page.keyboard.type(".");
    const box = (await page.getByRole("listbox").boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await shot("menu");
    await page.keyboard.press("Escape");
    for (let i = 0; i < 3; i++)
      await page.getByRole("button", { name: /одсказк|решение/ }).click();
    await shot("hints");
    await page.getByRole("button", { name: "Выполнить" }).click();
    await shot("done");
    expect(
      await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]),
    ).toEqual([width, height]);
  });
