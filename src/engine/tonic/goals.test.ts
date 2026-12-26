import { describe, expect, it } from "vitest";
import { inventory, tonicTasks } from "../../content/chapters/tonic";
import { checkIndexes, checkInventory } from "./goals";

describe("T01 and T02", () => {
  it("accepts the full set in any order and keeps that order", () => {
    const reversed = [...inventory].reverse();
    const result = checkInventory("const things = " + JSON.stringify(reversed));
    expect(result).toMatchObject({ done: true, table: reversed });
    expect(checkInventory(tonicTasks.T01.example).done).toBe(true);
    expect(checkInventory(tonicTasks.T01.starter).done).toBe(false);
  });
  it("collects both goals across separate runs", () => {
    const first = checkIndexes("tonic.pushSlowly(items[2])");
    expect(first.done).toBe(false);
    expect(checkIndexes("items.length", first.goals).done).toBe(true);
  });
  it("does not count a typed name instead of an index", () => {
    expect(checkIndexes('tonic.pushSlowly("Флакон духов")').goals.flask).toBe(
      false,
    );
  });
  it("comments on the missing fifth item", () => {
    expect(checkIndexes("items[4]").comment).toContain("пятый предмет");
    expect(checkIndexes("tonic.pushSlowly(items[4])").comment).toContain(
      "отсутствующий",
    );
  });
});
