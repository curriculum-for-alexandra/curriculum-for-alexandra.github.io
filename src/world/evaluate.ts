import { parse, type AnyNode as Node, type Program } from "acorn";
import { cats } from "../engine/exercises";
import { type Entry, type Environment, strings, variable } from "./scene";
import type { Scalar, ValueType } from "./types";

export function fail(
  message = "Такую запись здесь пока нельзя проверить.",
): never {
  throw new Error(message);
}
function bounded(value: Scalar): Scalar {
  if (typeof value === "string" && value.length > 4096)
    fail("Слишком длинная строка.");
  if (typeof value === "number" && !Number.isFinite(value))
    fail("Нужно конечное число.");
  return value;
}
function operation(op: string, a: Scalar, b: Scalar): Scalar {
  if (op === "===") return a === b;
  if (op === "!==") return a !== b;
  if (op === "+" && (typeof a === "string" || typeof b === "string"))
    return bounded(String(a) + String(b));
  if (typeof a !== "number" || typeof b !== "number")
    fail("Здесь нужны числа.");
  switch (op) {
    case "+":
      return bounded(a + b);
    case "-":
      return bounded(a - b);
    case "*":
      return bounded(a * b);
    case "/":
      return bounded(a / b);
    default:
      return fail();
  }
}
export type Result = {
  type: ValueType | "action";
  value: Scalar;
  cat?: string;
};
export type Evaluation = { results: Result[] } | { error: string };
const typeOf = (v: Scalar) => typeof v as ValueType;

