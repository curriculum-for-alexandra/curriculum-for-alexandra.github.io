import { arrayEntry, functionEntry } from "./tonic";
import { tokenizer, type Token } from "acorn";
import type { Page } from "../content/book";
import {
  scene,
  strings,
  variable,
  type Entry,
  type Environment,
} from "./scene";
import { draftLocals } from "./evaluate";

export type Suggestion = Entry;
export type Completion = { from: number; to: number; items: Suggestion[] };
const identifier = /^[\p{ID_Start}_$][\p{ID_Continue}$]*$/u;

// Only closed statements before the cursor contribute local bindings.
function visible(source: string, tokens: Token[], env: Environment) {
  let names = new Map(env.names);
  const stack: Map<string, Entry>[] = [];
  let line: Token[] = [];
  let brackets = 0;
  const afterBlock: (Entry | undefined)[] = [];
  const text = (t: Token) => source.slice(t.start, t.end);
  function finish() {
    const [first, second] = line;
    if (!first) return;
    const declaration = ["let", "const"].includes(text(first));
    const name = declaration ? second : first;
    if (
      name &&
      identifier.test(text(name)) &&
      (declaration ||
        (second?.type.label === "=" &&
          names.get(text(name))?.kind === "variable"))
    ) {
      const key = text(name);
      if (declaration) names.delete(key);
      if (line[3]?.type.label === "[" && line.at(-1)?.type.label === "]") {
        names.set(key, arrayEntry(key));
        line = [];
        return;
      }
      const rhs = line[3] && names.get(text(line[3]));
      if (declaration && rhs && rhs.kind === "variable" && line.length === 4) {
        names.set(key, { ...rhs, name: key });
        line = [];
        return;
      }
      if (
        declaration &&
        rhs?.members?.some((m) => m.name === "length") &&
        line.length === 7 &&
        line[4].type.label === "[" &&
        line[5].type.label === "num" &&
        line[6].type.label === "]"
      ) {
        names.set(key, {
          ...variable(key, undefined, "Элемент массива"),
          type: "string",
        });
        line = [];
        return;
      }
      const code = source.slice(first.start, line.at(-1)!.end);
      const value = draftLocals(
        declaration ? code : "let " + code,
        {
          ...env,
          names,
        },
        "infer",
      ).get(key);
      names.set(
        key,
        variable(key, value, value === undefined ? "" : "Локальная переменная"),
      );
    }
    line = [];
  }
  for (const token of tokens) {
    const last = line.at(-1);
    if (
      !brackets &&
      token.type.label !== "{" &&
      last &&
      /\n/.test(source.slice(last.end, token.start)) &&
      !/[=+*/-]$/.test(text(last))
    )
      finish();
    if (token.type.label === "[") brackets++;
    if (token.type.label === "]") brackets--;
    switch (token.type.label) {
      case "{": {
        const header = line.map(text);
        const fn =
          header[0] === "function" && header[1]
            ? functionEntry(header[1])
            : undefined;
        const loop =
          header[0] === "for" && header[2] === "const" && header[4] === "of";
        afterBlock.push(fn);
        finish();
        stack.push(names);
        names = new Map(names);
        if (fn && header[3]) names.set(header[3], arrayEntry(header[3]));
        if (loop)
          names.set(header[3], {
            ...variable(header[3], undefined, "Текущий предмет"),
            type: "string",
          });
        break;
      }
      case "}": {
        finish();
        names = stack.pop() ?? names;
        const fn = afterBlock.pop();
        if (fn) names.set(fn.name, fn);
        break;
      }
      case ";":
        finish();
        break;
      default:
        line.push(token);
    }
  }
  if (
    line.length &&
    source.slice(line.at(-1)!.end).includes("\n") &&
    line.at(-1)?.type.label !== "="
  )
    finish();
  const words = line.map(text);
  if (words[0] === "function" || (words[0] === "for" && words.length < 5))
    return null;
  if (words[0] === "for" && words[3]) names.delete(words[3]);
  if (line[0] && ["let", "const"].includes(text(line[0]))) {
    if (!line[1] || line.length === 2) return null;
    names.delete(text(line[1]));
  }
  return names;
}
export function complete(
  source: string,
  caret: number,
  page: Page,
  env = scene(page),
  manual = false,
): Completion | null {
  if (source.length > 4096) return null;
  const head = source.slice(0, caret);
  const tokens: Token[] = [];
  let commentEnd = -1;
  try {
    for (const token of tokenizer(head, {
      ecmaVersion: 2022,
      onComment: (_block, _text, _start, end) => (commentEnd = end),
    }))
      tokens.push(token);
  } catch {
    return null;
  }
  if (commentEnd === caret || tokens.at(-1)?.type.label === "template")
    return null;
  let last = tokens.at(-1);
  let from = caret;
  if (last && last.end === caret && identifier.test(head.slice(last.start))) {
    from = last.start;
    tokens.pop();
    last = tokens.at(-1);
  }
  const prefix = head.slice(from);
  const dot = last?.type.label === ".";
  if (!dot && !prefix && !manual) return null;
  if (last?.type.label === "num" && last.end === from) return null;
  const names = visible(source.slice(0, from), tokens, env);
  // A later let/const in the same block shadows a scene name even before initialization.
  if (names && caret < source.length) {
    let depth = 0,
      declaring = false;
    try {
      for (const token of tokenizer(source, { ecmaVersion: 2022 })) {
        if (token.start < caret) continue;
        if (token.type.label === "}") {
          if (!depth) break;
          depth--;
        }
        if (token.type.label === "{") depth++;
        if (depth) continue;
        if (declaring && token.type.label === "name")
          names.delete(source.slice(token.start, token.end));
        declaring = ["let", "const"].includes(
          source.slice(token.start, token.end),
        );
      }
    } catch {
      /* Unfinished code following the cursor does not invalidate its prefix. */
    }
  }
  if (!names || last?.type.label === "?.") return null;
  let entries = [...names.values()];
  if (dot) {
    const chain: string[] = [];
    while (tokens.at(-1)?.type.label === ".") {
      tokens.pop();
      let id = tokens.pop();
      if (id?.type.label === "]") {
        const index = tokens.pop();
        if (index?.type.label !== "num" || tokens.pop()?.type.label !== "[")
          return null;
        id = tokens.pop();
        if (
          !id ||
          !names
            .get(head.slice(id.start, id.end))
            ?.members?.some((m) => m.name === "length")
        )
          return null;
        entries = strings;
        break;
      }
      if (id?.type.label !== "name") return null;
      chain.unshift(head.slice(id.start, id.end));
    }
    if (tokens.at(-1)?.type.label === "?.") return null;
    for (const name of chain) {
      const e = entries.find((i) => i.name === name);
      if (!e || e.kind === "method" || e.kind === "function") return null;
      entries =
        e.members ?? (e.type === "string" && page !== "P01" ? strings : []);
    }
  }
  const items = entries.filter((i) =>
    i.name.toLowerCase().startsWith(prefix.toLowerCase()),
  );
  const to =
    caret + /^[\p{ID_Continue}$]*/u.exec(source.slice(caret))![0].length;
  if (
    !items.length ||
    (!manual &&
      items.length === 1 &&
      items[0].name === prefix &&
      to === caret &&
      !items[0].parameters)
  )
    return null;
  return { from, to, items };
}
export function accept(source: string, at: Completion, item: Suggestion) {
  const after = source.slice(at.to);
  const call = item.kind === "method" || item.kind === "function";
  const param = item.parameters?.[0];
  const mode =
    param?.insert ??
    (param?.type === "string" ? "text" : param ? "expression" : undefined);
  const existing = /^\s*\(/.exec(after);
  const arg =
    mode === "text" ? '""' : typeof mode === "object" ? mode.reference : "";
  const insert = item.name + (call && !existing ? "(" + arg + ")" : "");
  let caret = at.from + insert.length;
  if (call && existing && mode === "text")
    caret += /^\s*\(\s*["']/.exec(after)?.[0].length ?? existing[0].length;
  if (call && existing && mode === "expression") caret += existing[0].length;
  if (call && !existing)
    caret -= mode === "text" ? 2 : mode === "expression" ? 1 : 0;
  return { value: source.slice(0, at.from) + insert + after, caret };
}
