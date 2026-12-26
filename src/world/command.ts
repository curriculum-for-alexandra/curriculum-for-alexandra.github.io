// Разбирает одну команду объекта kirill. Код читателя не исполняется.
import { parse, tokenizer } from "acorn";
import type { Page } from "../content/book";
import { kirill } from "./kirill";
import type { Command } from "./perform";
import { membersOn } from "./types";

type Parsed = Command | { type: "help"; message: string };
const help = (message: string): Parsed => ({ type: "help", message });

function syntaxHelp(source: string): Parsed {
  const text = source.trim();
  if (/^kirill\s*\.;?$/.test(text))
    return help("После точки можно выбрать свойство или метод из списка.");
  if (/[«»“”‘’]/.test(text) && /\(\s*[«“‘”’]/.test(text))
    return help('Компьютеру нужны прямые кавычки: "вот такие".');
  if (/\.say\s*\(\s*[^\s"'`)]/.test(text))
    return help("Чтобы Кирилл произнёс текст, заключи его в кавычки.");
  let depth = 0;
  try {
    for (const token of tokenizer(source, { ecmaVersion: 2022 })) {
      if (token.type.label === "(") depth++;
      if (token.type.label === ")") depth--;
    }
  } catch {
    return help("Кажется, у текста нет закрывающей кавычки.");
  }
  if (depth) return help("Кажется, одной круглой скобке не хватило пары.");
  return help("Книга пока не разобрала эту запись. Начни с kirill и точки.");
}

export function readCommand(source: string, page: Page = "P01"): Parsed {
  let program;
  try {
    program = parse(source, { ecmaVersion: 2022 });
  } catch {
    return syntaxHelp(source);
  }
  if (program.body.length > 1)
    return help("Пока давай по одной команде за раз.");
  const statement = program.body[0];
  if (statement?.type !== "ExpressionStatement")
    return help("Начни с kirill и поставь после него точку.");
  const expression = statement.expression;
  const call = expression.type === "CallExpression" ? expression : null;
  const target = call ? call.callee : expression;

  const object =
    target.type === "MemberExpression" ? target.object : (target as unknown);
  const root = object as { type: string; name?: string };
  if (root.type === "Identifier" && root.name !== "kirill") {
    return help(
      root.name!.toLowerCase() === "kirill"
        ? "CosmoScript различает большие и маленькие буквы. Попробуй написать kirill."
        : "Пока в этой сцене книга знает только объект kirill.",
    );
  }
  if (target.type === "Identifier")
    return help("Это сам Кирилл. Поставь точку после kirill.");
  if (
    target.type !== "MemberExpression" ||
    target.computed ||
    root.type !== "Identifier" ||
    target.property.type !== "Identifier"
  )
    return help("Напиши kirill, точку и название свойства или метода.");

  const name = target.property.name;
  const members = membersOn(kirill, page);
  const member = members.find((m) => m.name === name);
  if (!member) {
    const close = members.find(
      (m) => m.name.toLowerCase() === name.toLowerCase(),
    );
    if (close)
      return help(
        "CosmoScript различает большие и маленькие буквы. Попробуй " +
          close.name +
          ".",
      );
    if (page === "P02" && /juggl/i.test(name))
      return help(
        "Жонглировать Кирилл умеет, но команда называется иначе. Напиши kirill. и выбери её из списка.",
      );
    return help(
      (name === "fly"
        ? "Летать Кирилл пока не умеет."
        : "Такого Кирилл пока не умеет.") +
        " Посмотри, какие методы ему доступны.",
    );
  }
  if (member.kind === "property")
    return call
      ? help(
          member.description +
            " — это свойство. Чтобы его узнать, достаточно написать kirill." +
            name +
            ".",
        )
      : { type: "read", name };
  if (!call)
    return help("Ты нашла метод. Чтобы вызвать его, добавь круглые скобки.");
  if (!member.parameters.length)
    return call.arguments.length
      ? help("Этому методу ничего не нужно внутри скобок.")
      : { type: "call", name };

  if (!call.arguments.length)
    return help("Кирилл готов говорить. Осталось придумать, что именно.");
  const [arg] = call.arguments;
  const value =
    arg.type === "Literal" && typeof arg.value === "string"
      ? arg.value
      : arg.type === "TemplateLiteral" && !arg.expressions.length
        ? arg.quasis[0].value.cooked
        : undefined;
  if (call.arguments.length > 1)
    return help("Методу say() нужен один текст в кавычках.");
  if (typeof value !== "string")
    return help("Чтобы Кирилл произнёс текст, заключи его в кавычки.");
  if (!value.trim())
    return help(
      "Кирилл выразительно промолчал. Попробуй добавить текст между кавычками.",
    );
  return { type: "call", name, arg: value };
}

export type Line = { command: Command; line: number };
/** Разбирает несколько команд подряд. Номера строк начинаются с нуля. */
export function readProgram(
  source: string,
  page: Page,
): Line[] | { message: string } {
  const lines = source.split("\n");
  const at = (line: number, message: string) => ({
    message:
      source.trim().includes("\n") && line >= 0
        ? "Строка " + (line + 1) + ". " + message
        : message,
  });
  let body;
  try {
    body = parse(source, { ecmaVersion: 2022, locations: true }).body;
  } catch {
    const broken = lines.findIndex((line) => {
      try {
        parse(line, { ecmaVersion: 2022 });
        return false;
      } catch {
        return true;
      }
    });
    const text = lines[broken] ?? source;
    if (/\)\s*kirill\b/.test(text))
      return at(broken, "Каждую команду пиши с новой строки.");
    const parsed = syntaxHelp(text);
    return at(broken, parsed.type === "help" ? parsed.message : "");
  }
  if (!body.length)
    return { message: "Напиши kirill и поставь точку. Книга подскажет." };
  if (body.length > 12)
    return { message: "Многовато команд для трёх мандаринов." };
  const program: Line[] = [];
  for (const statement of body) {
    const line = statement.loc!.start.line - 1;
    const command = readCommand(
      source.slice(statement.start, statement.end),
      page,
    );
    if (command.type === "help") return at(line, command.message);
    program.push({ command, line });
  }
  return program;
}
