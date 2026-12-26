import { useState } from "react";
import s from "./Note.module.css";
import { Rule } from "./Elements";

export function Note() {
  const [pull, setPull] = useState(0);
  return (
    <>
      <Rule />
      <p>Из-под обложки выглядывала узкая алая лента с раздвоенным концом.</p>
      <p>На ленте золотой нитью было вышито:</p>
      <button
        key={pull}
        className={s.note}
        data-pulled={pull > 0}
        onClick={() => setPull(pull + 1)}
      >
        <span>«Я всегда на нужной странице».</span>
      </button>
      <Rule />
    </>
  );
}
