import { loopScenes } from "../content/chapters/tonicLoops";
import type { TonicId } from "../content/chapters/tonic";
import type { Progress } from "../engine/tonic/progress";
import s from "./Tonic.module.css";
export const rules = {
  "Без условия": "for (const item of items) { tonic.pushSlowly(item) }",
  continue: loopScenes.T05.example,
  break: loopScenes.T06.example,
};
export function TonicLoop({
  id,
  p,
  step,
  reset,
  playing,
  extend,
  compare,
  predict,
}: {
  id: TonicId;
  p: Progress;
  step: () => void;
  reset: () => void;
  playing: boolean;
  extend: () => void;
  compare: (source: string) => void;
  predict: (v: string) => void;
}) {
  return (
    <>
      <div className={s.actions}>
        <button disabled={playing} onClick={step}>
          Следующий шаг
        </button>
        <button onClick={reset}>Начать сначала</button>
      </div>
      {id === "T03" && !p.second && p.fallen?.length === 4 && (
        <button onClick={extend}>Добавить ещё два предмета</button>
      )}
      {id === "T06" && (
        <>
          <label>
            Последнее кольцо{" "}
            <select
              aria-label="Прогноз"
              disabled={playing}
              value={p.prediction ?? ""}
              onChange={(e) => predict(e.target.value)}
            >
              <option value="">Выбери прогноз</option>
              <option>Упадёт</option>
              <option>Останется</option>
            </select>
          </label>
          {p.complete && (
            <div className={s.actions}>
              Сравни{" "}
              {Object.entries(rules).map(([label, src]) => (
                <button key={label} onClick={() => compare(src)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {id === "T07" && !p.second && p.firstFunction && (
        <button onClick={extend}>Второй опыт</button>
      )}
    </>
  );
}
