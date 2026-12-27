// Пошаговое исполнение программ книги IV. Только разрешённые конструкции,
// без eval: всё, чего здесь нет, останавливает опыт с объяснением.
import {
  parse,
  type Node,
  type Program,
  type AnyNode as Ast,
  type CallExpression,
  type FunctionDeclaration,
} from "acorn";

export type Value =
  | string
  | boolean
  | number
  | undefined
  | { kind: "array"; items: string[] }
  | { kind: "ref"; name: "alexandra" };
export type Step =
  | { type: "line" | "continue" | "break" | "innocent"; line: number }
  | { type: "look"; line: number }
  | {
      type: "bind";
      line: number;
      name: string;
      value: Value;
      index?: number;
      parameter?: boolean;
    }
  | {
      type: "value";
      line: number;
      value: Value;
      index?: number;
      lengthRead?: boolean;
    }
  | { type: "push"; line: number; value: Value; index?: number };

export class ExperimentError extends Error {}
function fail(message: string): never {
  throw new ExperimentError(message);
}

type Binding = { value: Value; index?: number; lengthRead?: boolean };
type Scope = { names: Map<string, Binding>; parent?: Scope };
// Узлы Acorn разбираются по полю type, неизвестные отвергаются.

type Signal = "continue" | "break" | undefined;

export type World = {
  methods?: string[];
  data?: Record<string, string[]>;
  isWatching?: () => boolean;
};

const find = (scope: Scope | undefined, name: string): Binding =>
  !scope
    ? fail(
        name === "item"
          ? "item обозначает один предмет внутри цикла, а items — весь массив."
          : "Имя " + name + " здесь неизвестно.",
      )
    : (scope.names.get(name) ?? find(scope.parent, name));

