import type { Result } from "../engine/exercises";
import s from "./Book.module.css";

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
