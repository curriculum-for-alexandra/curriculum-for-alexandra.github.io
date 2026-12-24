import type { Page } from "../content/book";

export type Gesture =
  { kind: "say"; text: string } | { kind: "juggle" | "stop" | "jazz" };
declare global {
  interface Window {
    kirill?: ReturnType<typeof character>;
  }
}
function character(page: Page, send: (action: Gesture) => void) {
  function hands(kind: "juggle" | "stop") {
    if (page !== "P02") return "Открой «На три счёта» в прологе.";
    send({ kind });
  }
  return {
    say(text: string) {
      if (page !== "P01") return "Открой «Право первого слова» в прологе.";
      if (typeof text !== "string") return "Передай Кириллу текст в кавычках.";
      send({ kind: "say", text });
    },
    juggle: () => hands("juggle"),
    stop: () => hands("stop"),
    listenToJazz() {
      if (page !== "I01" && page !== "I02")
        return "Открой «Вопрос о тождестве» в главе III.";
      send({ kind: "jazz" });
    },
  };
}
export function connect(page: Page, send: (action: Gesture) => void) {
  const api = character(page, send);
  window.kirill = api;
  return () => {
    if (window.kirill === api) delete window.kirill;
  };
}
