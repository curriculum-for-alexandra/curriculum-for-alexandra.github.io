import { describe, expect, it } from "vitest";
import { programTasks } from "../content/chapters/programs";
import { judge } from "../engine/exercises/programs";
import { complete, accept } from "./complete";
import { audible, driverSings, freshBus, type BusState } from "./marshrutka";
import { runProgram, trialFor } from "./program";
import { scene } from "./scene";

const run = (source: string, bus: BusState = freshBus) =>
  runProgram(source, scene("V03", false, { bus }));
const values = (source: string, bus?: BusState) => {
  const out = run(source, bus);
  if (out.error) throw Error(out.error);
  return out.events.flatMap((e) => (e.kind === "log" ? e.values : []));
};
const verdict = (source: string, bus?: BusState) =>
  judge("V03", source, run(source, bus));

describe("marshrutka", () => {
  it("answers about itself, with or without console.log", () => {
    expect(
      values(
        "marshrutka.from\nmarshrutka.to\nconsole.log(marshrutka.isMusicOn)\nmarshrutka.volume",
      ),
    ).toEqual(["Yerevan", "Tbilisi", true, 100]);
    expect(
      values("typeof marshrutka.isMusicOn\ntypeof marshrutka.volume"),
    ).toEqual(["boolean", "number"]);
  });
  it("methods and assignments change the same state", () => {
    expect(
      values(
        [
          "marshrutka.turnOffTheMusic()",
          "marshrutka.isMusicOn",
          "marshrutka.isMusicOn = true",
          "marshrutka.isMusicOn",
          "marshrutka.isMusicOn = !marshrutka.isMusicOn",
          "marshrutka.isMusicOn",
          "marshrutka.turnOnTheMusic()",
          "marshrutka.isMusicOn",
          "marshrutka.setVolume(40)",
          "marshrutka.volume",
          "marshrutka.volume -= 15",
          "marshrutka.volume",
          "let quiet = marshrutka.volume / 5",
          "marshrutka.setVolume(quiet)",
          "marshrutka.volume",
        ].join("\n"),
      ),
    ).toEqual([false, true, false, true, 40, 25, 5]);
  });
  it("volume and the switch are independent", () => {
    const off = run("marshrutka.setVolume(30)\nmarshrutka.isMusicOn = false");
    expect(off.bus).toMatchObject({ isMusicOn: false, volume: 30 });
    const on = run("marshrutka.turnOnTheMusic()", off.bus).bus!;
    expect(on).toMatchObject({ isMusicOn: true, volume: 30 });
    expect(audible(on)).toBe(true);
    expect(audible({ ...on, volume: 0 })).toBe(false);
    expect(freshBus).toEqual({ isMusicOn: true, volume: 100, checked: false });
  });
  it.each([
    ['marshrutka.isMusicOn = "false"', "это строка"],
    ["marshrutka.isMusicOn = 0", "только true или false"],
    ["marshrutka.isMusicOn = нет", "не определено"],
    ["marshrutka.volume = 101", "от 0 до 100"],
    ["marshrutka.volume = -1", "от 0 до 100"],
    ["marshrutka.volume += 1", "от 0 до 100"],
    ['marshrutka.volume = "50"', "без кавычек"],
    ["marshrutka.volume = true", "от 0 до 100"],
    ["marshrutka.setVolume(0 / 0)", "от 0 до 100"],
    ["marshrutka.setVolume(200)", "от 0 до 100"],
    ["marshrutka.setVolume()", "одно значение"],
    ["marshrutka.turnOffTheMusic(1)", "ничего не нужно"],
    ["marshrutka.turnOffTheMusic", "добавь круглые скобки"],
    ["marshrutka.turnOffTheMusic = false", "вызывают"],
    ["marshrutka.isMusicOn()", "без скобок"],
    ['marshrutka.from = "Gyumri"', "защищено от записи"],
    ["marshrutka.ismusicon", "Попробуй isMusicOn"],
    ["Marshrutka.volume", "Попробуй написать marshrutka"],
    ["marshrutka.fly()", "нет"],
    ["marshrutka.", "После точки"],
    ["marshrutka.volume\nmarshrutka.", "Строка 2. После точки"],
  ])("explains %j and keeps the state", (source, part) => {
    const out = run(source);
    expect(out.error).toContain(part);
    expect(out.bus).toEqual(freshBus);
  });
  it("other objects stay protected", () => {
    const out = runProgram("console.log = 3", scene("V03"));
    expect(out.error).toContain("вызывают");
  });
});

describe("V03 checks meaning", () => {
  const read = "console.log(marshrutka.isMusicOn)";
  it.each([
    programTasks.V03.example,
    "marshrutka.isMusicOn = false\n" + read,
    "marshrutka.turnOffTheMusic()\nmarshrutka.isMusicOn",
    "const off = false\nmarshrutka.isMusicOn = off\nlet result = marshrutka.isMusicOn\nconsole.log(result)",
    "marshrutka.isMusicOn = !marshrutka.isMusicOn\n" + read,
  ])("accepts %j", (source) => expect(verdict(source).ok).toBe(true));
  it.each([
    ["marshrutka.turnOffTheMusic()", "Осталось проверить"],
    [read + "\nmarshrutka.turnOffTheMusic()", "Осталось проверить"],
    [
      "marshrutka.isMusicOn = false\ntypeof marshrutka.isMusicOn",
      "Осталось проверить",
    ],
    ["marshrutka.setVolume(0)\n" + read, "с громкостью 0"],
    ["marshrutka.volume = 10", "всё ещё играет"],
    [programTasks.V03.example + "\nmarshrutka.turnOnTheMusic()", ""],
    [read, ""],
  ])("does not accept %j", (source, part) => {
    const { ok, messages } = verdict(source);
    expect(ok).toBe(false);
    expect(messages.join(" ")).toContain(part);
  });
  it("lets the reader work one command at a time", () => {
    const { bus } = run("marshrutka.turnOffTheMusic()");
    expect(verdict("marshrutka.isMusicOn", bus).ok).toBe(true);
  });
});

it("only sings while the radio is on below full volume, including zero", () => {
  expect(driverSings(freshBus)).toBe(false);
  for (const volume of [0, 1, 40, 99]) {
    expect(driverSings({ ...freshBus, volume })).toBe(true);
    expect(driverSings({ ...freshBus, volume, isMusicOn: false })).toBe(false);
  }
});

describe("V03 editor", () => {
  it("lists the whole object and places the caret", () => {
    const at = complete("marshrutka.", 11, "V03")!;
    expect(at.items.map((i) => i.name)).toEqual([
      "from",
      "to",
      "isMusicOn",
      "volume",
      "turnOnTheMusic",
      "turnOffTheMusic",
      "setVolume",
    ]);
    expect(accept("marshrutka.", at, at.items[6])).toEqual({
      value: "marshrutka.setVolume()",
      caret: 21,
    });
    expect(accept("marshrutka.", at, at.items[2]).value).toBe(
      "marshrutka.isMusicOn",
    );
    expect(complete("marshrutka.", 11, "V02")).toBeNull();
  });
  it("a trial works on a copy", () => {
    const { check } = trialFor("V03", "marshrutka.", { bus: freshBus });
    expect(check("marshrutka.turnOffTheMusic()")).toEqual({
      results: [{ type: "action", value: "Музыка выключена, громкость 100." }],
    });
    expect(check("marshrutka.isMusicOn")).toEqual({
      results: [{ type: "boolean", value: false }],
    });
    expect(freshBus.isMusicOn).toBe(true);
  });
});
