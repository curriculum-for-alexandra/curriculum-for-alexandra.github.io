import { sample } from "../../content/chapters/prologue";
export const cats = ["Джин", "Тоник"] as const;
export type Cat = (typeof cats)[number];
export type Command = "juggle" | "stop";
export type Result = {
  choice?: string;
  items?: "3" | 2 | 3;
  energy?: 70 | 80;
  ok: boolean;
  messages: string[];
  ticketLine?: string;
  speech?: string;
  wrong?: boolean[];
};
export function say(text: string, demo: boolean): Result {
  if (!text.trim())
    return {
      ok: false,
      messages: ["Пауза вышла выразительная. Добавим хотя бы одно слово?"],
    };
  if (text.trim() === sample)
    return {
      ok: false,
      speech: text,
      messages: ["А теперь подскажи ему что-нибудь своё"],
    };
  return {
    ok: true,
    speech: text,
    ticketLine: demo ? undefined : text,
    messages: [],
  };
}
export function juggle(commands: Command[]): Result {
  const ok = commands[0] === "juggle" && commands[1] === "stop";
  return {
    ok,
    messages: ok
      ? ["Мандарины в воздухе", "Все три снова в руках"]
      : ["Пока всё спокойно", "А теперь кто-нибудь его остановит?"],
  };
}
export function greet(names: Cat[]): Result {
  const wrong = cats.map((cat, i) => cat !== names[i]);
  return {
    ok: !wrong.some(Boolean),
    wrong,
    messages: cats.map(
      (cat, i) =>
        "Привет, " +
        names[i] +
        "!" +
        (wrong[i] ? "\nСейчас к Кириллу подошёл " + cat : ""),
    ),
  };
}
