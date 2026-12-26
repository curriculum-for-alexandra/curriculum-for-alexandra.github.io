import type { Page } from "../content/book";
import { speak } from "../content/chapters/programs";
import { freshKirill, kirill, type KirillState } from "../world/kirill";
import type { Scalar, WorldObject } from "../world/types";

export type Gesture =
  | { kind: "say"; text: string }
  | { kind: "style"; style: string }
  | { kind: "startJuggle" | "stopJuggle" | "jazz" };
export type World = {
  read: () => KirillState;
  call: (name: "standUp" | "sitDown" | "think" | "lookAround") => void;
};
type Api = {
  readonly name: string;
  readonly age: number;
  readonly isStanding: boolean;
  readonly isHungry: boolean;
  readonly canJuggle: boolean;
  say(text: string): string | undefined;
  standUp(): string | undefined;
  sitDown(): string | undefined;
  think(): string | undefined;
  lookAround(): string | undefined;
  startJuggle(): string | undefined;
  stopJuggle(): string | undefined;
  sayInStyle(style: string): string | undefined;
  listenToJazz(): string | undefined;
};
type BusApi = {
  readonly from: string;
  readonly to: string;
  isMusicOn: boolean;
  volume: number;
  turnOnTheMusic(): void;
  turnOffTheMusic(): void;
  setVolume(value: number): string | undefined;
};
declare global {
  interface Window {
    marshrutka?: BusApi;
    meeting?: { city: string; daysUntil: number; isConfirmed: boolean };
    kirill?: Api;
  }
}
const elsewhere = {
  P01: "Открой «Право первого слова» в главе I.",
  P02: "Открой «На три счёта» в главе I.",
  V01: "Открой «Храм» в главе I.",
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
          case "startJuggle":
          case "stopJuggle":
            return send({ kind: method.name });
          case "sayInStyle":
            if (typeof text !== "string")
              return "Передай стиль речи в кавычках.";
            try {
              speak(text);
            } catch (e) {
              return (e as Error).message;
            }
            return send({ kind: "style", style: text });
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

/** Объект сцены для консоли браузера: то же состояние, что и в редакторе. */
export function connectObject<S>(
  object: WorldObject<S>,
  read: () => S,
  change: (state: S) => void,
) {
  const api = {};
  for (const property of object.properties)
    Object.defineProperty(api, property.name, {
      enumerable: true,
      get: () => {
        const state = read();
        const observed = property.observe?.(state) ?? state;
        if (observed !== state) change(observed);
        return property.read(state);
      },
      set: (value: Scalar) => {
        if (!property.write)
          throw new TypeError(
            "Свойство " + property.name + " можно только прочитать.",
          );
        change(property.write(read(), value));
      },
    });
  for (const method of object.methods)
    Object.defineProperty(api, method.name, {
      enumerable: true,
      value: (value: Scalar) => {
        try {
          change(method.change!(read(), value));
        } catch (e) {
          return (e as Error).message;
        }
      },
    });
  const name = object.name as "marshrutka" | "meeting";
  Object.assign(window, { [name]: api });
  return () => {
    if ((window[name] as unknown) === api) delete window[name];
  };
}
