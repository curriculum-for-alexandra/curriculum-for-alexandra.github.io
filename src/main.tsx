import { useReducer, useState, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { type Page } from "./content/book";
import { conversation } from "./content/chapters/prologue";
import { bookReducer, initial } from "./engine/bookReducer";
import { load, save } from "./storage/bookmark";
import { plates } from "./art/plates";
import { preload } from "react-dom";
import { Spread } from "./ui/Spread";
import s from "./ui/Book.module.css";

import { Contents, Glossary } from "./ui/ReaderPanels";
import { connect } from "./bridge/console";
import { isVariable } from "./content/chapters/variables";
const loaded = load();
type Panel = "Оглавление" | "Справочник" | "В салоне" | "Стереть закладку";
function App() {
  const [book, dispatch] = useReducer(bookReducer, loaded.state);
  const [mode, setMode] = useState(loaded.mode);
  const [panel, show] = useState<Panel | null>(
    mode === "unknown" ? "Оглавление" : null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const page = book.page;
  if (page === "cover") {
    preload(plates.cover.src, { as: "image", fetchPriority: "high" });
    preload(plates.airport.src, { as: "image" });
  }
  useLayoutEffect(() => {
    if (page === "cover") return connect(page, () => {});
  }, [page]);
  const go = (page: Page) => {
    show(null);
    dispatch({ type: "go", page });
  };
  useLayoutEffect(() => {
    if (
      book !== loaded.state &&
      mode !== "memory" &&
      mode !== "corrupt" &&
      !save(book)
    )
      setMode("memory");
  }, [book, mode]);
  useLayoutEffect(() => {
    dialog.current?.close();
    document.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [page]);
  useLayoutEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  function reset() {
    setMode(save(initial) ? "saved" : "memory");
    dispatch({ type: "reset" });
    show(null);
  }
  const contents = () => show("Оглавление");
  return (
    <>
      {mode === "memory" && (
        <div role="status">
          В этой вкладке можно читать дальше. После закрытия закладка потеряется
        </div>
      )}
      {mode === "corrupt" && (
        <div role="status">
          Закладку не удалось прочитать. Изменения останутся в этой вкладке.{" "}
          <button onClick={() => show("Стереть закладку")}>
            Начать заново
          </button>
        </div>
      )}
      {page === "cover" ? (
        <main
          className={s.cover}
          style={{ backgroundImage: "url(" + plates.cover.src + ")" }}
        >
          <div>
            <button
              onClick={(e) => {
                e.currentTarget.focus();
                contents();
              }}
            >
              Оглавление
            </button>
            <div className={s.chapter}>Книга первая</div>
            <h1 tabIndex={-1}>
              <span>Йес</span> и некоторые особенности
              <br /> устройства мироздания
            </h1>
            <div className={s.dedication}>
              Для Саши.
              <br />
              На случай, если тебе когда-нибудь захочется ещё раз проехать со
              мной из Еревана в Тбилиси.
            </div>
          </div>
          <div className={s.coverActions}>
            {book.resume && (
              <button className={s.primary} onClick={() => go(book.resume!)}>
                Продолжить чтение
              </button>
            )}
            <button
              className={book.resume ? "" : s.primary}
              onClick={() => go("airport")}
            >
              Открыть книгу
            </button>
          </div>
        </main>
      ) : (
        <Spread
          book={book}
          key={page}
          page={page}
          ticket={book.ticketLine}
          saved={isVariable(page) ? book.answers?.[page] : undefined}
          completed={book.done.some((x) => x === page)}
          go={go}
          dispatch={dispatch}
          contents={contents}
          glossary={() => show("Справочник")}
          listen={() => show("В салоне")}
        />
      )}
      <dialog
        className={panel === "Оглавление" ? s.indexDialog : ""}
        ref={dialog}
        aria-label={panel ?? ""}
        onCancel={() => show(null)}
      >
        <h2>{panel}</h2>
        {panel === "Оглавление" && (
          <>
            <Contents book={book} go={go} />
          </>
        )}
        {panel === "Справочник" && <Glossary book={book} go={go} />}
        {panel === "В салоне" &&
          conversation.map((line) => <p key={line}>{line}</p>)}
        {panel === "Стереть закладку" ? (
          <>
            <p>
              Удалить ответы, первую реплику и найденные секреты на этом
              устройстве?
            </p>
            <button onClick={() => show(null)}>Оставить</button>
            <button onClick={reset}>Стереть</button>
          </>
        ) : (
          <div className={s.dialogActions}>
            {panel === "Оглавление" && (
              <button onClick={() => show("Стереть закладку")}>
                Стереть закладку
              </button>
            )}
            <button className={s.primary} onClick={() => show(null)}>
              {panel === "В салоне" ? "Вернуться в салон" : "Закрыть"}
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
