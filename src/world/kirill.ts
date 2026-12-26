// Единственный список того, что умеет объект kirill. Его читают
// автодополнение, разбор команд, консоль браузера и справочник.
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
  looks: number;
  lookStreak: number;
  hungrySeen: boolean;
  draft?: string;
  demo: boolean;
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

const method = (
  name: string,
  description: string,
  pages: WorldMethod["pages"] = ["P01"],
  parameters: WorldMethod["parameters"] = [],
): WorldMethod => ({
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
  ],
  methods: [
    method("standUp", "Встать"),
    method("sitDown", "Сесть"),
    method(
      "say",
      "Что-нибудь сказать",
      ["P01"],
      [{ name: "text", type: "string", description: "Что сказать" }],
    ),
    method("think", "Подумать"),
    method("lookAround", "Оглядеться"),
    method("juggle", "Жонглировать", ["P02"]),
    method("stop", "Остановиться", ["P02"]),
    {
      ...method("listenToJazz", "Слушать джаз", ["I01", "I02"]),
      consoleOnly: ["I01"],
    },
  ],
};
