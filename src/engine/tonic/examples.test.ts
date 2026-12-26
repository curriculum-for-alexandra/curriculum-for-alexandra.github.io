import { describe, expect, it } from "vitest";
import { loopScenes } from "../../content/chapters/tonicLoops";
import { checkFunction, checkLoop } from "./loops";

describe("chapter IV examples", () => {
  it.each(["T03", "T04", "T05", "T06"] as const)("%s", (id) => {
    expect(checkLoop(id, loopScenes[id].example)).toBe(true);
    expect(checkLoop(id, loopScenes[id].starter)).toBe(false);
  });
  it("T07 starter does nothing until called", () => {
    const { starter, example } = loopScenes.T07;
    expect(checkFunction(starter)).toEqual({ first: false, second: false });
    expect(checkFunction(starter + example)).toEqual({
      first: true,
      second: true,
    });
  });
});