export function* run(source: string, world: World = {}): Generator<Step> {
  if (source.length > 4096) fail("Слишком длинный код.");
  let program: Program;
  try {
    program = parse(source, { ecmaVersion: 2022, locations: true });
  } catch (e) {
    if (
      e instanceof SyntaxError &&
      /Unsyntactic (continue|break)/.test(e.message)
    )
      fail("continue и break работают только внутри цикла.");
    if (/["']\s+["']/.test(source) && source.includes("["))
      fail("Между предметами нужна запятая.");
    return fail("Проверь запятые, кавычки и парные скобки.");
  }
  const globals: Scope = { names: new Map() };
  const programScope: Scope = { names: new Map(), parent: globals };
  for (const [name, items] of Object.entries(world.data ?? {}))
    globals.names.set(name, {
      value: { kind: "array", items: [...items] },
    });
  const functions = new Map<string, FunctionDeclaration>();
  if (!world.methods || world.methods.includes("lookAt"))
    globals.names.set("alexandra", {
      value: { kind: "ref", name: "alexandra" },
    });
  let budget = 200;
  let expressions = 1024;
  let inside = false;

  const line = (node: Node) => node.loc!.start.line;
  const spend = () => {
    if (--budget < 0) fail("Слишком много шагов: опыт остановлен.");
  };

  function evaluate(node: Ast, scope: Scope): Binding {
    if (--expressions < 0) fail("Слишком сложное выражение.");
    if (
      node.type === "CallExpression" &&
      !node.optional &&
      node.callee.type === "MemberExpression" &&
      !node.callee.computed &&
      node.callee.property.type === "Identifier"
    ) {
      const receiver = evaluate(node.callee.object, scope).value;
      if (typeof receiver !== "string") fail("Этот метод доступен у строки.");
      const key = node.callee.property.name;
      if (key === "includes" && node.arguments.length === 1) {
        const part = evaluate(node.arguments[0], scope).value;
        if (typeof part === "string") return { value: receiver.includes(part) };
      }
      if (
        !node.arguments.length &&
        (key === "toUpperCase" || key === "toLowerCase")
      ) {
        const value =
          key === "toUpperCase"
            ? receiver.toUpperCase()
            : receiver.toLowerCase();
        if (value.length > 4096) fail("Слишком длинная строка.");
        return { value };
      }
      fail("Проверь метод строки и его аргументы.");
    }
    if (
      node.type === "Literal" &&
      (typeof node.value === "string" ||
        typeof node.value === "boolean" ||
        (typeof node.value === "number" && Number.isFinite(node.value)))
    )
      return { value: node.value };
    if (node.type === "Identifier") {
      if (node.name === "undefined") return { value: undefined };
      return find(scope, node.name);
    }
    if (node.type === "ArrayExpression") {
      if (node.elements.length > 12) fail("На столике не хватит места.");
      const items = node.elements.map((element) => {
        const value = element && evaluate(element, scope).value;
        return typeof value === "string"
          ? value
          : fail("Предметы записываются строками в кавычках.");
      });
      return { value: { kind: "array", items } };
    }
    if (node.type === "BinaryExpression" && node.operator === "===")
      return {
        value:
          evaluate(node.left, scope).value ===
          evaluate(node.right, scope).value,
      };
    if (node.type === "MemberExpression") {
      if (node.optional) fail("Используй обычную точку.");
      const property = node.property;
      const object = evaluate(node.object, scope).value;
      if (
        !node.computed &&
        property.type === "Identifier" &&
        property.name === "length" &&
        typeof object === "string"
      )
        return { value: object.length };
      if (
        typeof object === "object" &&
        object.kind === "ref" &&
        property.type === "Identifier" &&
        !node.computed &&
        property.name === "isWatching"
      )
        return { value: world.isWatching?.() ?? false };
      if (typeof object !== "object" || object.kind !== "array")
        return fail("Так можно читать только массив.");
      if (!node.computed)
        return property.type === "Identifier" && property.name === "length"
          ? { value: object.items.length, lengthRead: true }
          : fail("У массива здесь доступна только длина: length.");
      const index = evaluate(property, scope).value;
      return typeof index === "number" && Number.isInteger(index)
        ? { value: object.items[index], index }
        : fail("Индекс должен быть целым числом.");
    }
    return fail("Эту запись опыт пока не понимает.");
  }

  function* call(node: CallExpression, scope: Scope): Generator<Step> {
    const { callee } = node;
    const args = node.arguments;
    if (node.optional) fail("Используй обычный вызов.");
    if (callee.type === "Identifier") {
      const declared = functions.get(callee.name);
      for (let owner: Scope | undefined = scope; owner; owner = owner.parent)
        if (owner.names.has(callee.name))
          fail("Это имя переменной, а не функции.");
      if (!declared) fail("Функция " + callee.name + " не объявлена.");
      if (inside) fail("Вызывать функцию изнутри функции здесь нельзя.");
      if (args.length !== 1) fail("Передай функции один набор предметов.");
      const param = declared.params[0];
      if (param.type !== "Identifier") fail("Нужно имя параметра.");
      const name = param.name;
      const argument = evaluate(args[0], scope);
      if (typeof argument.value !== "object" || argument.value.kind !== "array")
        fail("Передай массив предметов.");
      yield {
        type: "bind",
        parameter: true,
        line: line(declared),
        name,
        value: argument.value,
      };
      inside = true;
      yield* block(declared.body.body, {
        names: new Map([[name, argument]]),
        parent: programScope,
      });
      inside = false;
      return;
    }
    for (let owner: Scope | undefined = scope; owner; owner = owner.parent)
      if (owner.names.has("tonic"))
        fail("Имя tonic уже занято. Дай переменной другое имя.");
    const method =
      callee.type === "MemberExpression" &&
      !callee.computed &&
      callee.property.type === "Identifier" &&
      callee.object.type === "Identifier" &&
      callee.object.name === "tonic"
        ? callee.property.name
        : fail("Опыт знает только действия Тоника и твою функцию.");
    if (world.methods && !world.methods.includes(method))
      fail("Такое действие на этом развороте недоступно.");
    if (method === "lookInnocent" && !args.length)
      yield { type: "innocent", line: line(node) };
    else if (
      method === "lookAt" &&
      args.length === 1 &&
      evaluate(args[0], scope).value === globals.names.get("alexandra")?.value
    )
      yield { type: "look", line: line(node) };
    else if (method === "pushSlowly" && args.length === 1) {
      const { value, index } = evaluate(args[0], scope);
      if (value !== undefined && typeof value !== "string")
        fail(
          "Тоник сдвигает один предмет. Передай item или items[номер] вместо массива items.",
        );
      yield { type: "push", line: line(node), value, index };
    } else fail("Проверь название действия и то, что стоит в скобках.");
  }

  function* block(body: Ast[], scope: Scope): Generator<Step, Signal> {
    for (const node of body) {
      const signal: Signal = yield* statement(node, scope);
      if (signal) return signal;
    }
  }

  function* statement(node: Ast, scope: Scope): Generator<Step, Signal> {
    spend();
    if (node.type === "FunctionDeclaration") return;
    yield { type: "line", line: line(node) };
    switch (node.type) {
      case "BlockStatement":
        return yield* block(node.body, { names: new Map(), parent: scope });
      case "VariableDeclaration":
        if (node.kind !== "const") fail("В этой книге объявляй через const.");
        for (const { id, init } of node.declarations) {
          if (id.type !== "Identifier" || !init) fail("Дай набору имя.");
          if (scope.names.has(id.name)) fail("Имя " + id.name + " уже занято.");
          const binding = evaluate(init, scope);
          scope.names.set(id.name, binding);
          yield {
            type: "bind",
            line: line(node),
            name: id.name,
            value: binding.value,
          };
        }
        return;
      case "ExpressionStatement":
        if (
          node.expression.type === "CallExpression" &&
          (node.expression.callee.type === "Identifier" ||
            (node.expression.callee.type === "MemberExpression" &&
              node.expression.callee.object.type === "Identifier" &&
              node.expression.callee.object.name === "tonic"))
        )
          yield* call(node.expression, scope);
        else
          yield {
            type: "value",
            line: line(node),
            ...evaluate(node.expression, scope),
          };
        return;
      case "IfStatement": {
        const branch = evaluate(node.test, scope).value
          ? node.consequent
          : node.alternate;
        return branch ? yield* statement(branch, scope) : undefined;
      }
      case "ContinueStatement":
      case "BreakStatement": {
        if (node.label) fail("Метки здесь не нужны.");
        const type = node.type === "BreakStatement" ? "break" : "continue";
        yield { type, line: line(node) };
        return type;
      }
      case "ForOfStatement": {
        if (node.left.type !== "VariableDeclaration")
          fail("Начни цикл с const.");
        const id = node.left.declarations[0].id;
        if (
          node.await ||
          node.left.kind !== "const" ||
          id.type !== "Identifier"
        )
          fail("Начни цикл так: for (const item of items).");
        const list = evaluate(node.right, scope).value;
        if (typeof list !== "object" || list.kind !== "array")
          return fail("Цикл перебирает массив.");
        for (const [index, value] of list.items.entries()) {
          spend();
          yield { type: "bind", line: line(node), name: id.name, value, index };
          const signal: Signal = yield* statement(node.body, {
            names: new Map([[id.name, { value, index }]]),
            parent: scope,
          });
          if (signal === "break") break;
        }
        return;
      }
      default:
        fail("Эту конструкцию опыт пока не исполняет.");
    }
  }

  for (const node of program.body)
    if (node.type === "FunctionDeclaration") {
      if (node.params.length !== 1 || node.params[0].type !== "Identifier")
        fail("У учебной функции один параметр.");
      if (node.async || node.generator) fail("Нужна обычная функция.");
      if (functions.size || !node.id) fail("В опыте нужна одна функция.");
      functions.set(node.id.name, node);
    }
  yield* block(program.body, programScope);
}
