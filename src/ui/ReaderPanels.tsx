import { Syntax } from "./Editor";
import { concepts } from "../content/chapters/kirill";
import { cards, isProgram } from "../content/chapters/programs";
import { kirill } from "../world/kirill";
import { membersOn } from "../world/types";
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
    <div className={s.contentsScroll}>
      <div className={s.contents}>
        {entry("cover")}
        {chapters.map((chapter) => (
          <section key={chapter.title}>
            <h3>{chapter.title}</h3>
            {chapter.pages.map(entry)}
          </section>
        ))}
      </div>
    </div>
  );
}

export function Glossary({ book, go }: Props) {
  const scene = book.kirill;
  // Перечитывание сцены не отнимает уже известных слов.
  const known =
    scene && book.done.includes("P01")
      ? 4
      : scene?.opened
        ? scene.dot
          ? 3
          : 1
        : 0;
  const terms = chapters
    .flatMap((chapter) => chapter.pages as Page[])
    .filter(isProgram)
    .flatMap((id) => {
      const read = book.done.includes(id)
        ? cards[id].length
        : (book.programs?.[id]?.seen ?? -1) + 1;
      return cards[id].slice(0, read).flatMap((card) => card.terms);
    });
  if (!book.glossary.length && !known && !terms.length)
    return <p>Здесь появятся команды, которые ты попробуешь</p>;
  return (
    <div className={s.glossary}>
      {(known > 0 || terms.length > 0) && (
        <dl>
          {[...concepts.slice(0, known), ...terms].map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      {known > 1 && (
        <p>
          {membersOn(kirill, "P01")
            .map((m) => m.name + (m.kind === "method" ? "()" : ""))
            .join(" · ")}
        </p>
      )}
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
  );
}
