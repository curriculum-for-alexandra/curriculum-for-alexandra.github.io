import { it, expect } from "vitest";
import { runVariable } from "./exercises/variables";
import { variableTasks, isVariable } from "../content/chapters/variables";
import { bookReducer, initial } from "./bookReducer";
for (const id of Object.keys(variableTasks)) {
  if (!isVariable(id)) continue;
  for (const choice of variableTasks[id].options)
    it(id + " " + choice, () => {
      const result = runVariable(id, choice);
      expect(result.ok).toBe(choice === variableTasks[id].solution);
      expect(result.choice).toBe(choice);
    });
}
it("distinguishes types and preserves const", () => {
  expect(runVariable("V02", '"3"').items).toBe("3");
  expect(runVariable("V02", "3").items).toBe(3);
  expect(runVariable("V02", "2").items).toBe(2);
  expect(runVariable("V04", 'nickname = "Саша"').energy).toBe(70);
  expect(runVariable("V04", "energy = 80").energy).toBe(80);
  expect(() => runVariable("V03", '"false"')).toThrow(RangeError);
});
it("keeps the last experiment and earlier success after a skip", () => {
  let b = bookReducer(initial, { type: "skip", id: "V03" });
  for (const choice of ["false", "true"])
    b = bookReducer(b, {
      type: "run",
      id: "V03",
      result: runVariable("V03", choice),
    });
  expect(b.answers?.V03).toBe("true");
  expect(b.glossary).toEqual(["V03"]);
  expect(b.done).toEqual(["V03"]);
  expect(b.skipped).toEqual([]);
});
