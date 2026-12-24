import { expect, it } from "vitest";
import { bookReducer, initial } from "./bookReducer";
import { brew, evening, choices, share, predict } from "./exercises/sequence";
import { lamps, bookClosed } from "./exercises/coffee";
import { pages, exercises, type Page } from "../content/book";
it("traverses all thirteen tasks and reaches the letter", () => {
  const visited: Page[] = [];
  const next = (id: Page): Page => pages[id].next;
  let page: Page = "airport";
  while (!visited.includes(page) && page !== "letter") {
    visited.push(page);
    page = next(page);
  }
  expect(page).toBe("letter");
  expect(exercises).toHaveLength(13);
  expect(visited).toEqual(expect.arrayContaining(exercises));
});
it("preserves first serving when trying another operator", () => {
  const first = bookReducer(initial, {
    type: "run",
    id: "C01",
    result: brew(18, "*"),
  });
  const retry = bookReducer(first, {
    type: "run",
    id: "C01",
    result: brew(15, "-"),
  });
  expect(first.steps.C01).toBe(15);
  expect(retry.steps).toEqual(first.steps);
  expect(brew(18, "+").water).toBe(34);
  expect(brew(18, "*")).toMatchObject({ water: 288, ok: false });
  expect(brew(15, "*")).toMatchObject({ water: 240, ok: true });
});
it("does not eat while comparing", () => {
  expect([2, 1, 0].map((n) => share(n).steps?.C02)).toEqual([1, 0, 0]);
  expect(predict(0, "false").steps).toEqual({ C03: 1 });
  expect(predict(1, "false").steps).toBeUndefined();
  expect(predict(1, "true").ok).toBe(true);
});
it("one lamp for AND, three for OR", () => {
  expect([false, true].map(bookClosed)).toEqual([true, false]);
  expect(lamps("&&").map((x) => x.lit)).toEqual([false, false, false, true]);
  expect(lamps("||").map((x) => x.lit)).toEqual([false, true, true, true]);
});
it("book takes priority and fourth evening is optional", () => {
  expect([0, 1, 2, 3].map((step) => evening(step, choices[0]).branch)).toEqual([
    0, 1, 2, 0,
  ]);
  expect(evening(0, choices[1]).steps).toBeUndefined();
  expect(evening(2, choices[2]).ok).toBe(true);
});
it("does not change shown branch until run", () => {
  const road = bookReducer(
    { ...initial, ticketLine: "  «А»  " },
    { type: "run", id: "I03", result: { ok: true, messages: [] } },
  );
  const pending = bookReducer(road, { type: "selectFlight", cancelled: false });
  expect(pending.lastRunCancelled).toBe(true);
  expect(pending.selectedCancelled).toBe(false);
  const sky = bookReducer(pending, {
    type: "run",
    id: "I03",
    result: { ok: true, messages: [] },
  });
  expect(sky.lastRunCancelled).toBe(false);
  expect(sky.ticketLine).toBe(road.ticketLine);
});
