export const cats = ["Джин", "Тоник"] as const;
export type Cat = (typeof cats)[number];
export type Result = {
  choice?: string;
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
      messages: [
        "Кирилл выразительно промолчал. Попробуй добавить текст между кавычками.",
      ],
    };
  return {
    ok: true,
    speech: text,
    ticketLine: demo ? undefined : text,
    messages: [],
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
