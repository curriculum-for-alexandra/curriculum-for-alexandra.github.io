import type { TonicId } from "../../content/chapters/tonic";
import { otherItems, withCoffee } from "../../content/chapters/tonic";
import type { Evaluation, Result } from "../../world/evaluate";
import { tonicScene, functionEntry, arrayEntry } from "../../world/tonic";
import { apply, type Frame } from "./playback";
import { run } from "./run";
import { declaration } from "./loops";
import { parse } from "acorn";

export function dataFor(
  id: TonicId,
  items: string[],
): Record<string, string[]> {
  return id === "T07" ? { items: withCoffee, otherItems } : { items };
}
export function methods(id: TonicId) {
  return (
    tonicScene(id)
      .names.get("tonic")
      ?.members?.map((m) => m.name) ?? []
  );
}
export type Table = { items: string[]; frame: Frame; watching: boolean };
export function trialFor(
  id: TonicId,
  code: string,
  table: Table,
  update: (t: Table) => void,
) {
  const env = tonicScene(id, true);
  const fn = id === "T07" ? declaration(code) : undefined;
  if (fn) env.names.set(fn.name, functionEntry(fn.name));
  const data: Record<string, string[]> = dataFor(id, table.items);
  if (id === "T01") {
    try {
      const st = parse(code, { ecmaVersion: 2022 }).body[0];
      if (st?.type === "VariableDeclaration") {
        const { id: name, init } = st.declarations[0];
        if (
          name.type === "Identifier" &&
          init?.type === "ArrayExpression" &&
          init.elements.length <= 12 &&
          init.elements.every(
            (el) => el?.type === "Literal" && typeof el.value === "string",
          )
        ) {
          data[name.name] = init.elements.flatMap((el) =>
            el?.type === "Literal" ? [String(el.value)] : [],
          );
          env.names.set(name.name, arrayEntry(name.name));
        }
      }
    } catch {
      /* keep the visible table */
    }
  }
  function check(source: string): Evaluation {
    try {
      const local = { ...data };
      const body = parse(source, { ecmaVersion: 2022 }).body;
      for (const n of body)
        if (n.type === "VariableDeclaration")
          for (const d of n.declarations)
            if (d.id.type === "Identifier") delete local[d.id.name];
      const input =
        fn && !body.some((n) => n.type === "FunctionDeclaration")
          ? fn.text + "\n" + source
          : source;
      let items = table.items;
      let frame: Frame = {
        ...table.frame,
        cat: "idle",
        message: undefined,
        jump: undefined,
        current: undefined,
        parameter: undefined,
        finished: false,
        error: undefined,
      };
      const results: Result[] = [];
      for (const step of run(input, {
        data: local,
        methods: methods(id),
        isWatching: () => table.watching,
      })) {
        if (
          step.type === "bind" &&
          typeof step.value === "object" &&
          step.value.kind === "array"
        ) {
          items = step.value.items;
          frame = { ...frame, fallen: [], index: undefined };
        }
        frame = apply(frame, step, items);
        if (step.type === "value") {
          const v = step.value;
          if (typeof v === "object" || v === undefined)
            results.push({
              type: "action",
              value: !v
                ? "undefined"
                : v.kind === "array"
                  ? JSON.stringify(v.items)
                  : v.name,
            });
          else
            results.push({
              type:
                typeof v === "string"
                  ? "string"
                  : typeof v === "number"
                    ? "number"
                    : "boolean",
              value: v,
            });
        }
      }
      update({ ...table, items, frame });
      if (!results.length)
        results.push({
          type: "action",
          value:
            frame.message ??
            (frame.cat === "look"
              ? "Тоник посмотрел на Сашу."
              : frame.cat === "innocent"
                ? "Тоник принял невинный вид."
                : frame.cat === "push"
                  ? "Тоник сдвинул предмет."
                  : "Объявление готово. Само по себе оно ничего не запускает."),
        });
      return { results };
    } catch (e) {
      return {
        error:
          e instanceof SyntaxError
            ? "Проверь скобки, запятые и кавычки."
            : e instanceof Error
              ? e.message
              : "Не удалось выполнить команду.",
      };
    }
  }
  return { env, check };
}