// Each run owns a private map. No object references or callable values enter it.
export class Run {
  locals = new Map<string, Scalar>();
  declared = new Set<string>();
  constants = new Set<string>();
  remaining = 256;
  usesCat = false;
  constructor(
    readonly env: Environment,
    readonly cat?: string,
    readonly mode: "run" | "infer" | "validate" | "draft" = "run",
  ) {}
  /** Учебные сцены могут разрешить настоящие преобразования типов. */
  operate(op: string, a: Scalar, b: Scalar): Scalar {
    return operation(op, a, b);
  }
  resolve(name: string): Entry {
    if (this.locals.has(name)) return variable(name, this.locals.get(name));
    if (this.declared.has(name)) fail("Сначала задай значение «" + name + "».");
    return (
      this.env.names.get(name) ??
      fail("Имя «" + name + "» здесь не определено.")
    );
  }
  target(node: Node): { entry: Entry; receiver?: string } {
    if (node.type === "Identifier") return { entry: this.resolve(node.name) };
    if (
      node.type !== "MemberExpression" ||
      node.computed ||
      node.optional ||
      node.property.type !== "Identifier"
    )
      fail("Используй имя и точку.");
    const key = node.property.name;
    const root =
      node.object.type === "Identifier"
        ? this.resolve(node.object.name)
        : undefined;
    if (root?.kind === "object") {
      const entry =
        root.members?.find((m) => m.name === key) ??
        fail("Такого свойства или метода здесь нет.");
      if (root.name === "cat" && key === "name" && this.cat) {
        this.usesCat = true;
        return { entry: { ...entry, value: this.cat } };
      }
      return { entry };
    }
    const receiver = this.expr(node.object);
    if (typeof receiver !== "string")
      fail("У этого значения нет доступных свойств.");
    const entry =
      strings.find((m) => m.name === key) ??
      fail("У строки здесь нет такого свойства.");
    return { entry, receiver };
  }
  expr(node: Node): Scalar {
    if (--this.remaining < 0) fail("Слишком много вычислений.");
    switch (node.type) {
      case "Literal":
        if (
          typeof node.value === "number" ||
          typeof node.value === "string" ||
          typeof node.value === "boolean"
        )
          return bounded(node.value);
        break;
      case "Identifier":
      case "MemberExpression": {
        const { entry, receiver } = this.target(node);
        if (receiver !== undefined && entry.name === "length")
          return receiver.length;
        return (
          entry.value ?? fail("Выбери свойство или вызови метод со скобками.")
        );
      }
      case "UnaryExpression": {
        const v = this.expr(node.argument);
        if (node.operator === "typeof") return typeof v;
        if (node.operator === "!") return !v;
        if (node.operator === "-" && typeof v === "number") return -v;
        break;
      }
      case "BinaryExpression":
        return this.operate(
          node.operator,
          this.expr(node.left),
          this.expr(node.right),
        );
      case "LogicalExpression": {
        if (node.operator !== "&&" && node.operator !== "||") fail();
        const a = this.expr(node.left),
          b = this.expr(node.right);
        return node.operator === "&&" ? a && b : a || b;
      }
      case "CallExpression":
        return this.call(node, false).value;
    }
    return fail();
  }
  call(node: Extract<Node, { type: "CallExpression" }>, last: boolean): Result {
    if (node.optional || this.mode === "infer") fail();
    const { entry, receiver } = this.target(node.callee);
    if (entry.kind !== "method" && entry.kind !== "function")
      fail("Свойство читается без скобок.");
    if (node.arguments.length !== (entry.parameters?.length ?? 0))
      fail(
        node.arguments.length
          ? "Проверь число аргументов."
          : "Добавь текст в кавычках.",
      );
    const arg = node.arguments.length ? this.expr(node.arguments[0]) : "";
    if (typeof arg !== "string") fail("Нужен текст в кавычках.");
    if (receiver !== undefined) {
      switch (entry.name) {
        case "toUpperCase":
          return { type: "string", value: bounded(receiver.toUpperCase()) };
        case "toLowerCase":
          return { type: "string", value: bounded(receiver.toLowerCase()) };
        case "includes":
          return { type: "boolean", value: receiver.includes(arg) };
      }
    }
    if (!last || !entry.invoke || this.mode === "draft")
      fail("Действие можно проверить только последней командой.");
    return {
      type: "action",
      value: this.mode === "validate" ? "" : bounded(entry.invoke(arg)),
    };
  }
  assign(statement: Program["body"][number]) {
    if (statement.type === "VariableDeclaration" && statement.kind !== "var") {
      for (const d of statement.declarations) {
        if (d.id.type !== "Identifier" || !d.init)
          fail("Укажи имя и начальное значение.");
        const name = d.id.name;
        if (this.locals.has(name)) fail("Имя уже объявлено.");
        this.declared.add(name);
        this.locals.set(name, this.expr(d.init));
        if (statement.kind === "const") this.constants.add(name);
      }
      return;
    }
    if (
      statement.type === "ExpressionStatement" &&
      statement.expression.type === "AssignmentExpression"
    ) {
      const { left, operator, right } = statement.expression;
      if (left.type !== "Identifier")
        fail("Свойства персонажей менять нельзя.");
      if (this.constants.has(left.name))
        fail("Значение const изменить нельзя.");
      const old =
        this.locals.get(left.name) ??
        fail("Для изменения объяви переменную через let.");
      const v = this.expr(right);
      if (!["=", "-=", "+=", "*="].includes(operator)) fail();
      this.locals.set(
        left.name,
        operator === "=" ? v : this.operate(operator[0], old, v),
      );
      return;
    }
    fail("До последней строки допустимы только объявления и присваивания.");
  }
  execute(body: Program["body"]): Result {
    for (const st of body)
      if (st.type === "VariableDeclaration")
        for (const d of st.declarations)
          if (d.id.type === "Identifier") this.declared.add(d.id.name);
    for (const statement of body.slice(0, -1)) this.assign(statement);
    const end = body.at(-1);
    if (end?.type !== "ExpressionStatement")
      fail("В конце напиши, что показать.");
    if (end.expression.type === "CallExpression")
      return this.call(end.expression, true);
    const value = this.expr(end.expression);
    return { value, type: typeOf(value) };
  }
}
export function evaluate(
  source: string,
  env: Environment,
  validate = false,
): Evaluation {
  try {
    if (source.length > 4096) fail("Слишком длинная запись.");
    const { body } = parse(source, { ecmaVersion: 2022 });
    if (body.length > 32) fail("Попробуй меньше команд за один раз.");
    const first = new Run(env, cats[0], validate ? "validate" : "run");
    const result = first.execute(body);
    if (first.usesCat) {
      return {
        results: cats.map((cat, i) => ({
          ...(i
            ? new Run(env, cat, validate ? "validate" : "run").execute(body)
            : result),
          cat,
        })),
      };
    }
    return { results: [result] };
  } catch (e) {
    return {
      error:
        e instanceof SyntaxError
          ? "Проверь скобки, кавычки и знаки."
          : e instanceof RangeError
            ? "Слишком сложная запись."
            : e instanceof Error
              ? e.message
              : "Не удалось прочесть команду.",
    };
  }
}

// Drafts can use pure string operations. Completion never invokes a method.
export function draftLocals(
  source: string,
  env: Environment,
  mode: "infer" | "draft" = "draft",
) {
  const run = new Run(env, undefined, mode);
  let body: Program["body"] = [];
  try {
    body = parse(source, { ecmaVersion: 2022 }).body;
  } catch {
    for (const line of source.split("\n").slice(0, 64)) {
      try {
        body.push(...parse(line, { ecmaVersion: 2022 }).body);
      } catch {
        break;
      }
    }
  }
  for (const st of body.slice(0, 32)) {
    if (
      st.type !== "VariableDeclaration" &&
      !(
        st.type === "ExpressionStatement" &&
        st.expression.type === "AssignmentExpression"
      )
    )
      continue;
    try {
      run.assign(st);
    } catch {
      break;
    }
  }
  return run.locals;
}
