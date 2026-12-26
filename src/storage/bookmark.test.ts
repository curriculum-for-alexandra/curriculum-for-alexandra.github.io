import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chapters, pages } from "../content/book";
import { bookReducer, initial } from "../engine/bookReducer";
import { key, load } from "./bookmark";

let raw: string;
beforeEach(() =>
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => (name === key ? raw : null),
  }),
);
afterEach(() => vi.unstubAllGlobals());
const open = (changes: object) => {
  raw = JSON.stringify({ ...initial, ...changes });
  return load();
};
const program = { code: "x", card: 1, seen: 1, task: true, complete: false };

it("moves a reader from the removed spread to the next one", () => {
  const { state, mode } = open({
    page: "road",
    resume: "road",
    done: ["P01", "P02"],
    ticketLine: "Моя реплика",
  });
  expect(mode).toBe("saved");
  expect(state).toMatchObject({
    page: "V02",
    resume: "V02",
    done: ["P01", "P02"],
    ticketLine: "Моя реплика",
  });
  expect(open({ page: "cover", resume: "road" }).state.resume).toBe("V02");
});
it("keeps progress and drops answers of the former choice exercises", () => {
  const { state, mode } = open({
    page: "V03",
    done: ["V01", "V02", "V03"],
    glossary: ["V01", "V02"],
    answers: {
      V01: '"kirill"',
      V02: "3",
      V03: "false",
      V04: "energy = 80",
    },
  });
  expect(mode).toBe("saved");
  expect(state.answers).toEqual({ V04: "energy = 80" });
  expect(state.done).toEqual(["V01", "V02", "V03"]);
});
it("loses only a damaged program", () => {
  expect(open({ programs: { V02: program } }).state.programs).toEqual({
    V02: program,
  });
  for (const programs of [
    { V02: { ...program, card: 9 } },
    { V02: { code: 3 } },
    { V04: program },
    { V03: { ...program, bus: { isMusicOn: "false", volume: 5 } } },
    {
      V03: {
        ...program,
        bus: { isMusicOn: false, volume: 101, checked: true },
      },
    },
    [],
  ]) {
    const { state, mode } = open({ done: ["P01"], programs });
    expect(mode).toBe("saved");
    expect(state.programs).toBeUndefined();
    expect(state.done).toEqual(["P01"]);
  }
});
it("records a program and its success", () => {
  let b = bookReducer(initial, { type: "go", page: "V02" });
  b = bookReducer(b, { type: "program", id: "V02", progress: program });
  expect(b).toMatchObject({ programs: { V02: program }, done: [] });
  b = bookReducer(b, {
    type: "program",
    id: "V02",
    progress: program,
    ran: true,
    success: true,
  });
  expect(b).toMatchObject({ done: ["V02"], glossary: ["V02"] });
});
it("chapters, transitions and folios agree", () => {
  const order = chapters.flatMap((c) => c.pages);
  expect(order.slice(3, 9)).toEqual(["P01", "P02", "V02", "V01", "V03", "V04"]);
  expect(Object.keys(pages)).toEqual(["cover", ...order]);
  order.forEach((id, i) => {
    const page = pages[id] as { next: string; folio: number };
    expect(page.next).toBe(order[i + 1] ?? "cover");
    expect(page.folio).toBe(2 + i * 2);
  });
});
