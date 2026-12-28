import { test, expect, type Page } from "@playwright/test";

async function open(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "Открыть книгу" }).click();
  await page.getByRole("button", { name: /Оглавление/ }).click();
  await page.getByRole("button", { name: "Право первого слова" }).click();
  await page.getByRole("button", { name: "Заглянуть в книгу" }).click();
  await page.waitForFunction(() => !document.documentElement.dataset.motion);
  const field = page.getByRole("textbox");
  await field.fill("kirill");
  await field.press("End");
  await field.pressSequentially(".");
  await expect(page.getByRole("listbox")).toBeVisible();
  return field;
}
const scrolled = (page: Page) =>
  page.getByRole("listbox").evaluate((list) => list.scrollTop);

// На низком экране весь список не помещается и прокручивается.
for (const height of [640, 700, 760])
  test(`the lowest suggestions are within reach at ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height });
    const field = await open(page);
    const list = page.getByRole("listbox");
    const box = (await list.boundingBox())!;
    const x = box.x + 80;
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.wheel(0, 400);
    const bottom = await list.evaluate((l) => l.scrollHeight - l.clientHeight);
    expect(bottom).toBeGreaterThan(0);
    await expect.poll(() => scrolled(page)).toBeGreaterThan(bottom - 2);
    // Мышь идёт по видимым строкам, а список стоит на месте.
    for (let y = box.y + 12; y < box.y + box.height - 4; y += 9) {
      await page.mouse.move(x, y);
      await page.waitForTimeout(30);
      expect(await scrolled(page)).toBeGreaterThan(bottom - 2);
    }
    const last = page.getByRole("option").last();
    const row = (await last.boundingBox())!;
    await page.mouse.move(x, row.y + row.height / 2);
    await expect(last).toHaveAttribute("aria-selected", "true");
    await page.mouse.down();
    await page.mouse.up();
    await expect(field).toHaveValue("kirill.lookAround()");
  });

test("a resting pointer does not steal the choice from the arrows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  const field = await open(page);
  const box = (await page.getByRole("listbox").boundingBox())!;
  await page.mouse.move(box.x + 80, box.y + 40);
  const options = page.getByRole("option");
  const count = await options.count();
  await field.press("ArrowUp");
  while (
    (await options.last().getAttribute("aria-selected")) !== "true" &&
    (await options.first().getAttribute("aria-selected")) !== "true"
  )
    await field.press("ArrowUp");
  for (let i = 0; i < count - 1; i++) {
    if ((await options.last().getAttribute("aria-selected")) === "true") break;
    await field.press("ArrowDown");
    await page.waitForTimeout(60);
  }
  await expect(options.last()).toHaveAttribute("aria-selected", "true");
  await expect(options.last()).toBeInViewport({ ratio: 0.9 });
  await field.press("Enter");
  await expect(field).toHaveValue("kirill.lookAround()");
});

test("a menu opened under the pointer keeps its first choice", async ({
  page,
}) => {
  const field = await open(page);
  const box = (await page.getByRole("listbox").boundingBox())!;
  await field.press("Escape");
  await page.mouse.move(box.x + 80, box.y + 100);
  await field.press("Backspace");
  await field.pressSequentially(".");
  const options = page.getByRole("option");
  await expect(options.first()).toBeVisible();
  await page.waitForTimeout(300);
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
  // Но настоящее движение выбирает строку под мышью.
  await page.mouse.move(box.x + 84, box.y + 104, { steps: 3 });
  await expect(options.first()).toHaveAttribute("aria-selected", "false");
});
