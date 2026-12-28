import { test, expect, type Page } from "@playwright/test";
import { exercises, pages, type Page as Scene } from "../src/content/book";

async function open(page: Page, id: Scene) {
  const start = page.getByRole("button", { name: "Открыть книгу" });
  if (await start.isVisible()) await start.click();
  if (id !== "airport") {
    await page.getByRole("button", { name: /Оглавление/ }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: id === "cover" ? "Обложка" : pages[id].title,
      })
      .first()
      .click();
  }
  await expect(page.locator("h1")).toHaveText(
    id === "farewell" ? "Конец первой книги" : pages[id].title,
  );
  const enter = page.getByRole("button", { name: "Заглянуть в книгу" });
  if (id === "P01" && (await enter.isVisible())) await enter.click();
  const bookmark = page.getByRole("button", { name: "Открыть на закладке" });
  if (id === "V04" && (await bookmark.isVisible())) await bookmark.click();
  const task = page.getByRole("button", { name: "Перейти к заданию" });
  if (
    (id === "V01" || id === "V02" || id === "V03") &&
    (await task.isVisible())
  )
    await task.click();
}
test.use({ reducedMotion: "reduce" });
const saved = (page: Page) =>
  page.evaluate(() => localStorage.getItem("yes-book:book1:v1"));
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test("all editors and isolated runs", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("./");
  const commands = {
    P02: ["kirill.think()", "критической массы"],
    V01: ['kirill.speak("academic")', "поразительную сохранность"],
    V02: ["console.log(typeof mandarins)", '"string"'],
    V03: ["marshrutka.volume", "100"],
    V04: ["typeof meeting.isConfirmed", '"boolean"'],
    C01: ["coffeeInfo.weight * ratio", "288"],
    C02: ["shu", "2"],
    C03: ["shu", "1"],
    C04: ["bookOpen", "true"],
    I01: ["cat.name", '"Тоник"'],
    I02: ["kirill.makePun()", "импровизировать"],
    T01: ["items.length", "2"],
    T02: ["items[2]", '"Флакон духов"'],
    T03: ["tonic.lookInnocent()", "невинный вид"],
    T04: ["alexandra.isWatching", "false"],
    T05: ["items[2]", '"Кофе"'],
    T06: ["items.length", "4"],
    T07: ["otherItems[0]", '"Карандаш"'],
    I03: ["takePlane()", "Самолёт взлетает"],
  };
  for (const id of exercises) {
    await open(page, id);
    const field = page.getByRole("textbox");
    const source = await field.inputValue();
    await field.focus();
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await field.fill(id === "T01" ? source + "\nit" : "");
    await field.press("Control+Space");
    await expect(page.getByRole("listbox")).toBeVisible();
    await field.press("Escape");
    await field.fill(source);
    // Запись с точкой на конце снова открывает список поверх кнопок.
    await field.press("Escape");
    if (id === "P01") continue;
    const before = await saved(page);
    await button(page, "Проверить на черновике").click();
    const [cmd, answer] = commands[id];
    await field.fill(cmd);
    await field.press("Control+Enter");
    await expect(
      page
        .locator('section [aria-live="polite"]')
        .filter({ hasText: answer })
        .first(),
    ).toBeVisible();
    expect(await saved(page)).toEqual(before);
    await button(page, "К заданию").click();
    await expect(field).toHaveValue(source);
  }
});
test("transfer and restore", async ({ page }) => {
  await page.goto("./");
  await open(page, "P02");
  const field = page.getByRole("textbox");
  await expect(field).toHaveValue("");
  await field.fill("ki");
  await field.press("Tab");
  await expect(field).toHaveValue("kirill");
  await field.pressSequentially(".");
  await page.getByRole("option", { name: "startJuggle()" }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("kirill.startJuggle()");
  await field.fill("kirill.think()");
  await field.press("Control+Enter");
  await expect(page.getByRole("alert")).toContainText("на черновике");
  await button(page, "Проверить на черновике").click();
  await expect(field).toHaveValue("kirill.think()");
  await field.fill("kirill.stopJuggle()");
  await field.press("Meta+Enter");
  await expect(page.getByText(/Кирилл поймал/)).toBeVisible();
  await button(page, "К заданию").click();
  await expect(field).toHaveValue("kirill.startJuggle()");
  await button(page, "Проверить на черновике").click();
  await field.fill("window.alert(1)");
  await field.press("Control+Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.reload();
  await expect(button(page, "Проверить на черновике")).toBeVisible();
});
for (const [width, height] of [
  [1280, 800],
  [1440, 900],
  [1512, 982],
  [1100, 560],
]) {
  test("menu bounds " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const examples = {
      P02: "kirill.",
      V04: 'let city = "Yerevan"\nmeeting.city = city\nkirill.',
      C01: "const coffeeWeight = 18\nconst coffeeRatio = 16\nlet water = cof",
      I02: "const hasBook = false\nconst hasMusic = true\nif (hasBook) {\n  alexandra.read()\n} else if (hasMusic) {\n  kirill.",
    };
    for (const [id, source] of Object.entries(examples)) {
      await open(page, id as Scene);
      const field = page.getByRole("textbox");
      await field.fill(source);
      const list = page.getByRole("listbox");
      await expect(list).toBeVisible();
      await page.evaluate(
        () =>
          new Promise<void>((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      const box = (await list.locator("..").boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      const line = await field.evaluate((t) => {
        const pre = t.previousElementSibling!;
        const range = document.createRange();
        range.selectNodeContents(pre.lastElementChild!);
        const { top, bottom } = range.getBoundingClientRect();
        return { top, bottom };
      });
      expect(
        box.y >= line.bottom - 1 || box.y + box.height <= line.top + 1,
      ).toBeTruthy();
      if (width !== 1100)
        await page.screenshot({
          path:
            "screenshots/" +
            info.project.name +
            "-" +
            width +
            "-" +
            id +
            ".png",
        });
      await field.press("Escape");
    }
  });
}
test("caret, hint, type, flag and mass are local to the active step", async ({
  page,
}) => {
  await page.goto("./");
  const field = page.getByRole("textbox");
  const click = (name: string) => page.getByRole("button", { name }).click();
  async function probe(source: string, answer: string) {
    const previous = await saved(page);
    await click("Проверить на черновике");
    await field.fill(source);
    await field.press("Control+Enter");
    // Код бывает и в подсказке, но в пробном режиме она скрыта.
    await expect(
      page
        .locator('section [aria-live="polite"] code')
        .filter({ visible: true }),
    ).toHaveText(answer);
    await click("К заданию");
    expect(await saved(page)).toBe(previous);
  }
  await open(page, "V02");
  await click("Подсказка");
  await field.fill("let mandarins=1\nlet people=2");
  await field.evaluate((t: HTMLTextAreaElement) => t.setSelectionRange(6, 6));
  await probe("mandarins / people", "0.5");
  expect(
    await field.evaluate((t: HTMLTextAreaElement) => t.selectionStart),
  ).toBe(6);
  await expect(button(page, "Ещё подсказка")).toBeVisible();
  await open(page, "C01");
  await field.fill("const coffee=18;const ratio=16;let water=coffee*ratio");
  await click("Выполнить");
  await click("Продолжить");
  await probe("coffeeInfo.weight", "15");
  await open(page, "C02");
  await click("Выполнить");
  await probe("shu", "1");
  await open(page, "C03");
  const pick = page.getByRole("combobox");
  await pick.selectOption("false");
  await probe("shu", "1");
  await expect(pick).toHaveValue("false");
  await open(page, "C04");
  await field.fill("hasCoffee && bookOpen");
  await click("Выполнить");
  await click("А если наоборот?");
  await click("Книга открыта");
  await probe("bookOpen", "false");
});
test("long lines, keyboard acceptance and navigation", async ({ page }) => {
  await page.goto("./");
  await open(page, "I02");
  const field = page.getByRole("textbox");
  const menu = page.getByRole("listbox");
  await button(page, "Проверить на черновике").click();
  await field.fill("/*" + "x".repeat(840) + "*/ kirill.");
  await field.press("Control+Space");
  await expect(menu).toBeVisible();
  await field.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toHaveText(
    /makePun/,
  );
  await field.press("Enter");
  await expect(field).toHaveValue(/kirill.makePun\(\)$/);
  await expect(menu).toHaveCount(0);
  await expect(page.getByText(/Придётся импровизировать/)).toHaveCount(0);
  await field.press("Enter");
  await expect(field).toHaveValue(/\n$/);
  await field.fill("kirill.");
  await field.press("ArrowLeft");
  await expect(menu).toHaveCount(0);
  await field.fill("al");
  await expect(menu).toBeVisible();
  await open(page, "I03");
  await expect(menu).toHaveCount(0);
  await expect(button(page, "Проверить на черновике")).toBeVisible();
  await expect(field).toHaveValue(/flightCancelled/);
});
