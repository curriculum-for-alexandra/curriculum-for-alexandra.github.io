// Один механизм для автозапуска и кнопки «Следующий шаг».
// Пауза — это когда интерфейс перестаёт вызывать next().
import { ExperimentError, run, type Step, type World } from "./run";

export type Frame = {
  moving?: boolean;
  line?: number;
  index?: number;
  parameter?: string;
  current?: string;
  message?: string;
  /** Позиции упавших предметов: сам массив не меняется. */
  fallen: number[];
  variables: Record<string, string>;
  cat: "idle" | "push" | "innocent" | "look";
  jump?: "continue" | "break";
  finished: boolean;
  error?: string;
};

export const start: Frame = {
  fallen: [],
  variables: {},
  cat: "idle",
  finished: false,
};

const text = (value: unknown) =>
  typeof value === "object" && value && "items" in value
    ? (value.items as string[]).join(", ")
    : typeof value === "object"
      ? "alexandra"
      : String(value);

export function apply(frame: Frame, step: Step, table: string[]): Frame {
  const next: Frame = {
    ...frame,
    line: step.line,
    jump: undefined,
    moving: step.type === "push",
  };
  switch (step.type) {
    case "value":
      next.index = step.index;
      next.message = JSON.stringify(step.value) ?? "undefined";
      break;
    case "bind":
      if (step.parameter) next.parameter = step.name + " = " + text(step.value);
      if (step.index !== undefined) {
        next.index = step.index;
        next.current = step.name + " = " + JSON.stringify(step.value);
        next.cat = "idle";
      }
      next.variables = { ...frame.variables, [step.name]: text(step.value) };
      break;
    case "push": {
      // Без индекса падает первый ещё стоящий предмет с этим названием.
      const at =
        step.index ??
        table.findIndex(
          (item, i) => item === step.value && !frame.fallen.includes(i),
        );
      if (
        step.value !== undefined &&
        at >= 0 &&
        table[at] === step.value &&
        !frame.fallen.includes(at)
      )
        next.fallen = [...frame.fallen, at];
      next.index = at;
      if (step.value === undefined)
        next.message = "Здесь нет предмета, который можно столкнуть.";
      next.cat = "push";
      break;
    }
    case "innocent":
    case "look":
      next.cat = step.type;
      break;
    case "continue":
    case "break":
      next.jump = step.type;
  }
  return next;
}

/** Новый вызов начинает опыт с целого столика. */
export function playback(source: string, table: string[], world: World) {
  const steps = run(source, world);
  let frame = start;
  return function next(): Frame {
    if (frame.finished) return frame;
    try {
      const result = steps.next();
      frame = result.done
        ? { ...frame, finished: true, line: undefined }
        : apply(frame, result.value, table);
    } catch (error) {
      if (!(error instanceof ExperimentError))
        return (frame = {
          ...frame,
          finished: true,
          error: "Слишком сложная запись.",
        });
      frame = { ...frame, finished: true, error: error.message };
    }
    return frame;
  };
}
