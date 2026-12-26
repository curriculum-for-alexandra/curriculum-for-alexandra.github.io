// Небольшая программа из нескольких строк. Опирается на вычислитель сцен,
// но, в отличие от него, преобразует типы так же, как JavaScript.
import { parse, type AnyNode as Node, type Program } from "acorn";
import { remarks } from "../content/chapters/programs";
import { fail, Run, type Evaluation, type Result } from "./evaluate";
import {
  scene,
  variable,
  type Entry,
  type Environment,
  type SceneState,
} from "./scene";
import type { Page } from "../content/book";
import { describeMusic, type BusState } from "./marshrutka";
import { days, type MeetingState } from "./meeting";
import type { Scalar } from "./types";

export type Event =
  | { kind: "log"; values: Scalar[] }
  /** named: стиль передан переменной, а не записан прямо в скобках. */
  | { kind: "say"; style: string; text: string; named: boolean };
export type Remark = "join" | "convert" | "nan";
export type Outcome = {
  events: Event[];
  values: ReadonlyMap<string, Scalar>;
  remarks: Remark[];
  last?: Scalar;
  error?: string;
  /** Состояние маршрутки после запуска. */
  bus?: BusState;
  /** Договорённость после запуска. */
  meeting?: MeetingState;
};

type Statement = Program["body"][number];
type Call = Extract<Node, { type: "CallExpression" }>;

