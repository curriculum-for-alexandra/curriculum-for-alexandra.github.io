import { calculateWater, isSaucerEmpty, eatShu, type Operator } from "./coffee";
import type { Result } from "./index";
export const choices = [
  "Саша читает",
  "Кирилл слушает джаз",
  "Кирилл каламбурит",
];
export const evenings = [
  [true, true],
  [false, true],
  [false, false],
  [true, false],
] as const;
export const limits = {
  C01: [18, 15],
  C02: [2, 1, 0],
  C03: [0, 1, 2],
  I02: [0, 1, 2, 3],
  brewed: [0, 1],
  C04: [0, 1],
};
export type Steps = Partial<Record<keyof typeof limits, number>>;
export type Outcome = Result & {
  steps?: Steps;
  water?: number;
  branch?: number;
};
export function brew(mass: number, op: Operator): Outcome {
  const water = calculateWater(mass, 16, op);
  const ok = op === "*" && mass === 15;
  return {
    water,
    ok,
    steps: op === "*" ? { C01: 15, brewed: Number(ok) } : undefined,
    messages: [
      op === "+"
        ? "Ты прибавила 16 один раз. А сколько раз нужно взять по 16?"
        : op === "-"
          ? "Вычитание показало разность. Нам нужна вода для каждой порции"
          : ok
            ? "Две чашки готовы."
            : "— А теперь маленькую чашку.",
    ],
  };
}
export function share(count: number): Outcome {
  const left = eatShu(count);
  return {
    ok: left === 0,
    steps: { C02: left },
    messages: [
      count === 0
        ? "Третье придётся заказать"
        : left
          ? "Теперь его очередь"
          : "На тарелке ничего. На лицах — совсем другое дело",
    ],
  };
}
export function predict(step: number, value: string): Outcome {
  const n = step === 0 ? 1 : 0;
  const hit = String(isSaucerEmpty(n)) === value;
  return {
    ok: hit && n === 0,
    steps: hit ? { C03: n ? 1 : 2 } : undefined,
    messages: [
      n ? "1 не равно 0" : "0 равно 0",
      hit ? "Количество не изменилось." : "Попробуй ещё раз.",
    ],
  };
}
export function evening(step: number, value: string): Outcome {
  const [book, music] = evenings[step];
  const branch = book ? 0 : music ? 1 : 2;
  const hit = value === choices[branch];
  return {
    ok: hit && step >= 2,
    steps: hit ? { I02: Math.min(step + 1, 3) } : undefined,
    branch,
    messages: [
      branch === 0
        ? "Саша читает. До музыки проверка даже не дошла"
        : branch === 1
          ? "Кирилл слушает джаз и отбивает такт пальцем по чашке."
          : "— Придётся импровизировать.\n— Вот тебе и джаз.",
      ...(hit ? [] : ["Попробуй ещё раз."]),
    ],
  };
}
