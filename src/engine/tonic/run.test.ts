import { describe, expect, it } from "vitest";
import { run, type World } from "./run";

const items = ["Кольцо", "Кофе", "Кольцо"];
const pushed = (source: string, world: World = { data: { items } }) =>
  [...run(source, world)].flatMap((s) =>
    s.type === "push" ? [[s.value, s.index]] : [],
  );
const loop = (word: string) =>
  `for (const x of items) { if (x === "Кофе") { ${word} } tonic.pushSlowly(x) }`;

describe("Tonic experiments", () => {
  it("keeps positions through continue and break", () => {
    expect(pushed(loop("continue"))).toEqual([
      ["Кольцо", 0],
      ["Кольцо", 2],
    ]);
    expect(pushed(loop("break"))).toEqual([["Кольцо", 0]]);
  });
  it("runs a function only when it is called", () => {
    const declared =
      "function f(items) { for (const i of items) { tonic.pushSlowly(i) } }";
    expect(pushed(declared)).toEqual([]);
    expect(
      pushed(declared + '\nconst other = ["Ластик"]\nf(other)\nf(items)'),
    ).toHaveLength(4);
  });
  it("reads isWatching at the moment of the check", () => {
    let watching = false;
    const steps = run(
      "for (const i of items) { if (alexandra.isWatching) { tonic.lookAt(alexandra) } }",
      { data: { items }, isWatching: () => watching },
    );
    const types: string[] = [];
    for (const step of steps) {
      types.push(step.type);
      if (step.type === "bind") watching = true;
    }
    expect(types).toContain("look");
  });
  it("returns undefined past the end", () => {
    expect([...run("items[4]", { data: { items } })].at(-1)).toMatchObject({
      type: "value",
      value: undefined,
    });
  });
  it.each([
    "window.alert(1)",
    "tonic.constructor()",
    "eval('1')",
    "while (true) {}",
    "function f(a) { f(a) }\nf(items)",
    "tonic.pushSlowly(item)",
  ])("stops %s", (source) => {
    expect(() => [...run(source, { data: { items } })]).toThrow();
  });
});