class Script extends Run {
  events: Event[] = [];
  remarks = new Set<Remark>();
  last?: Scalar;
  private naming = false;
  private reads = 0;
  constructor(
    env: Environment,
    /** Подменённые значения нужны, чтобы проверить связь между переменными. */
    readonly replaced: ReadonlyMap<string, Scalar> = new Map(),
  ) {
    super(env);
  }
  override operate(op: string, a: Scalar, b: Scalar): Scalar {
    const text = typeof a === "string" || typeof b === "string";
    if (op === "+" && text) this.remarks.add("join");
    if (op === "===" || op === "!==" || (op === "+" && text))
      return super.operate(op, a, b);
    const [x, y] = [Number(a), Number(b)];
    const value =
      op === "+"
        ? x + y
        : op === "-"
          ? x - y
          : op === "*"
            ? x * y
            : op === "/"
              ? x / y
              : op === "%"
                ? x % y
                : fail();
    if (Number.isNaN(value)) this.remarks.add("nan");
    else if (text) this.remarks.add("convert");
    return value;
  }
  override resolve(name: string): Entry {
    if (
      !this.locals.has(name) &&
      !this.declared.has(name) &&
      !this.env.names.has(name)
    ) {
      const close = [...this.locals.keys(), ...this.env.names.keys()].find(
        (known) => known.toLowerCase() === name.toLowerCase(),
      );
      fail(
        close
          ? "CosmoScript различает большие и маленькие буквы. Попробуй написать " +
              close +
              "."
          : "Имя «" +
              name +
              "» здесь не определено. Если это текст, заключи его в кавычки.",
      );
    }
    return super.resolve(name);
  }
  override target(node: Node) {
    if (
      node.type === "MemberExpression" &&
      node.object.type === "Identifier" &&
      node.property.type === "Identifier"
    ) {
      const name = node.property.name;
      const { members } = this.resolve(node.object.name);
      const close = members?.find(
        (m) => m.name.toLowerCase() === name.toLowerCase(),
      );
      if (close && close.name !== name)
        fail(
          "CosmoScript различает большие и маленькие буквы. Попробуй " +
            close.name +
            ".",
        );
    }
    return super.target(node);
  }
  override expr(node: Node): Scalar {
    if (
      node.type === "UnaryExpression" &&
      (node.operator === "+" || node.operator === "-")
    ) {
      const value = Number(this.expr(node.argument));
      return node.operator === "+" ? value : -value;
    }
    if (node.type === "TemplateLiteral") {
      let text = "";
      node.quasis.forEach(({ value }, i) => {
        text += value.cooked ?? "";
        if (i < node.expressions.length)
          text += String(this.expr(node.expressions[i]));
      });
      if (text.length > 4096) fail("Слишком длинная строка.");
      return text;
    }
    if (node.type === "UnaryExpression" && node.operator === "typeof") {
      // typeof узнаёт только тип, поэтому проверкой значения не считается.
      this.naming = true;
      try {
        return super.expr(node);
      } finally {
        this.naming = false;
      }
    }
    if (node.type === "MemberExpression") {
      const { entry } = this.target(node);
      if (entry.kind === "method")
        fail(
          entry.name +
            " — это метод. Чтобы вызвать его, добавь круглые скобки.",
        );
      if (!this.naming) {
        entry.noticed?.();
        if (entry.kind === "property") this.reads++;
      }
    }
    return super.expr(node);
  }
  /** Присваивание свойству объекта: marshrutka.volume = 30. */
  write(node: Extract<Node, { type: "AssignmentExpression" }>) {
    if (node.left.type !== "MemberExpression") fail();
    const { entry, receiver } = this.target(node.left);
    if (receiver !== undefined) fail("Строку так изменить нельзя.");
    if (entry.kind === "method")
      fail(entry.name + " — это метод. Его вызывают, а не изменяют.");
    if (!entry.assign)
      fail(
        "Свойство " +
          entry.name +
          " защищено от записи. Его можно только прочитать.",
      );
    const { operator } = node;
    if (!["=", "+=", "-=", "*=", "/="].includes(operator)) fail();
    const value = this.expr(node.right);
    entry.assign(
      operator === "=" ? value : this.operate(operator[0], entry.value!, value),
    );
  }
  override call(node: Call, last: boolean): Result {
    const { entry, receiver } = this.target(node.callee);
    // Методы строк возвращают значение, действия сцены — нет.
    if (receiver === undefined && entry.kind === "method")
      fail(
        entry.name + "() ничего не возвращает. Напиши вызов отдельной строкой.",
      );
    return super.call(node, last);
  }
  private print(values: Scalar[], before: number) {
    this.events.push({ kind: "log", values });
    this.env.printed?.(values, this.reads > before);
  }
  act(node: Call) {
    const { entry, receiver } = this.target(node.callee);
    if (receiver !== undefined || entry.kind !== "method") {
      this.last = this.expr(node);
      return;
    }
    const args = node.arguments;
    if (args.some((arg) => arg.type === "SpreadElement")) fail();
    if (this.env.names.get("console")?.members?.includes(entry)) {
      if (!args.length) fail("Напиши в скобках, что показать.");
      const before = this.reads;
      this.print(
        args.map((arg) => this.expr(arg)),
        before,
      );
      return;
    }
    if (entry.apply) {
      const needed = entry.parameters?.length ?? 0;
      if (args.length !== needed)
        fail(
          needed
            ? "Методу " + entry.name + "() нужно одно значение в скобках."
            : "Методу " + entry.name + "() ничего не нужно внутри скобок.",
        );
      entry.apply(needed ? this.expr(args[0]) : undefined);
      return;
    }
    if (args.length !== 1)
      fail(
        "Методу " +
          entry.name +
          "() нужен один аргумент: текст в кавычках или переменная.",
      );
    const [arg] = args;
    if (arg.type === "Identifier" && this.resolve(arg.name).kind === "object")
      fail(
        arg.name +
          " без кавычек — это объект, а методу нужен текст. Заключи его в кавычки.",
      );
    const value = this.expr(arg);
    if (typeof value !== "string")
      fail(
        "Методу " + entry.name + "() нужна строка, то есть текст в кавычках.",
      );
    if (!entry.invoke) fail();
    this.events.push({
      kind: "say",
      style: value,
      text: String(entry.invoke(value)),
      named: arg.type === "Identifier",
    });
  }
  override assign(statement: Statement) {
    const replace = (name: string) => {
      const value = this.replaced.get(name);
      if (value !== undefined) this.locals.set(name, value);
    };
    if (statement.type === "VariableDeclaration")
      for (const declaration of statement.declarations) {
        super.assign({ ...statement, declarations: [declaration] });
        if (declaration.id.type === "Identifier") replace(declaration.id.name);
      }
    else {
      super.assign(statement);
      if (
        statement.type === "ExpressionStatement" &&
        statement.expression.type === "AssignmentExpression" &&
        statement.expression.left.type === "Identifier"
      )
        replace(statement.expression.left.name);
    }
  }
  perform(statement: Statement) {
    this.last = undefined;
    const before = this.reads;
    if (statement.type === "EmptyStatement") return;
    if (
      statement.type !== "ExpressionStatement" ||
      statement.expression.type === "AssignmentExpression"
    ) {
      if (statement.type !== "ExpressionStatement") {
        if (statement.type !== "VariableDeclaration")
          fail("Эта запись встретится позже. Пока хватит переменных и команд.");
        if (statement.kind === "var") fail("Создай переменную через let.");
      } else if (
        statement.expression.type === "AssignmentExpression" &&
        statement.expression.left.type === "MemberExpression"
      )
        return this.write(statement.expression);
      return this.assign(statement);
    }
    if (statement.expression.type === "CallExpression")
      this.act(statement.expression);
    else this.last = this.expr(statement.expression);
    // Исследуя объект, значение можно прочитать и без console.log().
    if ((this.env.bus || this.env.meeting) && this.last !== undefined) {
      this.print([this.last], before);
      this.last = undefined;
    }
  }
}

