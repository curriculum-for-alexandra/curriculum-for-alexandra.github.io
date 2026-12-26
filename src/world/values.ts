import type { Scalar } from "./types";

/** Проверяет значение логического свойства и объясняет ошибку. */
export function logical(name: string, value: Scalar): boolean {
  if (typeof value === "string" && /^(true|false)$/.test(value))
    throw new Error(
      JSON.stringify(value) +
        " в кавычках — это строка. Логическое значение пишут без них: " +
        value +
        ".",
    );
  if (typeof value !== "boolean")
    throw new Error("Свойство " + name + " принимает только true или false.");
  return value;
}
