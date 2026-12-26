import { expect, it } from "vitest";
import { complete, accept } from "./complete";
import { tonicTasks } from "../content/chapters/tonic";
import { scene } from "./scene";
it("scopes arrays, parameters and loop values even during typing", () => {
  const start = 'const things = [\n "Кофе",\n "Ручка"\n]\n';
  const names = (s: string) =>
    complete(s, s.length, "T07")?.items.map((i) => i.name);
  expect(names(start + "things.")).toEqual(["length"]);
  expect(names(start + "things[0].")).toHaveLength(4);
  const code =
    start + "function perform(box) {\n for (const pencil of box) {\n ";
  expect(names(code + "pe")).toEqual(["pencil"]);
  expect(names(code + "pencil.")).toHaveLength(4);
  expect(names(code + "box.")).toEqual(["length"]);
  expect(names(code + "}\npe")).toBeUndefined();
  expect(names(code + "}}\nbo")).toBeUndefined();
  expect(names(code + "}}\nper")).toEqual(["perform"]);
  expect(names(code + "}}\nthings.")).toEqual(["length"]);
  const initial = tonicTasks.T01.starter + "\n";
  expect(
    complete(initial, initial.length, "T01", scene("T01"), true)?.items.map(
      (i) => i.name,
    ),
  ).toEqual(["items"]);
});
it("uses the actual signatures", () => {
  for (const [prefix, expected] of [
    ["tonic.p", "tonic.pushSlowly()"],
    ["tonic.lookA", "tonic.lookAt(alexandra)"],
    ["tonic.lookI", "tonic.lookInnocent()"],
  ]) {
    const found = complete(prefix, prefix.length, "T04")!;
    expect(accept(prefix, found, found.items[0]).value).toBe(expected);
  }
  expect(complete("tonic.", 6, "I02")).toBeNull();
});
