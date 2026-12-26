// Проверка T03–T07 на скрытых наборах, без анимации и побочных эффектов.
import { parse } from "acorn";
import { run } from "./run";

export type LoopId = "T03" | "T04" | "T05" | "T06";

// Убирает объявление items, чтобы подставить другой набор.
function body(source: string) {
  const node = parse(source, { ecmaVersion: 2022 }).body.find(
    (n) =>
      n.type === "VariableDeclaration" &&
      n.declarations.some(
        (d) => d.id.type === "Identifier" && d.id.name === "items",
      ),
  );
  return node ? source.slice(0, node.start) + source.slice(node.end) : source;
}

function trace(
  source: string,
  data: Record<string, string[]>,
  watching = false,
) {
  const actions: string[] = [];
  let calls = 0;
  const jumps: string[] = [];
  const visited: string[] = [];
  for (const step of run(source, { data, isWatching: () => watching })) {
    if (step.type === "push") actions.push(String(step.value));
    if (step.type === "innocent" || step.type === "look")
      actions.push(step.type);
    if (step.type === "bind" && step.parameter) calls++;
    if (step.type === "bind" && step.index !== undefined)
      visited.push(String(step.value));
    if (step.type === "continue" || step.type === "break")
      jumps.push(step.type);
  }
  return { actions, calls, jumps, visited };
}

const sets = [
  ["А", "Б", "В", "Г", "Д", "Е"],
  ["Ж", "З"],
];
const coffeeSets = [
  ["Кофе", "А", "Б"],
  ["А", "Кофе", "Б", "В"],
  ["А", "Б", "Кофе"],
  ["А", "Б"],
];

function expected(id: LoopId, items: string[], watching: boolean) {
  const stop = items.indexOf("Кофе");
  const list =
    id === "T06" && stop >= 0
      ? items.slice(0, stop)
      : id === "T05"
        ? items.filter((item) => item !== "Кофе")
        : items;
  return list.flatMap((item) => [
    ...(id === "T04" && watching ? ["look"] : []),
    item,
    ...(id === "T03" || id === "T04" ? ["innocent"] : []),
  ]);
}

export function checkLoop(id: LoopId, source: string) {
  const data = id === "T03" || id === "T04" ? sets : coffeeSets;
  // lookInnocent на T05 и T06 не обязателен и не мешает.
  const optional = id === "T05" || id === "T06";
  try {
    const rest = body(source);
    return data.every((items) =>
      [false, true].every((watching) => {
        const { actions, jumps, visited } = trace(rest, { items }, watching);
        const last =
          id === "T06" && items.includes("Кофе")
            ? items.indexOf("Кофе") + 1
            : items.length;
        if (JSON.stringify(visited) !== JSON.stringify(items.slice(0, last)))
          return false;
        if (
          optional &&
          items.includes("Кофе") &&
          !jumps.includes(id === "T05" ? "continue" : "break")
        )
          return false;
        return (
          JSON.stringify(
            optional ? actions.filter((a) => a !== "innocent") : actions,
          ) === JSON.stringify(expected(id, items, watching))
        );
      }),
    );
  } catch {
    return false;
  }
}

/** T07: какие наборы обработаны вызовом функции. */
export function checkFunction(source: string) {
  const no = { first: false, second: false };
  try {
    const { body } = parse(source, { ecmaVersion: 2022 });
    const fn = body.find((n) => n.type === "FunctionDeclaration");
    if (!fn || !fn.id) return no;
    const calls = body.flatMap((st) =>
      st.type === "ExpressionStatement" &&
      st.expression.type === "CallExpression" &&
      st.expression.callee.type === "Identifier" &&
      st.expression.callee.name === fn.id?.name &&
      st.expression.arguments[0]?.type === "Identifier"
        ? [st.expression.arguments[0].name]
        : [],
    );
    if (!calls.length || calls.some((n) => n !== "items" && n !== "otherItems"))
      return no;
    const declaration = source.slice(fn.start, fn.end);
    for (const items of coffeeSets) {
      const otherItems = ["З", "Кофе", "Ю", "Я"];
      for (const key of ["items", "otherItems"]) {
        const data = { items, otherItems };
        const result = trace(
          declaration + "\n" + fn.id.name + "(" + key + ")",
          data,
        );
        if (
          result.calls !== 1 ||
          JSON.stringify(result.visited) !==
            JSON.stringify(key === "items" ? items : otherItems) ||
          JSON.stringify(result.actions.filter((a) => a !== "innocent")) !==
            JSON.stringify(
              (key === "items" ? items : otherItems).filter(
                (i) => i !== "Кофе",
              ),
            )
        )
          return no;
      }
    }
    const actual = trace(source, {
      items: ["Кофе", "Б"],
      otherItems: ["В", "Г"],
    });
    if (
      actual.calls !== calls.length ||
      actual.actions.filter((a) => a !== "innocent").join() !==
        calls.map((n) => (n === "items" ? "Б" : "В,Г")).join()
    )
      return no;
    return {
      first: calls.includes("items"),
      second: calls.includes("otherItems"),
    };
  } catch {
    return no;
  }
}
export function declaration(source: string) {
  try {
    const fn = parse(source, { ecmaVersion: 2022 }).body.find(
      (n) => n.type === "FunctionDeclaration",
    );
    if (fn?.id)
      return { name: fn.id.name, text: source.slice(fn.start, fn.end) };
  } catch {
    /* incomplete draft */
  }
}
export function sameFunction(a: string, b: string) {
  const shape = (code: string) =>
    JSON.stringify(parse(code, { ecmaVersion: 2022 }), (k, v) =>
      ["start", "end", "raw"].includes(k) ? undefined : v,
    );
  try {
    return shape(a) === shape(b);
  } catch {
    return false;
  }
}
