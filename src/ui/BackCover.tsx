import { plates } from "../art/plates";
import { pages, type Page } from "../content/book";
import b from "./Book.module.css";
import s from "./BackCover.module.css";

// Оборот собран из самой обложки: её верхняя половина и отражение.
export function BackCover({
  go,
  contents,
}: {
  go: (page: Page) => void;
  contents: () => void;
}) {
  const backgroundImage = "url(" + plates.cover.src + ")";
  return (
    <main className={b.cover + " " + s.back}>
      <div className={s.leather} style={{ backgroundImage }} />
      <div className={s.leather} style={{ backgroundImage }} />
      <div className={s.title}>
        <div className={b.chapter}>{pages.farewell.title}</div>
        <h1 tabIndex={-1}>Конец первой книги</h1>
        <p>Продолжение следует…</p>
      </div>
      <div className={s.actions}>
        <button className={b.primary} onClick={() => go(pages.farewell.next)}>
          Открыть следующую книгу
        </button>
        <button
          onClick={(e) => {
            e.currentTarget.focus();
            contents();
          }}
        >
          Оглавление
        </button>
        <button onClick={() => go("cover")}>Закончить чтение</button>
      </div>
    </main>
  );
}
