// Объект meeting: следующая встреча, которую планирует читательница.
import type { Scalar, WorldObject } from "./types";
import { logical } from "./values";

export type MeetingState = {
  city: string;
  daysUntil: number;
  isConfirmed: boolean;
  /** Последняя реплика Кирилла. */
  farewell: string;
  /** Подтверждённую договорённость показали через console.log(). */
  shown: boolean;
};
export const freshMeeting: MeetingState = {
  city: "",
  daysUntil: 0,
  isConfirmed: false,
  farewell: "",
  shown: false,
};

function setCity(state: MeetingState, value: Scalar): MeetingState {
  if (typeof value !== "string")
    throw new Error("Город — это строка. Заключи название в кавычки.");
  if (!value.trim()) throw new Error("Напиши между кавычками название города.");
  return { ...state, city: value };
}
function setDays(state: MeetingState, value: Scalar): MeetingState {
  if (typeof value === "string")
    throw new Error("Количество дней — это число. Запиши его без кавычек.");
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1)
    throw new Error("Количество дней — это целое число больше нуля.");
  return { ...state, daysUntil: value };
}
export function sayGoodbye(state: MeetingState, text: string): MeetingState {
  if (!text.trim())
    throw new Error(
      "Кирилл выразительно промолчал. Попробуй добавить текст между кавычками.",
    );
  return { ...state, farewell: text };
}
/** Засчитывается любой способ показать, что получилось после подтверждения. */
export function show(
  state: MeetingState,
  values: Scalar[],
  read: boolean,
): MeetingState {
  const known: Scalar[] = [state.city, state.daysUntil, true];
  return state.isConfirmed && (read || values.some((v) => known.includes(v)))
    ? { ...state, shown: true }
    : state;
}

const pages = ["V04"] as const;
export const meeting: WorldObject<MeetingState> = {
  name: "meeting",
  properties: [
    {
      name: "city",
      description: "Город встречи",
      type: "string",
      pages,
      read: (state) => state.city,
      write: setCity,
    },
    {
      name: "daysUntil",
      description: "Сколько дней осталось до встречи",
      type: "number",
      pages,
      read: (state) => state.daysUntil,
      write: setDays,
    },
    {
      name: "isConfirmed",
      description: "Подтверждена ли договорённость",
      type: "boolean",
      pages,
      read: (state) => state.isConfirmed,
      write: (state, value) => ({
        ...state,
        isConfirmed: logical("isConfirmed", value),
        shown: false,
      }),
    },
  ],
  methods: [],
};
/** «1 день», «2 дня», «5 дней». */
export function days(count: number) {
  const form = new Intl.PluralRules("ru").select(count);
  return count + (form === "one" ? " день" : form === "few" ? " дня" : " дней");
}
export function validMeeting(data: unknown): data is MeetingState {
  const state = data as MeetingState | null;
  return (
    !!state &&
    typeof state === "object" &&
    typeof state.city === "string" &&
    Number.isSafeInteger(state.daysUntil) &&
    state.daysUntil >= 0 &&
    typeof state.isConfirmed === "boolean" &&
    typeof state.farewell === "string" &&
    typeof state.shown === "boolean"
  );
}
