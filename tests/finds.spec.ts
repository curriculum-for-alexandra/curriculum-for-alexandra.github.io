import { test, expect } from "@playwright/test";
test("keyboard finds, reduced motion, replay and storage", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const button = (name: string) => page.getByRole("button", { name }).first();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("yes-book:book1:v1")!));
  async function shot(name: string) {
    await page
      .locator("img")
      .evaluateAll((images) =>
        Promise.all(images.map((el) => (el as HTMLImageElement).decode())),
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
  }
  await page.goto("./");
  await expect(button("Оглавление")).toHaveCount(0);
  await expect(page.locator("h1")).toHaveText(
    "О роли парнокопытных в устройстве мироздания, или Невероятные приключения госпожи Ес",
  );
  const openBook = button("Открыть книгу");
  const firstPosition = await openBook.boundingBox();
  await openBook.press("Enter");
  const board = page.getByRole("table", { name: "Табло вылетов" });
  const status = board.getByRole("cell").last();
  await expect(status).toHaveText("Вылет в 15:00");
  await expect(board.getByRole("columnheader")).toHaveText(["Рейс", "Статус"]);
  await expect(board.getByRole("cell").first()).toHaveText("Ереван - Тбилиси");
  const update = button("Обновить табло");
  for (const [i, line] of [
    "Задержан на 2 часа",
    "Задержан на 6 часов",
    "Задержан на 4 часа",
    "Всё ещё задержан",
    "Мы уточняем",
    "Задержан на 10 часов",
    "Попробуйте маршрутку",
    "Задержан",
    "Попробуйте маршрутку",
    "Да, нам всё равно что у вас были планы",
  ].entries()) {
    await expect(update).toBeEnabled();
    await update.press(i % 2 ? "Space" : "Enter");
    if (i === 6) await page.reload();
    await expect(status).toHaveText(line);
    expect((await read()).secrets).toEqual(i === 9 ? ["F01"] : []);
    if (i < 9)
      await expect(button("Отправиться искать маршрутку")).toHaveCount(0);
  }
  await page.reload();
  await expect(update).toHaveCount(0);
  await expect(button("Отправиться искать маршрутку")).toBeVisible();
  await shot("F01");
  await button("Оглавление").click();
  await button("Обложка").click();
  await expect(openBook).toHaveCount(0);
  await expect(page.locator("main button")).toHaveCount(1);
  await shot("resume");
  expect((await button("Продолжить чтение").boundingBox())?.y).toBeCloseTo(
    firstPosition!.y,
    0,
  );
  await button("Продолжить чтение").click();
  await button("Отправиться искать маршрутку").press("Enter");
  await expect(page.locator("h1")).toHaveText("Непредусмотренный багаж");
  await page.reload();
  await expect(page.getByText("Я всегда на нужной странице")).toBeVisible();
  await shot("bench");
  await button("Открыть найденную книгу").press("Enter");
  await expect(page.locator("h1")).toHaveText("CosmoScript");
  await expect(
    page.getByText("краткое пособие по языку управления вселенной"),
  ).toBeVisible();
  const plate = page.locator("article img");
  await expect(plate).toHaveAttribute("alt", /планета с кольцами/);
  await shot("cosmo");
  await button("Перелистнуть страницу").press("Enter");
  await expect(page.getByText("Скобка тут же закрылась.")).toBeVisible();
  await page.reload();
  await expect(page.locator("main code")).toHaveCount(3);
  await expect(plate).toHaveAttribute("alt", /созвездие скачущей козы/);
  await shot("spells");
  await button("Сесть в маршрутку").press("Enter");
  await button("Заглянуть в книгу").press("Enter");
  await expect(page.getByRole("textbox")).toBeVisible();
  await button("Оглавление").press("Enter");
  await button("Обложка").click();
  await button("Продолжить чтение").click();
  await expect(page.getByRole("textbox")).toBeVisible();
  await button("Оглавление").press("Enter");
  await button("Вопрос о тождестве").press("Enter");
  const before = await read();
  const ribbon = button("Потянуть за закладку");
  await ribbon.press("Enter");
  await expect(page.getByText(/По мнению Джина/)).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("img", { name: /кофейное пятно/ })).toBeVisible();
  await shot("F02");
  // macOS WebKit skips buttons with Tab when full keyboard access is off.
  const macWebKit =
    info.project.name === "webkit" &&
    (await page.evaluate(() => navigator.platform.startsWith("Mac")));
  await page.keyboard.press(macWebKit ? "Alt+Tab" : "Tab");
  const bottle = button("Приглядеться к флакону");
  await expect(bottle).toBeFocused();
  for (const key of ["Enter", "Space"]) await page.keyboard.press(key);
  await expect(page.getByText(/Зрительный контакт/)).toBeVisible();
  expect(await read()).toEqual({ ...before, secrets: ["F01", "F02", "F03"] });
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator("audio,video")).toHaveCount(0);
  await shot("F03");
  await page.reload();
  await ribbon.press("Space");
  await expect(page.getByRole("img", { name: /кофейное пятно/ })).toBeVisible();
  await page.setViewportSize({ width: 640, height: 400 });
  for (const target of [bottle, ribbon]) {
    await target.click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(640);
  }
  await shot("room-zoom");
  await button("Оглавление").click();
  await button("Стереть закладку").click();
  await page.getByRole("button", { name: "Стереть", exact: true }).click();
  expect(await read()).toBeNull();
  await expect(openBook).toBeVisible();
  await expect(button("Продолжить чтение")).toHaveCount(0);
});
