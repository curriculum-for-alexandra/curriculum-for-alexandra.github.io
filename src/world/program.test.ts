import { describe, expect, it } from "vitest";
import {
  cards,
  programTasks,
  styles,
  type ProgramId,
} from "../content/chapters/programs";
import { judge } from "../engine/exercises/programs";
import { accept, complete } from "./complete";
import { evaluate } from "./evaluate";
import { runProgram, trialFor } from "./program";
import { scene } from "./scene";

const run = (source: string, id: ProgramId = "V02") =>
  runProgram(source, scene(id));
const logs = (source: string) => {
  const out = run(source);
  if (out.error) throw Error(out.error);
  return out.events.flatMap((e) => (e.kind === "log" ? [e.values] : []));
};
const check = (id: ProgramId, source: string) =>
  judge(id, source, run(source, id));

describe("programs", () => {
  it.each<[string, unknown]>([
    ["3 + 2", 5],
    ['"3" + 2', "32"],
    ['3 + "2"', "32"],
    ['"3" + "2"', "32"],
    ['"3" - 2', 1],
    ['"1" / 2', 0.5],
    ['"3" * "2"', 6],
    ["7 % 4", 3],
    ["1 / 0", Infinity],
    ['"три" / 2', NaN],
    ['+"1"', 1],
    ['-"1"', -1],
    ["2 + 3 * 4", 14],
    ["(2 + 3) * 4", 20],
    ["typeof 3", "number"],
    ['typeof "3"', "string"],
    ["typeof true", "boolean"],
    ["typeof (3 / 2)", "number"],
    ['"3" === 3', false],
    ["`Ес`", "Ес"],
    ["`через ${1 + 2} дня`", "через 3 дня"],
    ['"ес".toUpperCase()', "ЕС"],
  ])("%s", (source, value) =>
    expect(logs("console.log(" + source + ")")).toEqual([[value]]),
  );
  it("keeps the order, reassignment, comments and several arguments", () => {
    expect(
      logs(
        "let a = 3 // начало\nconsole.log(a)\na = a + 1\n// console.log(0)\na *= 2\nconsole.log(a, 'мандаринов')",
      ),
    ).toEqual([[3], [8, "мандаринов"]]);
  });
  it("shows what happened before an error, like JavaScript", () => {
    const out = run("console.log(1)\nconsole.log(b)\nconsole.log(2)");
    expect(out.events).toHaveLength(1);
    expect(out.error).toContain("Строка 2. Имя «b»");
  });
  it("names conversions", () => {
    expect(run('console.log("3" + 2)').remarks).toEqual(["join"]);
    expect(run('console.log("3" / 2)').remarks).toEqual(["convert"]);
    expect(run('console.log("три" / 2)').remarks).toEqual(["nan"]);
    expect(run("console.log(3 + 2)").remarks).toEqual([]);
  });
  it.each<[string, string, ("V01" | "V02")?]>([
    ["", "Впиши команду"],
    ["// только заметка", "Впиши команду"],
    ["let a = 3\nlet b = (2", "скобки"],
    ["let a = “3”", "прямые кавычки"],
    ["Let a = 3", "Напиши let"],
    ["let a = 3\nconsole.log(A)", "Попробуй написать a"],
    ["Console.log(1)", "Попробуй написать console"],
    ["console.Log(1)", "Попробуй log"],
    ["console.log()", "что показать"],
    ["let a = console.log(1)", "ничего не возвращает"],
    ["let a = три", "заключи его в кавычки"],
    ["const a = 1\na = 2", "const изменить нельзя"],
    ["let a = 1\nlet a = 2", "let не нужен"],
    ["console.log(a)\nlet a = 1", "Сначала задай"],
    ["var a = 1", "через let"],
    ["b = 2", "объяви переменную"],
    ["if (true) {}", "встретится позже"],
    ["while (true) {}", "встретится позже"],
    ["window.alert(1)", "не определено"],
    ["console.constructor('x')", "нет"],
    ["x;".repeat(40), "меньше команд"],
    ['let a = "x";' + "a += a;".repeat(14), "длинная"],
    ["kirill.sayInStyle()", "один аргумент", "V01"],
    ["kirill.sayInStyle(3)", "нужна строка", "V01"],
    ["kirill.sayInStyle(kirill)", "это объект", "V01"],
    ["kirill.sayInStyle(academic)", "заключи его в кавычки", "V01"],
    ['kirill.sayInStyle("poetic")', "Такого стиля", "V01"],
    ["kirill.sayinstyle(1)", "Попробуй sayInStyle", "V01"],
    ["kirill.sayInStyle", "добавь круглые скобки", "V01"],
  ])("explains %j", (source, part, id) =>
    expect(run(source, id).error).toContain(part),
  );
  it("does not loosen the evaluator of other scenes", () => {
    expect(evaluate('"1" / 2', scene("C01", true))).toHaveProperty("error");
    expect(evaluate("1 / 0", scene("C01", true))).toHaveProperty("error");
  });
  it("every lesson example runs", () => {
    for (const id of ["V01", "V02", "V03"] as const)
      for (const card of cards[id]) {
        const out = run(card.code, id);
        expect(out.error, card.title).toBeUndefined();
        expect(out.events.length, card.title).toBeGreaterThan(0);
      }
  });
});

