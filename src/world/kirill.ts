// Единственный список того, что умеет объект kirill. Его читают
// автодополнение, разбор команд, консоль браузера и справочник.
import { speak } from "../content/chapters/programs";
import type { WorldMethod, WorldObject } from "./types";

export const character = { name: "Кирилл", age: 33 };

export type Reaction = {
  code: string;
  kind: "value" | "action" | "thought" | "speech";
  text: string;
  comment?: string;
  egg?: string;
};
export type KirillState = {
  opened: boolean;
  dot: boolean;
  standing: boolean;
  stoodOnce: boolean;
  satOnce: boolean;
  cycles: number;
  thinks: number;
  /** Кирилл уже удивился, что его то поднимают, то сажают. */
  puzzled?: boolean;
  looks: number;
  lookStreak: number;
  hungrySeen: boolean;
  draft?: string;
  demo: boolean;
  /** Сцену проходят заново: разворот снова ждёт первую реплику. */
  replay?: boolean;
  reaction?: Reaction;
};
export const freshKirill: KirillState = {
  opened: false,
  dot: false,
  standing: false,
  stoodOnce: false,
  satOnce: false,
  cycles: 0,
  thinks: 0,
  looks: 0,
  lookStreak: 0,
  hungrySeen: false,
  demo: false,
};

type Method = WorldMethod<KirillState>;
const method = (
  name: string,
  description: string,
  pages: Method["pages"] = ["P01"],
  parameters: Method["parameters"] = [],
): Method => ({
  name,
  description,
  pages,
  parameters,
  returns: "void",
});

export const kirill: WorldObject<KirillState> = {
  name: "kirill",
  properties: [
    {
      name: "name",
      description: "Имя",
      type: "string",
      pages: ["P01"],
      read: () => character.name,
    },
    {
      name: "age",
      description: "Возраст",
      type: "number",
      pages: ["P01"],
      read: () => character.age,
    },
    {
      name: "isStanding",
      description: "Стоит ли Кирилл",
      type: "boolean",
      pages: ["P01"],
      read: (state) => state.standing,
    },
    {
      name: "isHungry",
      description: "Голоден ли Кирилл",
      type: "boolean",
      pages: ["P01"],
      read: () => true,
    },
    {
      name: "canJuggle",
      description: "Умеет ли жонглировать",
      type: "boolean",
      pages: ["P02"],
      read: () => true,
    },
  ],
  methods: [
    method("standUp", "Встать"),
    method("sitDown", "Сесть"),
    method(
      "say",
      "Что-нибудь сказать",
      ["P01", "V04"],
      [{ name: "text", type: "string", description: "Что сказать" }],
    ),
    method("think", "Подумать"),
    method("lookAround", "Оглядеться"),
    method("startJuggle", "Начать жонглировать", ["P02"]),
    method("stopJuggle", "Прекратить жонглировать", ["P02"]),
    {
      ...method(
        "speak",
        "Сказать в выбранном стиле",
        ["V01"],
        [
          {
            name: "style",
            type: "string",
            insert: "expression",
            description: "Стиль речи",
          },
        ],
      ),
      perform: speak,
    },
    {
      ...method("listenToJazz", "Слушать джаз", ["I01", "I02"]),
      consoleOnly: ["I01"],
    },
  ],
};
