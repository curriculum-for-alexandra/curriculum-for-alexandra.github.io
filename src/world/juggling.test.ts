import { describe, expect, it } from "vitest";
import { nudges, reactions } from "../content/chapters/juggling";
import { tasks } from "../content/book";
import { JUGGLING_TIME, rehearse, type Phase } from "./juggling";
import { freshKirill, kirill } from "./kirill";

const start = "kirill.startJuggle()";
const stop = "kirill.stopJuggle()";
const can = "kirill.canJuggle";
function play(commands: string[], from: Phase = "gift") {
  const result = rehearse(commands.join("\n"), from);
  if ("message" in result) throw Error(result.message);
  return result;
}
const message = (source: string) => {
  const result = rehearse(source, "gift");
  return "message" in result ? result.message : "";
};

describe("P02 sequences", () => {
  it.each<[string[], Phase[], boolean]>([
    [[start, stop], ["juggling", "caught"], true],
    [[can, start, stop], ["gift", "juggling", "caught"], true],
    [[start, can, stop], ["juggling", "juggling", "caught"], true],
    [[stop, start, stop], ["gift", "juggling", "caught"], true],
    [[start, start, stop], ["juggling", "juggling", "caught"], true],
    [[start], ["juggling"], false],
    [[stop], ["gift"], false],
    [[can], ["gift"], false],
    [[stop, start], ["gift", "juggling"], false],
    [[start, stop, start], ["juggling", "caught", "juggling"], false],
    [[stop, stop], ["gift", "gift"], false],
  ])("%j", (commands, phases, ok) => {
    const result = play(commands);
    expect(result.steps.map((s) => s.phase)).toEqual(phases);
    expect(result.ok).toBe(ok);
  });
  it("keeps the juggling frame for 2.5 seconds and points at the line", () => {
    const { steps } = play(["// трюк", start, "", stop]);
    expect(JUGGLING_TIME).toBe(2500);
    expect(steps.map((s) => s.line)).toEqual([1, 3]);
    expect(steps[0].hold).toBe(JUGGLING_TIME);
  });
  it("continues from the scene on the page", () => {
    const apart = play([stop], "juggling");
    expect(apart).toMatchObject({ ok: false, nudge: nudges.apart });
    expect(apart.steps[0].phase).toBe("caught");
    expect(play([start, stop], "juggling").ok).toBe(true);
    expect(play([start, stop], "caught").ok).toBe(true);
    expect(play([start], "juggling").steps[0].text).toBe(
      reactions.alreadyJuggling,
    );
    expect(play([stop, start]).nudge).toBe(nudges.reversed);
    expect(play([start]).nudge).toBe(nudges.inTheAir);
  });
  it("reads the property as a value", () => {
    expect(play([can]).steps[0].value).toBe("true");
    const property = kirill.properties.find((p) => p.name === "canJuggle")!;
    expect(property.read(freshKirill)).toBe(true);
  });
  it.each([
    ["", "поставь точку"],
    ["// пусто", "поставь точку"],
    ["kirill.", "После точки"],
    [start + "\nkirill.", "Строка 2. После точки"],
    [start + "\nkirill.stopJuggle", "Строка 2. Ты нашла метод"],
    [start + "\nkirill.stopJuggle(", "Строка 2. Кажется, одной"],
    ["kirill.canJuggle()", "это свойство"],
    ["kirill.startjuggle()", "startJuggle"],
    ["kirill.startJuggle(3)", "ничего не нужно"],
    ["kirill.juggle()", "называется иначе"],
    ["kirill.stop()", "Такого Кирилл"],
    ["kirill.standUp()", "Такого Кирилл"],
    [start + " " + stop, "с новой строки"],
    ["window.alert(1)", "kirill"],
    [Array(13).fill(start).join("\n"), "Многовато"],
  ])("explains %j", (source, part) => expect(message(source)).toContain(part));
  it("the shown solution works", () => {
    expect(play([tasks.P02.example]).ok).toBe(true);
    expect(tasks.P02.hints).toHaveLength(3);
  });
});
