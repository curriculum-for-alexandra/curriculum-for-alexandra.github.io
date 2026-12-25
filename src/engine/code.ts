import { parse, type Program } from "acorn";
import { tasks } from "../content/book";
import { variableTasks, type VariableId } from "../content/chapters/variables";
import { evenings } from "./exercises/sequence";

export const speechCode = (line: string) =>
  "kirill.say(" + JSON.stringify(line) + ")";
export const catCode = (first: string, second: string) =>
  'if (cat.name === "Джин") {\n  kirill.say("Привет, ' +
  first +
  '!")\n} else {\n  kirill.say("Привет, ' +
  second +
  '!")\n}';
export const juggling = tasks.P02.example.split("\n").reverse().join("\n");
export const flightCode = (cancelled: boolean) =>
  tasks.I03.example.replace("true", String(cancelled));
export const coffeeCode = (mass: number, op: string) =>
  tasks.C01.example.replace("18", String(mass)).replace("*", op);
export const forecastCode = (index: number) =>
  tasks.C03.example.replace("1", String(1 - index));
export function eveningCode(index: number) {
  const [book, music] = evenings[index];
  return (
    "const hasBook = " +
    book +
    "\nconst hasMusic = " +
    music +
    "\n" +
    tasks.I02.example
  );
}
export function variableCode(id: VariableId, choice: string) {
  const task = variableTasks[id];
  if (id === "V04") return task.example.replace("energy = 80", choice);
  return task.example.replace(task.options[0], choice);
}

// Compare syntax trees, never execute the source. Formatting, comments,
// optional semicolons and the choice of string delimiter don't affect a match.
function shape(program: Program) {
  return JSON.stringify(program, (key, value) =>
    ["start", "end", "raw", "directive"].includes(key) ? undefined : value,
  );
}
function read(source: string) {
  return parse(source, { ecmaVersion: 2022 });
}
export function inspect(
  source: string,
):
  { error: string } | { matches: (example: string) => boolean; text?: string } {
  let signature: string;
  let program: Program;
  try {
    program = read(source);
    signature = shape(program);
  } catch (e) {
    const line = (e as { loc?: { line: number } }).loc?.line;
    return {
      error: line
        ? "Строка " + line + ". Проверь кавычки, скобки и знаки в команде."
        : "Не удаётся разобрать запись. Попробуй упростить её.",
    } as const;
  }
  if (!program.body.length)
    return { error: "Впиши команду или верни пример." } as const;

  const matches = (example: string) => shape(read(example)) === signature;
  const statement = program.body[0];
  const call =
    statement.type === "ExpressionStatement" ? statement.expression : null;
  const arg = call?.type === "CallExpression" ? call.arguments[0] : null;
  const text =
    arg?.type === "Literal" &&
    typeof arg.value === "string" &&
    matches(speechCode(arg.value))
      ? arg.value
      : undefined;
  return text === undefined ? { matches } : { matches, text };
}
