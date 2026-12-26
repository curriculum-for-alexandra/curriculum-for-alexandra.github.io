import type { Entry, Environment } from "./scene";
import { tonicIds, type TonicId } from "../content/chapters/tonic";
import { membersOn, type WorldObject } from "./types";
export const arrayEntry = (name: string): Entry => ({
  name,
  description: "Массив предметов",
  kind: "variable",
  members: [
    {
      kind: "property",
      name: "length",
      type: "number",
      description: "Количество элементов",
    },
  ],
});
export const functionEntry = (name: string): Entry => ({
  name,
  kind: "function",
  description: "Провести опыт с набором",
  parameters: [
    {
      name: "items",
      type: "array",
      insert: "expression",
      description: "Набор предметов",
    },
  ],
});
const cat: WorldObject<null> = {
  name: "tonic",
  properties: [],
  methods: [
    {
      name: "pushSlowly",
      description: "Медленно столкнуть предмет",
      returns: "void",
      pages: tonicIds.slice(1),
      parameters: [
        {
          name: "item",
          type: "string",
          insert: "expression",
          description: "Предмет",
        },
      ],
    },
    {
      name: "lookInnocent",
      description: "Принять невинный вид",
      returns: "void",
      pages: tonicIds.slice(2),
      parameters: [],
    },
    {
      name: "lookAt",
      description: "Посмотреть на Сашу",
      returns: "void",
      pages: ["T04"],
      parameters: [
        {
          name: "who",
          type: "object",
          insert: { reference: "alexandra" },
          description: "На кого посмотреть",
        },
      ],
    },
  ],
};
export function tonicScene(page: TonicId, experiment = false): Environment {
  const names = new Map<string, Entry>();
  if (page !== "T01" || experiment) names.set("items", arrayEntry("items"));
  if (page === "T07") names.set("otherItems", arrayEntry("otherItems"));
  const members = membersOn(cat, page);
  if (members.length)
    names.set("tonic", {
      name: "tonic",
      kind: "object",
      description: "Кот на столике",
      members,
    });
  if (page === "T04")
    names.set("alexandra", {
      name: "alexandra",
      kind: "object",
      description: "Александра",
      members: [
        {
          name: "isWatching",
          description: "Наблюдает ли Саша",
          type: "boolean",
          kind: "property",
        },
      ],
    });
  return { names, page, experiment };
}
