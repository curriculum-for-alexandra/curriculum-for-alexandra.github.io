import { LessonEditor } from "./LessonEditor";
import { Sheets } from "./Sheets";
import { useSpreadFit } from "./fit";
import { smooth } from "./motion";
import { BookMark } from "../art/Stops";
import { connect, type Gesture } from "../bridge/console";
import { isVariable, variableTasks } from "../content/chapters/variables";
import { runVariable } from "../engine/exercises/variables";
import { Syntax } from "./Editor";
import { FirstWord } from "./FirstWord";
import { Note } from "./Note";
import { catCode, variableCode, juggling, inspect } from "../engine/code";
import { Types, Ticket } from "./Variables";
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
  sample,
  flightStatuses,
  spellsStory,
} from "../content/chapters/prologue";
import type { bookReducer } from "../engine/bookReducer";
import {
  juggle,
  greet,
  cats,
  type Cat,
  type Result,
} from "../engine/exercises";
import { Journey } from "../art/Journey";
import { Room, Rule, Paragraphs } from "./Elements";
import { LaterPages } from "./LaterPages";
import { isLater } from "../content/chapters/finale";
import type { Bookmark } from "../engine/bookReducer";
import s from "./Book.module.css";

interface Props {
  book: Bookmark;
  page: Exclude<Page, "cover">;
  ticket?: string;
  saved?: string;
  completed: boolean;
  go: (id: Page) => void;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  contents: () => void;
  glossary: () => void;
  listen: () => void;
}
function Mandarins({ air, count = 3 }: { air: boolean; count?: number }) {
  return (
    <div
      className={s.oranges}
      data-air={air}
      role="img"
      aria-label={
        count === 2
          ? "Два мандарина"
          : air
            ? "Мандарины в воздухе"
            : "Три мандарина в руках"
      }
    >
      <svg viewBox="0 0 360 130" aria-hidden="true">
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(360) scale(-1 1)" : ""}>
            <path
              fill="#df935f"
              stroke="#703d28"
              strokeWidth="2"
              d="M0 94L57 71Q81 31 93 43L82 70L161 76Q185 86 160 96L93 109L0 129"
            />
            <path
              fill="#183f4b"
              stroke="#b98a49"
              strokeWidth="4"
              d="M0 74L49 63 65 124 0 130"
            />
          </g>
        ))}
      </svg>
      <i />
      {count === 3 && <i />}
      <i />
    </div>
  );
}
export function Spread({
  book,
  page,
  ticket,
  saved,
  completed,
  go,
  dispatch,
  contents,
  glossary,
  listen,
}: Props) {
  const { title, next, folio } = pages[page];
  const variable = isVariable(page) ? page : null;
  const id: Exercise | null =
    page === "P02" || page === "I01" ? page : variable;
  const [replay, setReplay] = useState(0);
  const [gesture, setGesture] = useState<Gesture>();
  const [error, setError] = useState("");
  function example(solved: boolean) {
    if (variable) {
      const task = variableTasks[variable];
      return variableCode(variable, solved ? task.solution : task.options[0]);
    }
    if (page === "P02") return solved ? juggling : tasks.P02.example;
    return solved ? tasks.I01.example : catCode("Тоник", "Джин");
  }
  const [code, setCode] = useState(() =>
    variable && saved ? variableCode(variable, saved) : example(completed),
  );
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<Result | undefined>(() => {
    if (variable && saved) return runVariable(variable, saved);
    if (!completed) return;
    if (page === "P02") return juggle(["juggle", "stop"]);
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
    // Разворот P01 подключает консоль сам: ему нужно состояние Кирилла.
    if (page === "P01") return;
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
    } else if (id === "P02") {
      if (check.matches(juggling)) value = juggle(["juggle", "stop"]);
      else if (check.matches(tasks.P02.example))
        value = juggle(["stop", "juggle"]);
      else
        return setError(
          "Нужны две команды, kirill.juggle() и kirill.stop(), по одному разу.",
        );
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
    if (id === "V02") setReplay((n) => n + 1);
    dispatch({ type: "run", id, result: value });
    setResult(value);
    play(
      (id === "P02" || id === "I01") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }
  const advance = () => go(next);
  const update = book.flightUpdate ?? 0;
  const finalNotice = update === flightStatuses.length - 1;
  const paper = useSpreadFit();
  const heading = (
    <header>
      <div className={s.flower} />
      <div className={s.chapter} data-variable={!!variable}>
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
        {page === "P01" ? (
          <FirstWord
            heading={heading}
            book={book}
            dispatch={dispatch}
            go={go}
            listen={listen}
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
                  {page === "V02" && (
                    <div className={s.replay}>
                      <span>Повтор</span>
                      {typeof result?.items === "number" ? (
                        <Mandarins
                          key={replay}
                          air={result.items === 3}
                          count={result.items}
                        />
                      ) : result?.items === "3" ? (
                        <strong>3</strong>
                      ) : null}
                    </div>
                  )}
                  {page === "V03" && result?.ok && (
                    <div
                      className={s.halves}
                      role="img"
                      aria-label="Две половинки мандарина на салфетке"
                    >
                      <i />
                      <i />
                    </div>
                  )}
                  {page === "P02" && (
                    <Mandarins
                      air={
                        gesture
                          ? gesture.kind === "juggle"
                          : !!result && (playing ? result.ok : !result.ok)
                      }
                    />
                  )}
                </div>
              )}
              <div className={s.story}>
                <div aria-live="polite">
                  {gesture && (
                    <p>
                      {gesture.kind === "jazz"
                        ? "Кирилл слушает джаз и отбивает такт пальцем по чашке."
                        : gesture.kind === "juggle"
                          ? "Мандарины в воздухе"
                          : "Все три снова в руках"}
                    </p>
                  )}

                  {variable && result?.speech && (
                    <div className={s.speech}>{result.speech}</div>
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
              {page !== "airport" &&
                page !== "letter" &&
                page !== "V03" &&
                page !== "V02" && <div className={s.fruit} />}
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
                      active={
                        currentResult && page === "P02"
                          ? playing
                            ? 0
                            : 1
                          : undefined
                      }
                    >
                      {page === "P02" && (
                        <button
                          onClick={() =>
                            smooth(() =>
                              edit(code.split("\n").reverse().join("\n")),
                            )
                          }
                        >
                          Поменять местами
                        </button>
                      )}
                      <Rule />
                      {currentResult?.items && (
                        <Types items={currentResult.items} />
                      )}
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
                ) : page === "road" ? (
                  <>
                    <div className={s.ticket}>{ticket ?? sample}</div>
                    <button className={s.primary} onClick={advance}>
                      Дальше по дороге
                    </button>
                    <BookMark open={glossary} />
                  </>
                ) : page === "memory" ? (
                  <>
                    <div className={s.ticket + " " + s.stain}>
                      {ticket ?? sample}
                    </div>
                    <button className={s.primary} onClick={advance}>
                      Перейти к главе II
                    </button>
                  </>
                ) : (
                  <>
                    <div className={s.envelope}>
                      {ticket ? (
                        <div className={s.ticket}>{ticket}</div>
                      ) : (
                        <div
                          className={s.fruit}
                          role="img"
                          aria-label="Две дольки мандарина"
                        />
                      )}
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
