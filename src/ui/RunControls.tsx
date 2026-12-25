import { smooth } from "./motion";
import { useState } from "react";
import { tasks, type Exercise } from "../content/book";
import type { Result } from "../engine/exercises";
import s from "./Book.module.css";
type Controls = {
  nextStep?: boolean;
  disabled?: boolean;
  id: Exercise;
  result?: Result;
  run: () => void;
  skip: () => void;
  advance: () => void;
  preset: (solved: boolean) => void;
};
export function RunControls({
  nextStep,
  disabled,
  id,
  result,
  run,
  skip,
  advance,
  preset,
}: Controls) {
  const [hint, setHint] = useState(0);
  function apply(solved: boolean) {
    setHint(0);
    preset(solved);
  }
  return (
    <>
      <div>
        <button onClick={() => smooth(() => apply(false))}>
          Вернуть пример
        </button>
        {result && <button onClick={() => smooth(run)}>Ещё раз</button>}
      </div>
      <button
        disabled={disabled}
        className={s.primary}
        onClick={(e) => {
          if (e.detail < 2) {
            if (nextStep) smooth(advance);
            else if (result?.ok) advance();
            else smooth(run);
          }
        }}
      >
        {result?.ok || nextStep
          ? id === "V04"
            ? "Перевернуть страницу"
            : id === "C04"
              ? "Читать дальше"
              : "Продолжить"
          : result && id === "I02"
            ? "Попробовать ещё раз"
            : "Выполнить"}
      </button>
      <div className={s.secondary}>
        <button
          onClick={() =>
            smooth(() => (hint === 2 ? apply(true) : setHint(hint + 1)))
          }
        >
          {["Подсказка", "Ещё подсказка", "Показать решение"][hint]}
        </button>
        <span>·</span>
        <button onClick={skip}>Пропустить</button>
      </div>
      <div aria-live="polite">
        {hint > 0 && (
          <aside>
            {tasks[id].hints.slice(0, hint).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </aside>
        )}
      </div>
    </>
  );
}