describe("V02 checks meaning", () => {
  it.each([
    programTasks.V02.example,
    "const people=2;const mandarins=1;const portion=mandarins/people",
    "let mandarins = 1, people = 2, portion = mandarins / people",
    "let mandarins = 1\nlet portion = mandarins * 0.5 // пополам",
    'let mandarins = "1"\nmandarins = 1\nlet people = 2\nlet portion = mandarins / people',
    'let mandarins = +"1"\nlet people = "2"\nlet portion = mandarins / people',
    "let mandarins = 1\nlet people = 1 + 1\nlet half = mandarins / people\nlet portion = half",
  ])("accepts %j", (source) => expect(check("V02", source).ok).toBe(true));
  it.each([
    [programTasks.V02.starter, "сам превратил"],
    ['let mandarins = "1"\nlet portion = mandarins + 2', "хранится строка"],
    ["let mandarins = 1\nlet portion = 0.5", "не участвовал"],
    ["let mandarins = 2\nlet portion = mandarins / 4", "всего один"],
    ["let mandarins = 1\nlet portion = mandarins / 3", "всего один"],
    ["let fruit = 1\nlet portion = fruit / 2", "Сохрани переменные"],
  ])("explains %j", (source, part) => {
    const { ok, messages } = check("V02", source);
    expect(ok).toBe(false);
    expect(messages.join(" ")).toContain(part);
  });
});

describe("V01 checks meaning", () => {
  it.each([
    programTasks.V01.example,
    "const mood = 'kirill'; kirill.sayInStyle(mood)",
    'let vocabulary = "ordinary"\nkirill.sayInStyle(vocabulary)\nvocabulary = "kirill"\nkirill.sayInStyle(vocabulary)',
  ])("accepts %j", (source) => expect(check("V01", source).ok).toBe(true));
  it.each([
    [programTasks.V01.starter, "Осталось услышать"],
    ['kirill.sayInStyle("kirill")', "через переменную"],
    ['let vocabulary = "kirill"', "Кирилл ждёт"],
  ])("explains %j", (source, part) => {
    const { ok, messages } = check("V01", source);
    expect(ok).toBe(false);
    expect(messages.join(" ")).toContain(part);
  });
  it("a value and a variable give the same reply", () => {
    const { events } = run(cards.V01[1].code, "V01");
    expect(events).toMatchObject([
      { text: styles.academic, named: false },
      { text: styles.academic, named: true },
    ]);
  });
});

describe("editor support", () => {
  const names = (source: string, id: ProgramId) =>
    complete(source, source.length, id)?.items.map((i) => i.name) ?? [];
  it("completes names of the page and of the program", () => {
    expect(names("console.", "V02")).toEqual(["log"]);
    expect(names("kirill.", "V01")).toEqual(["sayInStyle"]);
    expect(names("kirill.", "V02")).toEqual([]);
    expect(names("let portion = 1\nconsole.log(po", "V02")).toEqual([
      "portion",
    ]);
    expect(
      names('let vocabulary = "kirill"\nkirill.sayInStyle(vo', "V01"),
    ).toEqual(["vocabulary"]);
    const at = complete("console.", 8, "V02")!;
    expect(accept("console.", at, at.items[0])).toEqual({
      value: "console.log()",
      caret: 12,
    });
  });
  it("a trial sees the draft but keeps it intact", () => {
    const { check } = trialFor("V02", programTasks.V02.starter);
    expect(check("typeof mandarins")).toEqual({
      results: [{ type: "string", value: "string" }],
    });
    expect(check("let mandarins = 5\nconsole.log(mandarins)")).toEqual({
      results: [{ type: "number", value: 5 }],
    });
    expect(check("portion")).toEqual({
      results: [{ type: "number", value: 0.5 }],
    });
    expect(check("let x = 1")).toMatchObject({
      results: [{ type: "action" }],
    });
    expect(check("nope")).toHaveProperty("error");
  });
});
