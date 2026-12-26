import { LessonEditor } from "./LessonEditor";
import { Sheets } from "./Sheets";
import { useSpreadFit } from "./fit";
import { smooth } from "./motion";
import { connect, type Gesture } from "../bridge/console";
import { isVariable, variableTasks } from "../content/chapters/variables";
import { runVariable } from "../engine/exercises/variables";
import { Syntax } from "./Editor";
import { FirstWord } from "./FirstWord";
import { Juggling } from "./Juggling";
import { Note } from "./Note";
import { ProgramSpread } from "./ProgramSpread";
import { isProgram } from "../content/chapters/programs";
import { TonicSpread } from "./TonicSpread";
import { isTonicPage } from "../content/chapters/tonic";
import { catCode, variableCode, inspect } from "../engine/code";
import { Ticket } from "./Variables";
import { RunControls } from "./RunControls";
import { useState, useLayoutEffect, useEffect, type Dispatch } from "react";
import {
  tasks,
  stories,
  pages,
  chapters,
  type Page,
  type Exercise,
} from "../content/book";
import {
  route,
  flightStatuses,
  spellsStory,
} from "../content/chapters/prologue";
import type { bookReducer } from "../engine/bookReducer";
import { greet, cats, type Cat, type Result } from "../engine/exercises";
import { Journey } from "../art/Journey";
import { Room, Rule, Paragraphs } from "./Elements";
import { LaterPages } from "./LaterPages";
import { isLater } from "../content/chapters/finale";
import type { Bookmark } from "../engine/bookReducer";
import s from "./Book.module.css";

