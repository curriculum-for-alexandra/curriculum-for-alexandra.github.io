import sitting from "./plates/kirillsitting.webp";
import upright from "./plates/kirillstanding.webp";
import s from "../ui/FirstWord.module.css";

export function KirillFigure({ standing }: { standing: boolean }) {
  return (
    <div
      className={s.figure}
      role="img"
      aria-label={standing ? "Кирилл стоит" : "Кирилл сидит"}
    >
      <img src={sitting} width="883" height="883" alt="" />
      <img
        className={s.pose}
        src={upright}
        width="883"
        height="883"
        alt=""
        data-standing={standing}
      />
    </div>
  );
}