function syntaxHelp(source: string, line: number, message: string) {
  const twice = /Identifier '(.+)' has already been declared/.exec(message);
  if (twice)
    return (
      "Переменная " +
      twice[1] +
      " уже объявлена. Чтобы записать новое значение, let не нужен."
    );
  const lines = source.split("\n");
  const text = lines[line - 1] ?? "";
  if (/[\w$]\.\s*$/.test(text) || (!text && /[\w$]\.\s*$/.test(source)))
    return "После точки можно выбрать свойство или метод из списка. Его открывает Ctrl + Пробел.";
  if (/[«»“”‘’]/.test(text.replace(/"[^"]*"|'[^']*'|\/\/.*/g, "")))
    return 'Компьютеру нужны прямые кавычки: "вот такие".';
  if (/^\s*Let\b/.test(text))
    return "CosmoScript различает большие и маленькие буквы. Напиши let.";
  return "Проверь кавычки, скобки и знаки.";
}

export function runProgram(
  source: string,
  env: Environment,
  replaced?: ReadonlyMap<string, Scalar>,
): Outcome {
  const script = new Script(env, replaced);
  const where = (line: number, message: string) =>
    source.trim().includes("\n") ? "Строка " + line + ". " + message : message;
  const outcome = (error?: string): Outcome => ({
    events: script.events,
    values: script.locals,
    remarks: [...script.remarks],
    last: script.last,
    error,
    bus: env.bus?.current,
    meeting: env.meeting?.current,
  });
  let body: Program["body"];
  try {
    body = parse(source, { ecmaVersion: 2022, locations: true }).body;
  } catch (e) {
    const line = (e as { loc?: { line: number } }).loc?.line ?? 1;
    // О незакрытой скобке парсер узнаёт только на следующей строке.
    return outcome(where(line, syntaxHelp(source, line, (e as Error).message)));
  }
  if (!body.length) return outcome("Впиши команду или верни пример.");
  if (body.length > 32) return outcome("Попробуй меньше команд за один раз.");
  for (const statement of body)
    if (statement.type === "VariableDeclaration")
      for (const { id } of statement.declarations)
        if (id.type === "Identifier") script.declared.add(id.name);
  for (const statement of body)
    try {
      script.perform(statement);
    } catch (e) {
      return outcome(
        where(
          statement.loc!.start.line,
          e instanceof Error ? e.message : "Не удалось прочесть команду.",
        ),
      );
    }
  return outcome();
}

function describe({ bus, meeting }: Environment) {
  if (bus) return describeMusic(bus.current);
  if (!meeting) return remarks.silent;
  const { city, daysUntil, isConfirmed } = meeting.current;
  return (
    [
      city ? "Город: " + city : "Город не выбран",
      daysUntil ? "через " + days(daysUntil) : "день не назначен",
      isConfirmed ? "встреча подтверждена" : "встреча не подтверждена",
    ].join(", ") + "."
  );
}
/** Пробный режим видит переменные из решения, но ничего в нём не меняет. */
export function trialFor(page: Page, draft: string, state: SceneState = {}) {
  const env = scene(page, true, state);
  for (const [name, value] of runProgram(draft, scene(page, false, state))
    .values)
    env.names.set(name, variable(name, value, "Из задания"));
  function check(source: string): Evaluation {
    const { events, last, error } = runProgram(source, env);
    if (error) return { error };
    const show = (value: Scalar): Result =>
      typeof value === "number" && !Number.isFinite(value)
        ? { type: "action", value: String(value) }
        : { type: typeof value as Result["type"], value };
    const results = events.map((event): Result =>
      event.kind === "say"
        ? { type: "action", value: event.text }
        : event.values.length === 1
          ? show(event.values[0])
          : { type: "action", value: event.values.join(" ") },
    );
    if (last !== undefined) results.push(show(last));
    if (!results.length)
      results.push({
        type: "action",
        value: describe(env),
      });
    return { results };
  }
  return { env, check };
}
