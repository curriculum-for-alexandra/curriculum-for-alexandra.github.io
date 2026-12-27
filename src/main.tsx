import "./ui/motion.css";
import { smooth } from "./ui/motion";
import {
  useCallback,
  useReducer,
  useState,
  useLayoutEffect,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import { isOutside, pages, type Page } from "./content/book";
import { bookReducer, initial } from "./engine/bookReducer";
import { load, save } from "./storage/bookmark";
import { mandarins, plates } from "./art/plates";
import { preload } from "react-dom";
import { BackCover } from "./ui/BackCover";
import { Spread } from "./ui/Spread";
import s from "./ui/Book.module.css";

import { Contents, Glossary } from "./ui/ReaderPanels";
import { connect } from "./bridge/console";
const loaded = load();
type Panel = "Оглавление" | "Справочник" | "Стереть закладку";
function App() {
  const [book, send] = useReducer(bookReducer, loaded.state);
  const dispatch = useCallback((action: Parameters<typeof bookReducer>[1]) => {
    if (action.type === "skip" || action.type === "reread")
      smooth(() => send(action), action.type === "skip" ? "forward" : "page");
    else send(action);
  }, []);
  const [mode, setMode] = useState(loaded.mode);
  const [panel, show] = useState<Panel | null>(
    mode === "unknown" ? "Оглавление" : null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const page = book.page;
  if (page === "cover") {
    preload(plates.cover.src, { as: "image", fetchPriority: "high" });
    preload(plates.airport.src, { as: "image" });
  } else if (page === "airport") preload(plates.bench.src, { as: "image" });
  else if (page === "bench") preload(plates.cosmo.src, { as: "image" });
  else if (page === "cosmo") {
    preload(plates.spells.src, { as: "image" });
    preload(plates.road.src, { as: "image" });
  } else if (page === "P01") preload(mandarins.gift.src, { as: "image" });
  else if (page === "P02") preload(plates.mandarin.src, { as: "image" });
  else if (page === "V02") preload(plates.monastery.src, { as: "image" });
  else if (page === "V01") preload(plates.musicOn.src, { as: "image" });
  else if (page === "V03") preload(plates.goat.src, { as: "image" });
  else if (page === "V04") {
    preload(plates.tbilisi.src, { as: "image" });
    preload(plates.cover.src, { as: "image" });
  }
  useLayoutEffect(() => {
    if (isOutside(page)) return connect(page, () => {});
  }, [page]);
  const go = (page: Page) => {
    const direction =
      isOutside(book.page) || isOutside(page) || book.page === page
        ? "page"
        : pages[book.page].folio < pages[page].folio
          ? "forward"
          : "backward";
    smooth(() => {
      show(null);
      send({ type: "go", page });
    }, direction);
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
  const closePanel = () => smooth(() => show(null), "panel");
  const confirmReset = () => smooth(() => show("Стереть закладку"), "panel");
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
          <button onClick={confirmReset}>Начать заново</button>
        </div>
      )}
      {page === "cover" ? (
        <main
          className={s.cover}
          style={{ backgroundImage: "url(" + plates.cover.src + ")" }}
        >
          <div>
            <div className={s.chapter}>Книга первая</div>
            <h1 tabIndex={-1}>
              О роли парнокопытных
              <br /> в устройстве мироздания, <small>или</small>{" "}
              <small>Невероятные приключения госпожи</small> <span>Ес</span>
            </h1>
          </div>
          <div className={s.coverActions}>
            <button
              className={s.primary}
              onClick={() => go(book.resume ?? "airport")}
            >
              {book.resume ? "Продолжить чтение" : "Открыть книгу"}
            </button>
          </div>
        </main>
      ) : page === "farewell" ? (
        <BackCover go={go} contents={contents} />
      ) : (
        <Spread
          book={book}
          key={page}
          page={page}
          completed={book.done.some((x) => x === page)}
          go={go}
          dispatch={dispatch}
          contents={contents}
          glossary={() => show("Справочник")}
        />
      )}
      <dialog
        className={panel === "Оглавление" ? s.indexDialog : ""}
        ref={dialog}
        aria-label={panel ?? ""}
        onCancel={(e) => {
          e.preventDefault();
          closePanel();
        }}
      >
        <h2>{panel}</h2>
        {panel === "Оглавление" && (
          <>
            <Contents book={book} go={go} />
          </>
        )}
        {panel === "Справочник" && <Glossary book={book} go={go} />}
        {panel === "Стереть закладку" ? (
          <>
            <p>
              Удалить ответы, первую реплику и найденные секреты на этом
              устройстве?
            </p>
            <button onClick={closePanel}>Оставить</button>
            <button onClick={() => smooth(reset, "page")}>Стереть</button>
          </>
        ) : (
          <div className={s.dialogActions}>
            {panel === "Оглавление" && (
              <button onClick={confirmReset}>Стереть закладку</button>
            )}
            <button className={s.primary} onClick={closePanel}>
              Закрыть
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
