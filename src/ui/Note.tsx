import { useState } from "react";
import s from "./Note.module.css";
import { Rule } from "./Elements";

export function Note() {
  const [pull, setPull] = useState(0);
  return (
    <>
      <Rule />
      <p>Из-под обложки выглядывала узкая красная полоска бумаги.</p>
      <p>На ней карандашом было выведено:</p>
      <button
        key={pull}
        className={s.note}
        data-pulled={pull > 0}
        onClick={() => setPull(pull + 1)}
      >
        «Я всегда на нужной странице».
      </button>
      <Rule />
    </>
  );
}
