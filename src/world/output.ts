import type { WorldObject } from "./types";

export const output: WorldObject<null> = {
  name: "console",
  properties: [],
  methods: [
    {
      name: "log",
      description: "Показать значение",
      returns: "void",
      pages: ["V01", "V02", "V03", "V04"],
      parameters: [
        {
          name: "value",
          type: "string",
          insert: "expression",
          description: "Что показать",
        },
      ],
    },
  ],
};
