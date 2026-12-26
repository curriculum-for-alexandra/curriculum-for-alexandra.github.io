import { expect, it } from "vitest";
import { loopScenes } from "../../content/chapters/tonicLoops";
import {
  withCoffee,
  inventory,
  otherItems,
} from "../../content/chapters/tonic";
import { run } from "./run";
import { checkFunction, checkLoop } from "./loops";
import { playback, apply, start } from "./playback";
import { validTonic } from "./progress";
import { trialFor } from "./trial";

for (const items of [
  [],
  ["А"],
  ["А", "А"],
  ["Кофе", "А"],
  ["А", "Кофе", "Б"],
  ["А", "Кофе"],
  inventory,
]) {
  it(
    "same frames when paused or uninterrupted " + JSON.stringify(items),
    () => {
      for (const id of ["T03", "T05", "T06"] as const) {
        const source = loopScenes[id].example;
        const world = { data: { items } };
        const auto = [...run(source, world)].reduce(
          (frame, step) => apply(frame, step, items),
          start,
        );
        const manual = playback(source, items, world);
        let f = manual();
        while (!f.finished) f = manual();
        expect(f).toEqual({ ...auto, finished: true, line: undefined });
        const end =
          id === "T06" && items.includes("Кофе")
            ? items.indexOf("Кофе")
            : items.length;
        expect(f.fallen).toEqual(
          items.flatMap((v, i) =>
            i < end && (id === "T03" || v !== "Кофе") ? [i] : [],
          ),
        );
      }
    },
  );
}
it("restarts, watches live and preserves repeated indices", () => {
  let visible = false;
  const items = ["A", "A"];
  const next = playback(loopScenes.T04.example, items, {
    data: { items },
    isWatching: () => visible,
  });
  let f = next();
  const looks = new Set<number>();
  while (!f.finished) {
    if (f.line === 2) visible = f.index === 1;
    if (f.cat === "look") looks.add(f.index!);
    f = next();
  }
  expect([...looks]).toEqual([1]);
  expect(f.fallen).toEqual([0, 1]);
  expect(
    playback(loopScenes.T04.example, items, { data: { items } })().fallen,
  ).toEqual([]);
});
it("requires real control flow and use of the parameter", () => {
  expect(
    checkLoop(
      "T05",
      'for(const x of items){ if(x==="Кофе"){}else tonic.pushSlowly(x) }',
    ),
  ).toBe(false);
  expect(
    checkFunction(
      'function f(box){for(const x of items){if(x==="Кофе")continue;tonic.pushSlowly(x)}} f(items)',
    ).first,
  ).toBe(false);
  const table = { items: withCoffee, watching: false, frame: start };
  let result = table;
  const preview = trialFor(
    "T07",
    loopScenes.T07.starter,
    table,
    (t) => (result = t),
  );
  preview.check("conductExperiment(otherItems)");
  expect(result.items).toEqual(otherItems);
  expect(result.frame.fallen).toEqual([0, 1, 2]);
  expect(table.frame.fallen).toEqual([]);
});
it("rejects bad saves, large inputs, prototype chains and method impersonation", () => {
  expect(validTonic({ T02: { code: "", length: true } })).toBe(true);
  expect(validTonic({ T02: { code: "", length: "true" } })).toBe(false);
  expect(validTonic({ T02: { code: "", fallen: [-1] } })).toBe(false);
  for (const input of [
    "a".repeat(4097),
    "for(const x of items){ for(const y of items){for(const z of items){tonic.lookInnocent()}}}",
    "tonic['pushSlowly']('X')",
    "items.constructor",
    "continue",
    "break",
    "tonic.pushSlowly(items)",
    "window.document",
    "let a=1",
  ]) {
    expect(() => [...run(input, { data: { items: inventory } })]).toThrow();
  }
});