interface Props {
  book: Bookmark;
  page: Exclude<Page, "cover">;
  saved?: string;
  completed: boolean;
  go: (id: Page) => void;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  contents: () => void;
  glossary: () => void;
}
export function Spread({
  book,
  page,
  saved,
  completed,
  go,
  dispatch,
  contents,
  glossary,
}: Props) {
  const { title, next, folio } = pages[page];
  const variable = isVariable(page) ? page : null;
  const id: Exercise | null = page === "I01" ? page : variable;
  const [gesture, setGesture] = useState<Gesture>();
  const [error, setError] = useState("");
  function example(solved: boolean) {
    if (variable) {
      const task = variableTasks[variable];
      return variableCode(variable, solved ? task.solution : task.options[0]);
    }
    return solved ? tasks.I01.example : catCode("Тоник", "Джин");
  }
  const [code, setCode] = useState(() =>
    variable && saved ? variableCode(variable, saved) : example(completed),
  );
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<Result | undefined>(() => {
    if (variable && saved) return runVariable(variable, saved);
    if (!completed) return;
    if (page === "I01") return greet([...cats]);
  });
  const currentResult = dirty ? undefined : result;
  const [playing, play] = useState(false);

  const isRoom = page === "I01" || page === "letter";
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => smooth(() => play(false)), 850);
    return () => clearTimeout(timer);
  }, [playing]);
  useLayoutEffect(() => {
    // Эти развороты подключают консоль сами: им нужно состояние своей сцены.
    if (page === "P01" || page === "P02" || isProgram(page)) return;
    return connect(page, (action) => {
      if (action.kind === "say") return;
      play(false);
      setGesture(action);
    });
  }, [page]);
  function edit(text: string) {
    setCode(text);
    setDirty(true);
    setError("");
    setGesture(undefined);
    play(false);
    if (!variable) setResult(undefined);
  }
  function preset(solved: boolean) {
    edit(example(solved));
    setResult(undefined);
  }
  function run() {
    if (!id || playing) return;
    const check = inspect(code);
    if ("error" in check) return setError(check.error);
    let value: Result;
    if (variable) {
      const option = variableTasks[variable].options.find((v) =>
        check.matches(variableCode(variable, v)),
      );
      if (!option)
        return setError(
          "Проверь имя переменной и значение. Здесь подойдут " +
            variableTasks[variable].options.join(" или ") +
            ".",
        );
      value = runVariable(variable, option);
    } else {
      const names: Cat[] = [];
      for (const first of cats)
        for (const second of cats)
          if (check.matches(catCode(first, second))) names.push(first, second);
      if (!names.length)
        return setError(
          "Сохрани условие и оба приветствия. Проверь имена Джин и Тоник.",
        );
      value = greet(names);
    }
    setGesture(undefined);
    setError("");
    setDirty(false);
    dispatch({ type: "run", id, result: value });
    setResult(value);
    play(
      id === "I01" && !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }
  const advance = () => go(next);
  const update = book.flightUpdate ?? 0;
  const finalNotice = update === flightStatuses.length - 1;
  const paper = useSpreadFit();
  const heading = (
    <header>
      <div className={s.flower} />
      <div className={s.chapter} data-variable={!!variable || isProgram(page)}>
        {chapters
          .find((c) => (c.pages as Page[]).includes(page))
          ?.title.replace(" · ", "　•　") ?? "Эпилог"}
      </div>
      <h1 tabIndex={-1}>{title}</h1>
      {page === "airport" && (
        <>
          <Rule />
          <p>
            Некоторые особенности
            <br /> гражданской авиации
          </p>
          <div className={s.fruit} />
        </>
      )}
    </header>
  );
  return (
    <div className={s.frame}>
      <main
        ref={paper}
        className={s.book}
        data-folio={folio}
        data-tonic={isTonicPage(page) || undefined}
        data-cosmo={page === "cosmo"}
        data-airport={page === "airport"}
      >
        <div className={s.spine} />

        <nav>
          <button
            onClick={(e) => {
              e.currentTarget.focus();
              contents();
            }}
          >
            ‹&#x3000;Оглавление
          </button>
          <button
            onClick={(e) => {
              e.currentTarget.focus();
              glossary();
            }}
          >
            Справочник&#x3000;›
          </button>
        </nav>
        {isTonicPage(page) ? (
          <TonicSpread
            key={page}
            heading={heading}
            id={page}
            book={book}
            dispatch={dispatch}
            go={go}
          />
        ) : page === "P01" ? (
          <FirstWord
            heading={heading}
            book={book}
            dispatch={dispatch}
            go={go}
          />
        ) : isProgram(page) ? (
          <ProgramSpread
            key={page}
            id={page}
            heading={heading}
            book={book}
            dispatch={dispatch}
            go={go}
          />
        ) : page === "P02" ? (
          <Juggling
            heading={heading}
            completed={completed}
            dispatch={dispatch}
            go={go}
          />
        ) : isLater(page) ? (
          <LaterPages
            heading={heading}
            book={book}
            id={page}
            dispatch={dispatch}
            go={go}
            jazz={gesture?.kind === "jazz"}
          />
        ) : (
          <Sheets heading={heading} airport={page === "airport"}>
            <article>
              {isRoom ? (
                <Room
                  labels={page === "I01"}
                  finds={{
                    secrets: book.secrets,
                    discover: (id) => dispatch({ type: "discover", id }),
                  }}
                />
              ) : (
                <div className={s.scene}>
                  <Journey
                    stage={page}
                    status={
                      page === "airport" ? flightStatuses[update] : undefined
                    }
                  />
                  {page === "V04" && <Ticket energy={result?.energy} />}
                </div>
              )}
              <div className={s.story}>
                <div aria-live="polite">
                  {gesture?.kind === "jazz" && (
                    <p>Кирилл слушает джаз и отбивает такт пальцем по чашке.</p>
                  )}

                  {variable && result && <Paragraphs lines={result.messages} />}
                  {!variable && !gesture && id && result && (
                    <div className={s.feedback}>
                      <Paragraphs
                        lines={result.messages.slice(0, playing ? 1 : 2)}
                      />
                    </div>
                  )}
                  {page === "I01" && result?.ok && !playing && !gesture && (
                    <p>
                      — Я их, между прочим, с самого начала различал. У меня
                      имена были перепутаны.
                    </p>
                  )}
                </div>
                {(!result || (page === "V04" && result.ok)) && !gesture && (
                  <Paragraphs
                    lines={
                      page === "cosmo" && book.spellsOpen
                        ? spellsStory
                        : stories[page]
                    }
                  />
                )}
              </div>
              {page === "airport" && (
                <button
                  className={s.primary}
                  onClick={() =>
                    finalNotice ? advance() : dispatch({ type: "refreshBoard" })
                  }
                >
                  <span key={String(finalNotice)} className={s.flightText}>
                    {finalNotice
                      ? "Отправиться искать маршрутку"
                      : "Обновить табло"}
                  </span>
                </button>
              )}
              {page !== "airport" && page !== "letter" && (
                <div className={s.fruit} />
              )}
            </article>
            {page !== "airport" && (
              <section className={s.right}>
                {id ? (
                  <>
                    <div className={s.prompt}>{tasks[id].prompt}</div>
                    <Rule />
                    <LessonEditor
                      page={page}
                      fallback={
                        variable && saved
                          ? variableCode(variable, saved)
                          : undefined
                      }
                      restore={() => {
                        setCode(code);
                        setDirty(dirty);
                        setError(error);
                        setResult(result);
                        setGesture(gesture);
                      }}
                      value={code}
                      change={edit}
                      run={run}
                      error={error}
                    >
                      <Rule />
                      <RunControls
                        id={id}
                        result={currentResult}
                        run={run}
                        skip={() => dispatch({ type: "skip", id })}
                        advance={advance}
                        preset={preset}
                      />
                    </LessonEditor>
                  </>
                ) : page === "bench" ? (
                  <div className={s.discovery}>
                    <Note />
                    <button className={s.primary} onClick={advance}>
                      Открыть найденную книгу
                    </button>
                  </div>
                ) : page === "cosmo" ? (
                  <div className={s.manual} aria-live="polite">
                    {!book.spellsOpen && (
                      <p>краткое пособие по языку управления вселенной</p>
                    )}
                    <Rule />
                    <svg viewBox="0 0 240 132" aria-hidden="true">
                      <g
                        fill="none"
                        stroke="#ab7636"
                        transform="rotate(-18 120 66)"
                      >
                        <ellipse
                          cx="120"
                          cy="66"
                          rx="108"
                          ry="44"
                          strokeDasharray="2 4"
                        />
                        <ellipse cx="120" cy="66" rx="87" ry="27" />
                        <circle
                          cx="120"
                          cy="66"
                          r="40"
                          fill="#184d4a"
                          strokeWidth="3"
                        />
                        <circle cx="120" cy="66" r="35" />
                        <path
                          d="M81 55 C17 59 28 80 120 80 S223 59 159 55"
                          stroke="#d6a553"
                          strokeWidth="4"
                        />
                        <path
                          d="M120 37 Q121 56 136 57 Q121 58 120 72 Q119 58 104 57 Q119 56 120 37"
                          fill="#ffe09a"
                        />
                        <circle cx="46" cy="80" r="5" fill="#a04a2e" />
                        <circle cx="196" cy="38" r="4" fill="#e6b859" />
                      </g>
                    </svg>
                    {book.spellsOpen && (
                      <div className={s.spells}>
                        <code>
                          <Syntax text={"time.pause(60)"} />
                        </code>
                        <code>
                          <Syntax text={'sky.moveMoon("west")'} />
                        </code>
                        <code>
                          <Syntax text={'fate.connect("Саша", "Кирилл"'} />
                          <span className={s.bracket}>)</span>
                        </code>
                      </div>
                    )}
                    <Rule />
                    <button
                      className={s.primary}
                      onClick={
                        book.spellsOpen
                          ? advance
                          : () =>
                              smooth(
                                () => dispatch({ type: "turnCosmo" }),
                                "forward",
                              )
                      }
                    >
                      {book.spellsOpen
                        ? "Сесть в маршрутку"
                        : "Перелистнуть страницу"}
                    </button>
                  </div>
                ) : page === "memory" ? (
                  <>
                    <div className={s.ticket + " " + s.stain}>{route}</div>
                    <button className={s.primary} onClick={advance}>
                      Перейти к главе II
                    </button>
                  </>
                ) : (
                  <>
                    <div className={s.envelope}>
                      <div
                        className={s.fruit}
                        role="img"
                        aria-label="Две дольки мандарина"
                      />
                    </div>
                    <p>С Новым годом, Йес! Я рад, что мы тогда встретились.</p>
                    <Rule />
                    <button
                      className={s.primary}
                      onClick={() => dispatch({ type: "reread" })}
                    >
                      Перечитать с начала
                    </button>
                    <button onClick={() => go("I03")}>
                      Вернуться к развилке
                    </button>
                    <p>Конец первой книги</p>
                  </>
                )}
              </section>
            )}
          </Sheets>
        )}
        <footer>
          <span>{folio}</span>
          <span>{folio + 1}</span>
        </footer>
      </main>
    </div>
  );
}
