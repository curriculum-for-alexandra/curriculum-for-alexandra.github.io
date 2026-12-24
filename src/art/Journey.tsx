import type { Page } from "../content/book";
import { plates } from "./plates";
import s from "../ui/Book.module.css";

export function Journey({
  stage,
  airport = false,
}: {
  stage: Page;
  airport?: boolean;
}) {
  const atGate = stage === "airport";
  const { src, alt, width, height } = atGate
    ? plates.airport
    : stage === "I03" && airport
      ? plates.sky
      : stage === "memory"
        ? plates.coffee
        : plates.road;
  return (
    <div className={s.plate}>
      <img {...{ src, alt, width, height }} />
      {atGate && (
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
