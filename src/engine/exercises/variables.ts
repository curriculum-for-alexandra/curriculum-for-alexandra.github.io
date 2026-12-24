import {
  type VariableId,
  isOption,
  vocabulary,
} from "../../content/chapters/variables";
import type { Result } from "./index";

export function runVariable(id: VariableId, choice: string): Result {
  if (!isOption(id, choice)) throw new RangeError("Неизвестный вариант");
  const base = { choice, messages: [] };
  switch (id) {
    case "V01": {
      const mode =
        choice === '"kirill"'
          ? "kirill"
          : choice === '"academic"'
            ? "academic"
            : "ordinary";
      const ok = mode === "kirill";
      return {
        ...base,
        ok,
        speech: vocabulary[mode],
        messages: ok
          ? [
              "— Вот сейчас, например, я одновременно слушаю тебя и хочу выйти посмотреть храм.",
            ]
          : [],
      };
    }
    case "V02": {
      const items = choice === '"3"' ? "3" : choice === "2" ? 2 : 3;
      return {
        ...base,
        ok: items === 3,
        items,
        messages: [
          typeof items === "string"
            ? "Пока на бумаге только надпись. Для повтора книга ждёт число"
            : items === 2
              ? "Число есть. Одного участника представления ещё не хватает"
              : "Состав восстановлен",
        ],
      };
    }
    case "V03": {
      const talking = choice === "true";
      return {
        ...base,
        ok: !talking,
        speech: talking
          ? "…свет ведёт себя весьма непоследовательно"
          : undefined,
        messages: talking
          ? []
          : ["Саша взяла свою половину и пока не стала возвращать звук."],
      };
    }
    case "V04": {
      const ok = choice === "energy = 80";
      return {
        ...base,
        ok,
        energy: ok ? 80 : 70,
        messages: ok
          ? []
          : [
              "TypeError. Имя nickname объявлено через const. В этой записи ему нельзя присвоить новое значение",
            ],
      };
    }
  }
}
