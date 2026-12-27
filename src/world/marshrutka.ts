// Объект marshrutka. Редактор, консоль браузера и рисунок смотрят
// на одно состояние, поэтому оба способа управления всегда согласованы.
import type { Scalar, WorldObject } from "./types";
import { logical } from "./values";

export type BusState = {
  isMusicOn: boolean;
  volume: number;
  /** Тишину проверили: isMusicOn прочитали уже после выключения. */
  checked: boolean;
};
export const freshBus: BusState = {
  isMusicOn: true,
  volume: 100,
  checked: false,
};

function setMusic(state: BusState, value: Scalar): BusState {
  return { ...state, isMusicOn: logical("isMusicOn", value), checked: false };
}
function setVolume(state: BusState, value: Scalar): BusState {
  if (typeof value === "string")
    throw new Error("Громкость — это число. Запиши его без кавычек.");
  if (typeof value !== "number" || !(value >= 0 && value <= 100))
    throw new Error("Громкость — это число от 0 до 100.");
  return { ...state, volume: value };
}

const pages = ["V03"] as const;
export const marshrutka: WorldObject<BusState> = {
  name: "marshrutka",
  properties: [
    {
      name: "from",
      description: "Город отправления",
      type: "string",
      pages,
      read: () => "Yerevan",
    },
    {
      name: "to",
      description: "Город назначения",
      type: "string",
      pages,
      read: () => "Tbilisi",
    },
    {
      name: "isMusicOn",
      description: "Включена ли музыка",
      type: "boolean",
      pages,
      read: (state) => state.isMusicOn,
      write: setMusic,
      observe: (state) =>
        state.isMusicOn ? state : { ...state, checked: true },
    },
    {
      name: "volume",
      description: "Громкость музыки",
      type: "number",
      pages,
      read: (state) => state.volume,
      write: setVolume,
    },
  ],
  methods: [
    {
      name: "turnOnTheMusic",
      description: "Включить музыку",
      pages,
      parameters: [],
      returns: "void",
      change: (state) => setMusic(state, true),
    },
    {
      name: "turnOffTheMusic",
      description: "Выключить музыку",
      pages,
      parameters: [],
      returns: "void",
      change: (state) => setMusic(state, false),
    },
    {
      name: "setVolume",
      description: "Установить громкость от 0 до 100",
      pages,
      parameters: [
        {
          name: "value",
          type: "number",
          insert: "expression",
          description: "Громкость",
        },
      ],
      returns: "void",
      change: (state, value) => setVolume(state, value!),
    },
  ],
};
export const driverSings = (state: BusState) =>
  state.isMusicOn && state.volume < freshBus.volume;
export const audible = (state: BusState) => state.isMusicOn && state.volume > 0;
export const describeMusic = (state: BusState) =>
  (state.isMusicOn ? "Музыка включена" : "Музыка выключена") +
  ", громкость " +
  state.volume +
  ".";
export function validBus(data: unknown): data is BusState {
  const state = data as BusState | null;
  return (
    !!state &&
    typeof state === "object" &&
    typeof state.isMusicOn === "boolean" &&
    typeof state.checked === "boolean" &&
    typeof state.volume === "number" &&
    state.volume >= 0 &&
    state.volume <= 100
  );
}
