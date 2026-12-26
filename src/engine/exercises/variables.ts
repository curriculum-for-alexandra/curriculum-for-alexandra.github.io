import { type VariableId, isOption } from "../../content/chapters/variables";
import type { Result } from "./index";

export function runVariable(id: VariableId, choice: string): Result {
  if (!isOption(id, choice)) throw new RangeError("Неизвестный вариант");
  const ok = choice === "energy = 80";
  return {
    choice,
    ok,
    energy: ok ? 80 : 70,
    messages: ok
      ? []
      : [
          "TypeError. Имя nickname объявлено через const. В этой записи ему нельзя присвоить новое значение",
        ],
  };
}
