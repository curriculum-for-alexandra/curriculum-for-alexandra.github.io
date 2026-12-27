import { describe, expect, it } from "vitest";
import { lines } from "../content/chapters/kirill";
import { readCommand } from "./command";
import { accept, complete } from "./complete";
import { freshKirill } from "./kirill";
import { perform, type Command } from "./perform";

const message = (source: string) => {
  const result = readCommand(source);
  return result.type === "help" ? result.message : result.type;
};
function play(...names: string[]) {
  let state = freshKirill;
  const eggs: string[] = [];
  for (const name of names) {
    const command: Command = name.startsWith(".")
      ? { type: "read", name: name.slice(1) }
      : { type: "call", name, arg: name === "say" ? "Да" : undefined };
    const result = perform(state, command, eggs);
    state = result.state;
    if (result.egg) eggs.push(result.egg);
  }
  return { state, eggs };
}

describe("commands", () => {
  it.each([
    ["kirill.", "После точки"],
    ["kirill.say", "Ты нашла метод"],
    ["kirill.say()", "готов говорить"],
    ['kirill.say("")', "промолчал"],
    ["kirill.say(Привет)", "кавычки"],
    ["kirill.say(Привет мир)", "кавычки"],
    ["kirill.say(“Привет”)", "прямые кавычки"],
    ["kirill.name()", "это свойство"],
    ["kirill.fly()", "Летать"],
    ["Kirill.name", "большие и маленькие"],
    ["kirill.standup()", "standUp"],
    ['kirill.say("Привет"', "скобке"],
    ['kirill.say("Привет)', "кавычки"],
    ["kirill.standUp(1)", "ничего не нужно"],
    ["kirill.startJuggle()", "пока не умеет"],
    ["alert(1)", "kirill"],
    ['kirill.say("a"); alert(1)', "по одной"],
  ])("%s", (source, part) => expect(message(source)).toContain(part));

  it("accepts any non-empty text", () => {
    const text = 'Ёж, hi 🐐 "да"';
    expect(readCommand("kirill.say(" + JSON.stringify(text) + ")")).toEqual({
      type: "call",
      name: "say",
      arg: text,
    });
  });
});

describe("Kirill", () => {
  it("tracks posture", () => {
    expect(play("standUp").state.reaction?.text).toBe(lines.firstStand);
    expect(play("standUp", "standUp").state.reaction?.text).toBe(
      lines.alreadyStanding,
    );
    expect(play("sitDown").state.reaction?.text).toBe(lines.alreadySitting);
    expect(play("standUp", ".isStanding").state.reaction?.text).toBe("true");
    expect(play("standUp", "sitDown", ".isStanding").state.reaction?.text).toBe(
      "false",
    );
  });
  it("comments on hunger once", () => {
    expect(play(".isHungry").state.reaction?.comment).toBe(lines.hungry);
    expect(
      play(".isHungry", ".isHungry").state.reaction?.comment,
    ).toBeUndefined();
  });
  it("finds the athlete after three consecutive cycles, once", () => {
    const cycle = ["standUp", "sitDown"];
    expect(play(...cycle, ...cycle).eggs).toEqual([]);
    expect(play(...cycle, "think", ...cycle, ...cycle).eggs).toEqual([]);
    expect(play(...cycle, ...cycle, ...cycle, ...cycle).eggs).toEqual(["F04"]);
  });
  it("finds the observer on the fourth look in a row", () => {
    const look = "lookAround";
    expect(play(look, look, look).eggs).toEqual([]);
    expect(play(look, look, "think", look, look).eggs).toEqual([]);
    expect(play(look, look, look, look, look).eggs).toEqual(["F05"]);
  });
  it("does not repeat a thought until all of them have been thought", () => {
    const thoughts = (...names: string[]) =>
      names.flatMap((name, i) =>
        name === "think"
          ? [play(...names.slice(0, i + 1)).state.reaction?.text]
          : [],
      );
    const think = "think";
    expect(thoughts(think, think, think, think, think, think)).toEqual([
      lines.dualism,
      ...lines.thoughts,
      lines.thoughts[0],
    ]);
    // Вставания посреди размышлений добавляют мысль, но не сбивают очередь.
    expect(
      thoughts(think, think, "standUp", "sitDown", think, think, think),
    ).toEqual([
      lines.dualism,
      lines.thoughts[0],
      lines.updown,
      lines.thoughts[1],
      lines.thoughts[2],
    ]);
    expect(thoughts("standUp", "sitDown", think, think)).toEqual([
      lines.dualism,
      lines.updown,
    ]);
  });
});

describe("completion", () => {
  const at = (source: string, caret = source.length) =>
    complete(source, caret, "P01");
  it("lists and filters members", () => {
    expect(at("kirill.")?.items).toHaveLength(9);
    expect(at("kirill.is")?.items.map((i) => i.name)).toEqual([
      "isStanding",
      "isHungry",
    ]);
  });
  it.each([
    "kirill",
    'kirill.say("kirill.',
    "'kirill.",
    "`kirill.",
    "// kirill.",
    "/* kirill.",
    "a.kirill.",
    "gin.",
  ])("stays closed for %s", (source) => expect(at(source)).toBeNull());
  it("inserts without duplicating and places the caret", () => {
    const pick = (source: string, name: string, caret = source.length) => {
      const found = at(source, caret)!;
      return accept(
        source,
        found,
        found.items.find((i) => i.name === name)!,
      );
    };
    expect(pick("kirill.", "name").value).toBe("kirill.name");
    expect(pick("kirill.", "standUp").value).toBe("kirill.standUp()");
    expect(pick("kirill.", "say")).toEqual({
      value: 'kirill.say("")',
      caret: 12,
    });
    expect(pick('kirill.sa("x")', "say", 9)).toEqual({
      value: 'kirill.say("x")',
      caret: 12,
    });
    expect(pick("kirill.stxx()", "standUp", 9).value).toBe("kirill.standUp()");
  });
});
