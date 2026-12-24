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
      fullPage: true,
      path:
        "screenshots/" +
        name +
        (info.project.name === "webkit" ? "-webkit" : "") +
        ".png",
    });
  }
  await page.goto("./");
  await button("Открыть книгу").press("Enter");
  const update = button("Обновить табло");
  for (const [i, line] of [
    "Уточняем время",
    "Ближайший вылет",
    "Просьба застегнуть",
  ].entries()) {
    await update.press(i === 1 ? "Space" : "Enter");
    await expect(page.getByText(line)).toBeVisible();
    await expect(page.getByText("Рейс отменён", { exact: true })).toBeVisible();
    expect((await read()).secrets).toEqual(i === 2 ? ["F01"] : []);
  }
  await update.press("Enter");
  await page.reload();
  await expect(page.getByRole("img", { name: /Самолёт сложил/ })).toBeVisible();
  await shot("F01");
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
});
