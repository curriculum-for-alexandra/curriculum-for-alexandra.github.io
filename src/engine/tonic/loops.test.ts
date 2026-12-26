import { describe, expect, it } from "vitest";
import { checkFunction, checkLoop } from "./loops";

const loop = (inner: string) => `for (const x of items) { ${inner} }`;
const rule = (word: string) =>
  loop(`if (x === "Кофе") { ${word} } tonic.pushSlowly(x)`);
const push = "tonic.pushSlowly(x); tonic.lookInnocent()";

describe("T03–T07", () => {
  it("T03 needs a loop that works for any length", () => {
    expect(checkLoop("T03", loop(push))).toBe(true);
    expect(checkLoop("T03", "tonic.pushSlowly(items[0])")).toBe(false);
  });
  it("T04 looks only while watched and always pushes", () => {
    const look = "if (alexandra.isWatching) { tonic.lookAt(alexandra) }";
    expect(checkLoop("T04", loop(look + " " + push))).toBe(true);
    expect(checkLoop("T04", loop(push))).toBe(false);
  });
  it("tells continue from break, even with a declaration", () => {
    const own = 'const items = ["Кольцо", "Кофе"]\n';
    expect(checkLoop("T05", own + rule("continue"))).toBe(true);
    expect(checkLoop("T05", rule("break"))).toBe(false);
    expect(checkLoop("T06", own + rule("break"))).toBe(true);
    expect(checkLoop("T06", rule("continue"))).toBe(false);
  });
  it("T07 counts calls, not the declaration", () => {
    const declare =
      "function f(items) { for (const i of items) { " +
      'if (i === "Кофе") { continue } tonic.pushSlowly(i) } }\n';
    expect(checkFunction(declare)).toEqual({ first: false, second: false });
    expect(checkFunction(declare + "f(items)").first).toBe(true);
    expect(checkFunction(declare + "f(otherItems)").second).toBe(true);
  });
});
