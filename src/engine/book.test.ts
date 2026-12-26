import { it, expect } from "vitest";
import { say, juggle, greet, cats } from "./exercises";
import { bookReducer, initial } from "./bookReducer";
it("keeps the first own line, never a demonstration", () => {
  const first = '  «Мы» "А"\n<b>  ';
  let b = initial;
  for (const [line, demo] of [
    ["Образец", true],
    ["  ", false],
    [first, false],
    ["Привет!", false],
  ] as const) {
    const result = say(line, demo);
    expect(result.ok).toBe(!!line.trim());
    b = bookReducer(b, { type: "run", id: "P01", result });
  }
  expect(b.ticketLine).toBe(first);
  expect(say("Привет!", false).ticketLine).toBe("Привет!");
});
it("checks both events", () => {
  expect(juggle(["stop", "stop"]).ok).toBe(false);
  expect(juggle(["stop", "juggle"]).ok).toBe(false);
  expect(juggle(["juggle", "stop"]).ok).toBe(true);
});
for (const a of cats)
  for (const b of cats)
    it(a + " / " + b, () => {
      expect(greet([a, b]).ok).toBe(a === cats[0] && b === cats[1]);
    });

it("keeps the spells on resume and restores the title on a new visit", () => {
  const title = bookReducer(initial, { type: "go", page: "cosmo" });
  const spells = bookReducer(title, { type: "turnCosmo" });
  expect(spells.spellsOpen).toBe(true);
  const cover = bookReducer(spells, { type: "go", page: "cover" });
  expect(bookReducer(cover, { type: "go", page: "cosmo" }).spellsOpen).toBe(
    true,
  );
  const first = bookReducer(spells, { type: "go", page: "P01" });
  expect(
    bookReducer(first, { type: "go", page: "cosmo" }).spellsOpen,
  ).toBeFalsy();
  expect(bookReducer(spells, { type: "reread" }).spellsOpen).toBeFalsy();
});
