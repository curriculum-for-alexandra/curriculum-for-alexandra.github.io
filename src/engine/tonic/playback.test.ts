import { describe, expect, it } from "vitest";
import { playback, type Frame } from "./playback";

const items = ["Кольцо", "Кофе", "Кольцо"];
const world = { data: { items } };
const finish = (next: () => Frame) => {
  let frame = next();
  while (!frame.finished) frame = next();
  return frame;
};

describe("playback", () => {
  it("drops items by position and restarts with a full table", () => {
    const source =
      'for (const x of items) { if (x === "Кофе") { continue } tonic.pushSlowly(x) }';
    expect(finish(playback(source, items, world)).fallen).toEqual([0, 2]);
    expect(playback(source, items, world)().fallen).toEqual([]);
    expect(items).toHaveLength(3);
  });
  it("steps one action at a time", () => {
    const next = playback(
      "tonic.pushSlowly(items[2])\ntonic.lookInnocent()",
      items,
      world,
    );
    expect(next()).toMatchObject({ line: 1, fallen: [] });
    expect(next()).toMatchObject({ cat: "push", fallen: [2] });
    expect(next().line).toBe(2);
    expect(next().cat).toBe("innocent");
    expect(next().finished).toBe(true);
  });
  it("reports why it stopped", () => {
    const frame = finish(playback("tonic.fly()", items, world));
    expect(frame.error).toContain("Проверь название");
  });
});
