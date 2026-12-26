import { remarks } from "../content/chapters/programs";
import type { Outcome } from "../world/program";
import s from "./Program.module.css";

/** Значения показаны без кавычек, как в настоящей консоли, но с типом. */
export function Output({ run, lesson }: { run?: Outcome; lesson: boolean }) {
  const lines = run?.events.flatMap((e) => (e.kind === "log" ? [e] : []));
  const spoke = run?.events.some((e) => e.kind === "say");
  return (
    <div aria-live="polite" className={s.output}>
      {!!lines?.length && (
        <ol aria-label="Вывод программы">
          {lines.map(({ values }, i) => (
            <li key={i}>
              <span>{values.map(String).join(" ")}</span>
              {values.length === 1 && <small>{typeof values[0]}</small>}
            </li>
          ))}
        </ol>
      )}
      {run &&
        !run.error &&
        !run.bus &&
        !run.meeting &&
        !lines?.length &&
        !spoke && <p>{remarks.silent}</p>}
      {lesson &&
        run?.remarks.map((remark) => <p key={remark}>{remarks[remark]}</p>)}
    </div>
  );
}
