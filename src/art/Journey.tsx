import type { Page } from "../content/book";
import { plates } from "./plates";
import s from "../ui/Book.module.css";

export function Journey({
  stage,
  airport = false,
  status,
  broken = false,
  spells = false,
  shared = false,
}: {
  stage: Page;
  airport?: boolean;
  status?: string;
  broken?: boolean;
  /** Вторая страница CosmoScript. */
  spells?: boolean;
  shared?: boolean;
}) {
  const atGate = stage === "airport";
  const { src, alt, width, height } = atGate
    ? plates.airport
    : stage === "bench" || stage === "cosmo"
      ? plates[spells ? "spells" : stage]
      : stage === "I03" && airport
        ? plates.sky
        : stage === "memory"
          ? plates.coffee
          : stage === "V02"
            ? plates[shared ? "sharedMandarin" : "mandarin"]
            : stage === "V01"
              ? plates.monastery
              : plates.road;
  return (
    <div className={s.plate}>
      {status ? (
        <div className={s.terminal}>
          <img {...{ src, alt, width, height }} />
          <span aria-hidden="true">FlyOne</span>
        </div>
      ) : (
        <img {...{ src, alt, width, height }} />
      )}
      {status && (
        <table
          className={s.flightBoard}
          aria-label="Табло вылетов"
          data-broken={broken}
        >
          <thead>
            <tr>
              <th scope="col">Рейс</th>
              <th scope="col">Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Ереван - Тбилиси</td>
              <td aria-live="polite" aria-atomic="true">
                <span key={status} className={s.flightText}>
                  {status}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      )}
      {atGate && !status && (
        <label
          htmlFor="refresh-flight"
          className={s.board}
          style={{
            left: plates.airport.points.board[0] * 100 + "%",
            top: plates.airport.points.board[1] * 100 + "%",
          }}
        >
          FlyOne
          <br />
          Ереван → Тбилиси
          <br />
          <b>Рейс отменён</b>
        </label>
      )}
    </div>
  );
}
