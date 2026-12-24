import { variableTasks, type VariableId } from "../content/chapters/variables";
import type { Result } from "../engine/exercises";
import s from "./Book.module.css";

export function VariableCode({
  id,
  choice,
  change,
  result,
}: {
  id: VariableId;
  choice: string;
  change: (choice: string) => void;
  result?: Result;
}) {
  const task = variableTasks[id];
  const width = Math.max(...task.options.map((o) => o.length)) + 3.5;
  return (
    <>
      {id === "V04" && (
        <>
          <div>const nickname = "Йес"</div>
          <div>let energy = 70</div>
        </>
      )}
      <div className={result ? s.active : ""}>
        {task.prefix}
        <span className={s.pick}>
          <select
            aria-label={task.label}
            value={choice}
            style={{ width: width + "ch" }}
            onChange={(e) => change(e.target.value)}
          >
            {task.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </span>
      </div>
      {id === "V02" && <div>typeof jugglingItems</div>}
    </>
  );
}
export function Types({ items }: { items: NonNullable<Result["items"]> }) {
  return (
    <div className={s.types}>
      {items === 3 && <code>typeof "3" → "string"</code>}
      <code>
        typeof {JSON.stringify(items)} → "{typeof items}"
      </code>
    </div>
  );
}
export function Ticket({ energy = 70 }: { energy?: number }) {
  return (
    <div className={s.passenger} aria-live="polite">
      <span>Сведения о пассажире</span>
      <strong>Йес</strong>{" "}
      <span>Энергия&#x3000;70{energy === 80 && <b> → 80</b>}</span>
      <div className={s.gauge}>
        <i style={{ width: energy + "%" }} />
      </div>
    </div>
  );
}
