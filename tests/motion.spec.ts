import { test, expect } from "@playwright/test";

test("transitions finish, can be interrupted and respect keyboard input", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const button = (name: string) => page.getByRole("button", { name }).first();
  const idle = () =>
    page.waitForFunction(() => !document.documentElement.dataset.motion);
  await button("Открыть книгу").press("Enter");
  await expect(page.locator("h1")).toHaveText("Звартноц");
  if (await page.evaluate(() => !!document.startViewTransition)) {
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .some(
          (a) =>
            a.effect?.getTiming().duration === 390 && a.playState === "running",
        ),
    );
  }
  await button("Оглавление").press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button("Оглавление")).toBeFocused();
  await idle();
  for (let i = 0; i < 10; i++) await button("Обновить табло").click();
  await expect(button("Отправиться искать маршрутку")).toBeEnabled();
  await button("Отправиться искать маршрутку").press("Enter");
  await button("Открыть найденную книгу").press("Enter");
  await expect(page.locator("h1")).toHaveText("CosmoScript");
  await expect(
    page.getByText("краткое пособие по языку управления вселенной"),
  ).toBeVisible();

  await button("Перелистнуть страницу").press("Enter");
  await expect(page.getByText("Скобка тут же закрылась.")).toBeVisible();

  await button("Сесть в маршрутку").press("Enter");
  await button("Заглянуть в книгу").press("Enter");
  await button("Подсказка").press("Enter");
  await button("Ещё подсказка").press("Enter");
  await expect(page.locator("aside p")).toHaveCount(1);
  await idle();
  const field = page.getByRole("textbox");
  await field.fill('kirill.say("Тест")');
  await expect(field).toBeFocused();
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", /.+/);
  await field.press("Control+Enter");
  await expect(button("Продолжить")).toBeVisible();
  await button("Продолжить").press("Enter");
  await page.reload();
  await expect(page.locator("h1")).toHaveText("На три счёта");
  expect(errors).toEqual([]);
});

test("page changes and dialogs also work without native transitions", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
    }),
  );
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "На три счёта" }).click();
  await expect(page.locator("h1")).toHaveText("На три счёта");
  await page
    .getByRole("textbox")
    .fill("kirill.startJuggle()\nkirill.stopJuggle()");
  await page.getByRole("button", { name: "Выполнить" }).click();
  await expect(page.getByRole("button", { name: "Продолжить" })).toBeVisible();
});

test("a leaf turns around the spine in reading order, including jumps back", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name }).first().click();
  await click("Открыть книгу");
  await expect(page.locator("h1")).toHaveText("Звартноц");
  const native = await page.evaluate(() => !!document.startViewTransition);
  for (const [title, side] of [
    ["Непредусмотренный багаж", "right"],
    ["Звартноц", "left"],
  ]) {
    await click("Оглавление");
    await click(title);
    if (native) {
      await page.waitForFunction(
        (side) => {
          const leaf = document.querySelector('[data-side="' + side + '"]');
          return (
            leaf &&
            getComputedStyle(leaf).viewTransitionName === "departing" &&
            document
              .getAnimations()
              .some(
                (a) => a instanceof CSSAnimation && a.animationName === "lift",
              )
          );
        },
        side,
        { timeout: 3000 },
      );
    }
    await page.waitForFunction(() => !document.documentElement.dataset.motion);
    await expect(page.locator("h1")).toHaveText(title);
  }
});
