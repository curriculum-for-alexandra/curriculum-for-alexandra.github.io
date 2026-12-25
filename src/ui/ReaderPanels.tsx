import { Syntax } from "./Editor";
import { chapters, pages, tasks, type Page } from "../content/book";
import type { Bookmark } from "../engine/bookReducer";
import s from "./Book.module.css";
type Props = { book: Bookmark; go: (page: Page) => void };

export function Contents({ book, go }: Props) {
  function entry(id: Page) {
    const here = book.page === id;
    const status = here
      ? "◆ Здесь"
      : book.skipped.some((key) => key === id)
        ? "Пропущено"
        : book.done.some((key) => key === id)
          ? "Пройдено"
          : "";
    return (
      <button
        key={id}
        aria-current={here ? "page" : undefined}
        className={s.entry}
        onClick={() => go(id)}
      >
        <span>{id === "cover" ? "Обложка" : pages[id].title}</span>
        <small>{status}</small>
      </button>
    );
  }
  return (
    <div className={s.contents}>
      {entry("cover")}
      {chapters.map((chapter) => (
        <section key={chapter.title}>
          <h3>{chapter.title}</h3>
          {chapter.pages.map(entry)}
        </section>
      ))}
    </div>
  );
}

export function Glossary({ book, go }: Props) {
  return book.glossary.length ? (
    <div className={s.glossary}>
      {book.glossary.map((id) => (
        <section key={id}>
          <button onClick={() => go(id)}>{pages[id].title}&#x3000;›</button>
          <pre>
            <Syntax text={tasks[id].example} />
          </pre>
          <p>{tasks[id].note}</p>
        </section>
      ))}
    </div>
  ) : (
    <p>Здесь появятся команды, которые ты попробуешь</p>
  );
}
