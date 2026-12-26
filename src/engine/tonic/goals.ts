import { inventory } from "../../content/chapters/tonic";
import { ExperimentError, run, type Step } from "./run";

function attempt(source: string, data?: Record<string, string[]>) {
  const steps: Step[] = [];
  let error: string | undefined;
  try {
    for (const step of run(source, {
      data,
      methods: data ? ["pushSlowly"] : [],
    }))
      steps.push(step);
  } catch (e) {
    error =
      e instanceof ExperimentError ? e.message : "Слишком сложная запись.";
  }
  return { steps, error };
}

/** T01: на столике остаётся введённый порядок, зачитывается любой. */
export function checkInventory(source: string) {
  const { steps, error } = attempt(source);
  const table = steps
    .flatMap((s) =>
      s.type === "bind" &&
      typeof s.value === "object" &&
      s.value.kind === "array"
        ? [s.value.items]
        : [],
    )
    .at(-1);
  const done =
    !error &&
    !!table &&
    JSON.stringify([...table].sort()) === JSON.stringify([...inventory].sort());
  return { table, done, error };
}

/** T02: два достижения копятся между отдельными запусками. */
export function checkIndexes(
  source: string,
  before = { length: false, flask: false },
) {
  const { steps, error } = attempt(source, { items: inventory });
  const goals = { ...before };
  let comment: string | undefined;
  for (const step of error ? [] : steps) {
    if (step.type === "value") {
      if (step.value === inventory.length && step.lengthRead)
        goals.length = true;
      if (step.value === undefined)
        comment =
          "Тоник внимательно посмотрел на место, где должен был находиться пятый предмет.\nТам ничего не было.\nЭто несколько осложняло задачу.";
    }
    if (step.type === "push") {
      if (step.index === 2 && step.value === inventory[2]) goals.flask = true;
      if (step.value === undefined)
        comment =
          "Столкнуть отсутствующий предмет не получилось даже у Тоника.";
    }
  }
  return {
    goals,
    done: goals.length && goals.flask,
    steps,
    comment,
    error,
  };
}
