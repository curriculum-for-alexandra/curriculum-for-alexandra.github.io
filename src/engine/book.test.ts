import { it, expect } from "vitest";
import { say, juggle, greet, cats } from "./exercises";
import { bookReducer, initial } from "./bookReducer";
it("keeps the exact original line across examples and retries", () => {
  const text = '  «Мы» "А"\n<b>  ';
  let b = initial;
  for (const [line, demo] of [
    [text, false],
    [" Привет! ", false],
    ["  ", false],
    ["Образец", true],
  ] as const) {
    const result = say(line, demo);
    expect(result.ok).toBe(line === text || demo);
    b = bookReducer(b, { type: "run", id: "P01", result });
    expect(b.ticketLine).toBe(text);
  }
  expect(b.glossary).toEqual(["P01"]);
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
