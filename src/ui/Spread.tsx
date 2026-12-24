import { Departures } from "./Finds";
import { BookMark } from "../art/Stops";
import { connect, type Gesture } from "../bridge/console";
import { isVariable, variableTasks } from "../content/chapters/variables";
import { runVariable } from "../engine/exercises/variables";
import { VariableCode, Types, Ticket } from "./Variables";
import { RunControls } from "./RunControls";
import {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  type Dispatch,
} from "react";
import {
  tasks,
  stories,
  pages,
  type Page,
  type Exercise,
} from "../content/book";
import { sample, solution, reply } from "../content/chapters/prologue";
import type { bookReducer } from "../engine/bookReducer";
import {
  say,
  juggle,
  greet,
  cats,
  type Cat,
  type Command,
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
    page === "P01" || page === "P02" || page === "I01" ? page : variable;
  const [replay, setReplay] = useState(0);
  const [choice, setChoice] = useState(
    saved ?? (variable ? variableTasks[variable].options[0] : ""),
  );
  const [gesture, setGesture] = useState<Gesture>();
  const [line, setLine] = useState(
    page === "P01" ? (ticket ?? (completed ? solution : sample)) : sample,
  );
  const first = useRef(true);
  const [demo, setDemo] = useState(page === "P01" && completed && !ticket);
  const [swap, setSwap] = useState(page === "P02" && completed);
  const [names, setNames] = useState<Cat[]>(
    completed ? [...cats] : ["Тоник", "Джин"],
  );
  const [result, setResult] = useState<Result | undefined>(() => {
    if (variable && saved) return runVariable(variable, saved);
    if (!completed) return;
    if (page === "P02") return juggle(["juggle", "stop"]);
    if (page === "I01") return greet(names);
    if (page === "P01") return say(line, demo);
  });
  const currentResult =
    variable && result?.choice !== choice ? undefined : result;
  const [playing, play] = useState(false);
  const commands: Command[] = swap ? ["juggle", "stop"] : ["stop", "juggle"];
  const isRoom = page === "I01" || page === "letter";
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => play(false), 850);
    return () => clearTimeout(timer);
  }, [playing]);
  useLayoutEffect(
    () =>
      connect(page, (action) => {
        if (action.kind === "say") {
          const value = say(action.text, false);
          setLine(action.text);
          setDemo(false);
          setResult(value);
          dispatch({ type: "run", id: "P01", result: value });
        } else {
          play(false);
          setGesture(action);
        }
      }),
    [page, dispatch],
  );
  function edit() {
    setGesture(undefined);
    play(false);
    setResult(undefined);
  }
  function preset(solved: boolean) {
    edit();
    if (variable)
      setChoice(
        solved
          ? variableTasks[variable].solution
          : variableTasks[variable].options[0],
      );
    setDemo(solved);
    setLine(solved ? solution : sample);
    setNames(solved ? [...cats] : ["Тоник", "Джин"]);
    setSwap(solved);
  }
  function run() {
    if (!id || playing) return;
    setGesture(undefined);
    if (id === "V02") setReplay((n) => n + 1);
    const value = variable
      ? runVariable(variable, choice)
      : id === "P01"
        ? say(line, demo)
        : id === "P02"
          ? juggle(commands)
          : greet(names);
    dispatch({ type: "run", id, result: value });
    setResult(value);
    play(
      (id === "P02" || id === "I01") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }
  function highlight(i: number) {
    return result &&
      (playing
        ? i === 0
        : result.wrong && !result.ok
          ? result.wrong[i]
          : i === 1)
      ? s.active
      : "";
  }
  function greeting(i: number) {
    return (
      <div className={highlight(i)}>
        {"  "}
        kirill.say("Привет,{" "}
        <span className={s.pick}>
          {/* Native selects omit the selected option from text copied across a line. */}
          <span aria-hidden="true" className={s.copyName}>
            {names[i]}
          </span>
          <select
            aria-label={
              "Приветствие " + (i ? "во второй" : "в первой") + " ветке"
            }
            value={names[i]}
            onChange={(e) => {
              edit();
              setNames(
                names.map((name, index) =>
                  index === i ? (e.target.value as Cat) : name,
                ),
              );
            }}
          >
            {cats.map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
        </span>
        !")
      </div>
    );
  }
  const advance = () => go(next);
  return (
    <main className={s.book}>
      <div className={s.spine} />
      <div className={s.vine} />
      <div className={s.ribbon} />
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
      <header>
        <div className={s.flower} />
        <div className={s.chapter} data-variable={!!variable}>
          {variable
            ? "Глава I　•　Некоторые свойства Кирилла"
            : page === "memory" || page.startsWith("C")
              ? "Глава II　•　Кофе, шу и прочие основания для счастья"
              : page.startsWith("I")
                ? "Глава III　•　Мы"
                : page === "letter"
                  ? "Эпилог"
                  : "Пролог"}
        </div>
        <h1 tabIndex={-1}>{title}</h1>
      </header>
      {isLater(page) ? (
        <LaterPages
          book={book}
          id={page}
          dispatch={dispatch}
          go={go}
          jazz={gesture?.kind === "jazz"}
        />
      ) : (
        <>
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
                <Journey airport={page === "airport"} stage={page} />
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
                {page === "airport" && (
                  <Departures
                    secrets={book.secrets}
                    discover={(id) => dispatch({ type: "discover", id })}
                  />
                )}
                {page === "P02" && (
                  <Mandarins
                    air={
                      gesture
                        ? gesture.kind === "juggle"
                        : !!result && (playing ? swap : !swap)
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

                {(page === "P01" || variable) && result?.speech && (
                  <div className={s.speech}>{result.speech}</div>
                )}
                {variable && result && <Paragraphs lines={result.messages} />}
                {page === "P01" && result && (
                  <Paragraphs lines={result.ok ? reply : result.messages} />
                )}
                {!variable && !gesture && id && id !== "P01" && result && (
                  <div className={s.feedback}>
                    <Paragraphs
                      lines={result.messages.slice(0, playing ? 1 : 2)}
                    />
                  </div>
                )}
                {page === "I01" && result?.ok && !playing && !gesture && (
                  <p>
                    — Я их, между прочим, с самого начала различал. У меня имена
                    были перепутаны.
                  </p>
                )}
              </div>
              {(!result || (page === "V04" && result.ok)) && !gesture && (
                <Paragraphs lines={stories[page]} />
              )}
              {page === "P01" && result && (
                <button
                  onClick={(e) => {
                    e.currentTarget.focus();
                    listen();
                  }}
                >
                  Послушать, о чём они говорили
                </button>
              )}
            </div>
            {page !== "letter" && page !== "V03" && page !== "V02" && (
              <div className={s.fruit} />
            )}
          </article>
          <section className={s.right}>
            {id ? (
              <>
                <div className={s.prompt}>{tasks[id].prompt}</div>
                <Rule />
                <div className={s.code}>
                  {variable ? (
                    <VariableCode
                      id={variable}
                      choice={choice}
                      change={setChoice}
                      result={currentResult}
                    />
                  ) : page === "P01" ? (
                    <>
                      <div className={s.input}>
                        kirill.say("
                        <textarea
                          aria-label="Реплика Кирилла"
                          rows={Math.min(
                            5,
                            Math.max(1, line.split("\n").length),
                          )}
                          value={line}
                          onFocus={(e) => {
                            if (first.current) {
                              e.target.select();
                              first.current = false;
                            }
                          }}
                          onKeyDown={(e) => {
                            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                              e.preventDefault();
                              run();
                            }
                          }}
                          onChange={(e) => {
                            edit();
                            setDemo(false);
                            setLine(e.target.value);
                          }}
                        />
                        ")
                      </div>
                      {JSON.stringify(line).slice(1, -1) !== line && (
                        <div className={s.escaped}>
                          kirill.say({JSON.stringify(line)})
                        </div>
                      )}
                    </>
                  ) : page === "P02" ? (
                    <>
                      {commands.map((command, i) => (
                        <div key={command} className={highlight(i)}>
                          kirill.{command}()
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          edit();
                          setSwap(!swap);
                        }}
                      >
                        Поменять местами
                      </button>
                    </>
                  ) : (
                    <>
                      <div>if (cat.name === "Джин") {"{"}</div>
                      {greeting(0)}
                      <div>{"} else {"}</div>
                      {greeting(1)}
                      <div>{"}"}</div>
                    </>
                  )}
                </div>
                <Rule />
                {currentResult?.items && <Types items={currentResult.items} />}
                <RunControls
                  id={id}
                  result={currentResult}
                  run={run}
                  skip={() => dispatch({ type: "skip", id })}
                  advance={advance}
                  preset={preset}
                />
                {page === "P01" && (
                  <small>
                    Команда say придумана для этой книги. Она передаёт Кириллу
                    текст в кавычках.
                  </small>
                )}
              </>
            ) : page === "airport" ? (
              <>
                <p>
                  Некоторые особенности
                  <br />
                  гражданской авиации
                </p>
                <Rule />
                <button className={s.primary} onClick={advance}>
                  Сесть в маршрутку
                </button>
              </>
            ) : page === "road" ? (
              <>
                <div className={s.ticket}>{ticket ?? sample}</div>
                <button className={s.primary} onClick={advance}>
                  Перейти к главе I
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
                <button className={s.primary} onClick={advance}>
                  Перечитать с начала
                </button>
                <button onClick={() => go("I03")}>Вернуться к развилке</button>
                <p>Конец первой книги</p>
              </>
            )}
            {page === "P01" && result?.speech && (
              <div className={s.ticket}>{ticket ?? sample}</div>
            )}
          </section>
        </>
      )}
      <footer>
        <span>{folio}</span>
        <span>{folio + 1}</span>
      </footer>
    </main>
  );
}
