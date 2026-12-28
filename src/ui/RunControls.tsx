import { smooth } from "./motion";
import { useState } from "react";
import { inFirstBook, tasks, type Exercise } from "../content/book";
import type { Result } from "../engine/exercises";
import { Rich } from "./Elements";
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
  /** Подпись кнопки, которая возвращает исходное состояние. */
  restart?: string;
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
  restart = inFirstBook(id) ? "Начать сначала" : "Вернуть пример",
}: Controls) {
  const [hint, setHint] = useState(0);
  const { hints } = tasks[id];
  // Длинный ряд подсказок не помещается на странице: оставляем последнюю.
  const first = hints.length > 2 ? Math.max(0, hint - 1) : 0;
  // В первой книге после решения остаётся только идти дальше.
  const settled = inFirstBook(id) && !!result?.ok;
  function apply(solved: boolean) {
    setHint(0);
    preset(solved);
  }
  return (
    <>
      <div>
        <button onClick={() => smooth(() => apply(false))}>{restart}</button>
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
            ? "Закрыть книгу"
            : id === "C04"
              ? "Читать дальше"
              : "Продолжить"
          : result && id === "I02"
            ? "Попробовать ещё раз"
            : "Выполнить"}
      </button>
      {!settled && (
        <>
          <div className={s.secondary}>
            <button
              onClick={() =>
                smooth(() =>
                  hint === hints.length
                    ? apply(true)
                    : setHint((shown) => Math.min(shown + 1, hints.length)),
                )
              }
            >
              {hint === 0
                ? "Подсказка"
                : hint < hints.length
                  ? "Ещё подсказка"
                  : "Показать решение"}
            </button>
            <span>·</span>
            <button onClick={skip}>Пропустить</button>
          </div>
          <div aria-live="polite">
            {hint > 0 && (
              <aside>
                {hints.slice(first, hint).map((line) => (
                  <p key={line}>
                    <Rich text={line} />
                  </p>
                ))}
              </aside>
            )}
          </div>
        </>
      )}
    </>
  );
}
