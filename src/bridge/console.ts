import type { Page } from "../content/book";
import { freshKirill, kirill, type KirillState } from "../world/kirill";

export type Gesture =
  { kind: "say"; text: string } | { kind: "juggle" | "stop" | "jazz" };
export type World = {
  read: () => KirillState;
  call: (name: "standUp" | "sitDown" | "think" | "lookAround") => void;
};
type Api = {
  readonly name: string;
  readonly age: number;
  readonly isStanding: boolean;
  readonly isHungry: boolean;
  say(text: string): string | undefined;
  standUp(): string | undefined;
  sitDown(): string | undefined;
  think(): string | undefined;
  lookAround(): string | undefined;
  juggle(): string | undefined;
  stop(): string | undefined;
  listenToJazz(): string | undefined;
};
declare global {
  interface Window {
    kirill?: Api;
  }
}
const elsewhere = {
  P01: "Открой «Право первого слова» в главе I.",
  P02: "Открой «На три счёта» в главе I.",
  I01: "Открой «Вопрос о тождестве» в главе III.",
} as const;

function character(
  page: Page,
  send: (action: Gesture) => void,
  world?: World,
): Api {
  const api = {};
  for (const property of kirill.properties)
    Object.defineProperty(api, property.name, {
      enumerable: true,
      get: () => property.read(world?.read() ?? freshKirill),
    });
  for (const method of kirill.methods)
    Object.defineProperty(api, method.name, {
      enumerable: true,
      value: (text?: unknown) => {
        if (!method.pages.includes(page))
          return (
            elsewhere[method.pages[0] as keyof typeof elsewhere] ??
            "Сейчас эта команда недоступна."
          );
        switch (method.name) {
          case "say":
            if (typeof text !== "string")
              return "Передай Кириллу текст в кавычках.";
            return send({ kind: "say", text });
          case "juggle":
          case "stop":
            return send({ kind: method.name });
          case "listenToJazz":
            return send({ kind: "jazz" });
          case "standUp":
          case "sitDown":
          case "think":
          case "lookAround":
            return world?.call(method.name);
          default:
            return "Сейчас эта команда недоступна.";
        }
      },
    });
  return api as Api;
}
export function connect(
  page: Page,
  send: (action: Gesture) => void,
  world?: World,
) {
  const api = character(page, send, world);
  window.kirill = api;
  return () => {
    if (window.kirill === api) delete window.kirill;
  };
}
