import { LessonEditor } from "./LessonEditor";

import {
  inspect,
  flightCode,
  coffeeCode,
  eveningCode,
  forecastCode,
} from "../engine/code";
import { Sheets } from "./Sheets";
import { smooth } from "./motion";
import { Departures } from "./Finds";
import { useState, type Dispatch } from "react";
import { Cafe, LampGrid } from "../art/Cafe";
import { Journey } from "../art/Journey";
import {
  branches,
  laterStories,
  laterTasks,
  type LaterId,
} from "../content/chapters/finale";
import { sample } from "../content/chapters/prologue";
import { pages, type Page } from "../content/book";
import type { Bookmark, bookReducer } from "../engine/bookReducer";
import {
  brew,
  choices,
  evening,
  evenings,
  predict,
  share,
  type Outcome,
} from "../engine/exercises/sequence";
import { bookClosed, type Operator } from "../engine/exercises/coffee";
import { RunControls } from "./RunControls";
import { Room, Rule, Paragraphs } from "./Elements";
import s from "./Book.module.css";
import f from "./Finale.module.css";

interface Props {
  heading: React.ReactNode;
  id: LaterId;
  book: Bookmark;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
  jazz: boolean;
}
function Pick({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <span className={s.pick}>
      <select
        aria-label={label}
        value={value}
        style={{
          width:
            Math.max(
              options.includes("") ? 13 : 0,
              ...options.map((o) => o.length),
            ) +
            3.5 +
            "ch",
        }}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o || "Выбери ответ"}</option>
        ))}
      </select>
    </span>
  );
}
function Flight({ heading, book, dispatch, go }: Props) {
  const { lastRunCancelled: last, selectedCancelled: selected } = book;
  const [hint, setHint] = useState(0);
  const [source, setSource] = useState(() => flightCode(selected));
  const [error, setError] = useState("");
  const [edited, setEdited] = useState(false);
  const pending = last !== null && (edited || last !== selected);
  const select = (cancelled: boolean) => {
    setSource(flightCode(cancelled));
    setEdited(false);
    setError("");
    dispatch({ type: "selectFlight", cancelled });
  };
  function launch() {
    const check = inspect(source);
    if ("error" in check) return setError(check.error);
    const cancelled = check.matches(flightCode(true));
    if (!cancelled && !check.matches(flightCode(false)))
      return setError(
        "Укажи true или false для flightCancelled и проверь обе ветки.",
      );
    setError("");
    setEdited(false);
    dispatch({ type: "selectFlight", cancelled });
    dispatch({ type: "run", id: "I03", result: { ok: true, messages: [] } });
  }
  return (
    <Sheets heading={heading}>
      <article className={f.flight} aria-live="polite">
        <div className={s.scene}>
          <Journey
            airport={last !== true}
            stage={last === null ? "airport" : "I03"}
          />
          {last === null ? (
            <Departures
              secrets={book.secrets}
              discover={(id) => dispatch({ type: "discover", id })}
            />
          ) : last === false ? (
            <div
              className={f.blank}
              role="img"
              aria-label="Чистый оборот билета"
            />
          ) : null}
        </div>
        <div className={s.story}>
          <Paragraphs
            lines={
              last === null
                ? laterStories.I03
                : last
                  ? branches.road
                  : branches.sky
            }
          />
          {last && (
            <>
              <div className={s.ticket}>{book.ticketLine ?? sample}</div>
              <Paragraphs lines={branches.after} />
              <div
                className={s.halves}
                role="img"
                aria-label="Две половинки мандарина"
              >
                <i />
                <i />
              </div>
            </>
          )}
        </div>
      </article>
      <section className={s.right + " " + f.actions}>
        <div className={s.prompt}>{laterTasks.I03.prompt}</div>
        <small>flightCancelled означает „рейс отменён“</small>
        <Rule />
        <LessonEditor
          page="I03"
          state={{ flight: selected }}
          restore={() => {
            setSource(source);
            setEdited(edited);
            setError(error);
          }}
          value={source}
          change={(text) => {
            setSource(text);
            const draft = inspect(text);
            if ("matches" in draft) {
              const cancelled = draft.matches(flightCode(true));
              if (cancelled || draft.matches(flightCode(false)))
                dispatch({ type: "selectFlight", cancelled });
            }
            setEdited(true);
            setError("");
          }}
          error={error}
          run={launch}
          active={!edited && last !== null ? (last ? 3 : 5) : undefined}
        >
          <Rule />
          {pending && <p role="status">Выбор изменён. История пока прежняя</p>}
          <button
            className={f.return}
            onClick={() => smooth(() => select(true))}
          >
            Вернуть пример
          </button>
          {last !== null && (
            <button
              className={f.return}
              onClick={() => smooth(() => select(!last))}
            >
              Посмотреть другую версию
            </button>
          )}
          {last === null || pending ? (
            <button
              className={s.primary}
              onClick={() => smooth(launch, "page")}
            >
              Прожить эту версию
            </button>
          ) : null}
          {last !== null && (
            <button
              className={pending ? "" : s.primary}
              onClick={() => go("letter")}
            >
              Открыть письмо
            </button>
          )}
          <div className={s.secondary}>
            <button onClick={() => smooth(() => setHint((h) => (h + 1) % 4))}>
              {
                ["Подсказка", "Ещё подсказка", "Показать оба пути", "Скрыть"][
                  hint
                ]
              }
            </button>
            <span>·</span>
            <button onClick={() => dispatch({ type: "skip", id: "I03" })}>
              Пропустить
            </button>
          </div>
          {hint > 0 && (
            <aside>
              <Paragraphs lines={laterTasks.I03.hints.slice(0, hint)} />
              {hint === 3 && (
                <>
                  <button onClick={() => smooth(() => select(true))}>
                    По дороге
                  </button>
                  <button onClick={() => smooth(() => select(false))}>
                    По воздуху
                  </button>
                </>
              )}
            </aside>
          )}
        </LessonEditor>
      </section>
    </Sheets>
  );
}
export function LaterPages(props: Props) {
  return props.id === "I03" ? <Flight {...props} /> : <Sequence {...props} />;
}
function Sequence({ heading, id, book, dispatch, go, jazz }: Props) {
  const { steps } = book;
  const task = laterTasks[id];
  const progress = id === "I03" ? 0 : (steps[id] ?? 0);
  const [bonus, setBonus] = useState(false);
  const [bookOpen, setBookOpen] = useState(true);
  const [index, setIndex] = useState(() =>
    id === "I02"
      ? Math.min(progress, 2)
      : id === "C03"
        ? Math.min(progress, 1)
        : 0,
  );
  const [mass, setMass] = useState(steps.C01 ?? 18);

  const [operator, setOperator] = useState<Operator>("*");
  const [logic, setLogic] = useState<"&&" | "||">(steps.C04 ? "&&" : "||");
  const [guess, setGuess] = useState(() =>
    id === "I02" && progress === 3
      ? choices[2]
      : id === "C03" && progress === 2
        ? "true"
        : "",
  );
  const [error, setError] = useState("");
  function example(solved: boolean) {
    if (id === "C01") return coffeeCode(solved ? mass : 18, solved ? "*" : "+");
    if (id === "C03") return forecastCode(solved ? index : 0);
    if (id === "C04") return solved ? task.example : "hasCoffee || bookOpen";
    if (id === "I02") return eveningCode(solved ? index : 0);
    return task.example;
  }
  const [source, setSource] = useState(() => example(progress > 0));
  const [help, setHelp] = useState(false);
  const [result, setResult] = useState<Outcome | undefined>(() => {
    if (id === "C01" && steps.brewed) return brew(15, "*");
    if (id === "C02" && progress === 0 && steps.C02 !== undefined)
      return share(1);
    if (id === "C03" && progress === 2) return predict(1, "true");
    if (id === "C04" && steps.C04) return { ok: true, messages: [] };
    if (id === "I02" && progress === 3) return evening(2, choices[2]);
  });
  const count = id === "C02" ? (steps.C02 ?? 2) : 1 - index;
  const [hasBook, hasMusic] = evenings[index];
  const nextStep =
    !!result?.steps &&
    !result.ok &&
    (id === "C01" || id === "C03" || id === "I02");
  const needsGuess = (id === "I02" || id === "C03") && !guess;
  function clear() {
    setError("");
    setResult(undefined);
    setHelp(false);
  }
  function preset(solved: boolean) {
    clear();
    setSource(example(solved));
    setBonus(false);
    setBookOpen(true);
    if (!solved) {
      setGuess("");
      setIndex(0);
      setMass(18);

      setLogic("||");
      dispatch({
        type: "example",
        steps:
          id === "C01"
            ? { C01: 18, brewed: 0 }
            : id === "C02"
              ? { C02: 2 }
              : { [id]: 0 },
      });
    } else if (id === "C02") setHelp(true);
    else if (id === "C03") setGuess(String(index === 1));
    else if (id === "I02") setGuess(choices[hasBook ? 0 : hasMusic ? 1 : 2]);
    else if (id === "C04") setLogic("&&");
  }
  function run() {
    if (needsGuess) return;
    const check = inspect(source);
    if ("error" in check) return setError(check.error);
    let outcome: Outcome;
    if (id === "C01") {
      const op = (["+", "-", "*"] as Operator[]).find((o) =>
        check.matches(coffeeCode(mass, o)),
      );
      if (!op)
        return setError(
          "Проверь массу кофе, пропорцию 16 и знак между coffee и ratio.",
        );
      setOperator(op);
      outcome = brew(mass, op);
    } else if (id === "C04") {
      const and =
        check.matches("hasCoffee && bookOpen") ||
        check.matches("bookOpen && hasCoffee");
      if (
        !and &&
        !check.matches("hasCoffee || bookOpen") &&
        !check.matches("bookOpen || hasCoffee")
      )
        return setError("Соедини hasCoffee и bookOpen знаком && или ||.");
      setLogic(and ? "&&" : "||");
      outcome = {
        ok: and,
        steps: { C04: Number(and) },
        messages: and
          ? []
          : [
              "Сейчас хватает даже одной чашки. А мы договорились ещё и открыть книгу",
            ],
      };
    } else {
      if (!check.matches(example(true)))
        return setError(
          "Проверь команды и исходные данные этого шага. Можно вернуть пример.",
        );
      outcome =
        id === "C02"
          ? share(count)
          : id === "C03"
            ? predict(index, guess)
            : evening(index, guess);
    }
    setError("");
    setResult(outcome);
    setHelp(false);
    dispatch({ type: "run", id, result: outcome });
  }
  function advance() {
    if (!nextStep) {
      go(pages[id].next);
      return;
    }
    if (id === "C01") {
      setMass(15);
      setSource(coffeeCode(15, "*"));
    } else {
      setSource(
        id === "C03" ? forecastCode(index + 1) : eveningCode(index + 1),
      );
      setIndex(index + 1);
      setGuess("");
    }
    clear();
  }
  const stepPrompt =
    id === "I02" && index > 0
      ? [
          "",
          "Есть только музыка.",
          "Нет ни книги, ни музыки.",
          "Есть только книга.",
        ][index] + " Что случится первым?"
      : task.prompt;
  return (
    <Sheets heading={heading}>
      <article className={f.left}>
        {id === "I02" ? (
          <Room labels={false} />
        ) : (
          <div className={s.scene}>
            {id === "C04" && result ? (
              <LampGrid op={logic} />
            ) : (
              <Cafe
                page={id}
                count={count}
                cups={steps.brewed ? 2 : steps.C01 === 15 ? 1 : 0}
              />
            )}
            {id === "C01" && (
              <div className={f.scale}>
                {result?.water !== undefined
                  ? `${mass} ${operator} 16 = ${result.water} г`
                  : `Кофе · ${mass} г`}
              </div>
            )}
            {(id === "C02" || id === "C03") && (
              <div className={f.scale}>Шу на блюдце · {count}</div>
            )}
          </div>
        )}
        <div className={s.story} aria-live="polite">
          {id === "I02" && jazz && (
            <p>Кирилл слушает джаз и отбивает такт пальцем по чашке.</p>
          )}
          {result ? (
            <>
              <Paragraphs lines={result.messages} />
              {id === "C04" && result.ok && (
                <p>Горит одна лампа. Кофе готов и книга открыта.</p>
              )}
            </>
          ) : (
            <Paragraphs lines={laterStories[id]} />
          )}
          {id === "C04" && (
            <div className={s.ticket + " " + s.stain}>
              {book.ticketLine ?? sample}
            </div>
          )}
        </div>
        {id !== "C04" && <div className={s.fruit} />}
      </article>
      <section className={s.right + " " + f.actions}>
        <div className={s.prompt}>{stepPrompt}</div>
        <Rule />
        <LessonEditor
          page={id}
          state={{
            mass,
            count,
            coffee: true,
            open: bookOpen,
            book: hasBook,
            music: hasMusic,
          }}
          restore={() => {
            setSource(source);
            setError(error);
            setBonus(bonus);
            setResult(result);
            setHelp(help);
          }}
          value={source}
          error={error}
          run={run}
          change={(text) => {
            clear();
            setSource(text);
            setBonus(false);
          }}
          active={
            result?.branch !== undefined ? 3 + result.branch * 2 : undefined
          }
        >
          <Rule />
          {(id === "C03" || id === "I02") && (
            <div className={f.forecast}>
              <Pick
                label="Прогноз"
                options={["", ...(id === "C03" ? ["true", "false"] : choices)]}
                value={guess}
                change={(v) => {
                  clear();
                  setGuess(v);
                }}
              />
            </div>
          )}
          {help && (
            <p>
              {count === 2
                ? "Выполни shu -= 1 два раза."
                : count
                  ? "Выполни shu -= 1 ещё раз."
                  : "На блюдце уже нет шу."}
            </p>
          )}
          <RunControls
            id={id}
            result={result}
            nextStep={nextStep}
            run={run}
            disabled={needsGuess}
            skip={() => dispatch({ type: "skip", id })}
            advance={advance}
            preset={preset}
          />
          {id === "C04" && result?.ok && (
            <>
              <button onClick={() => smooth(() => setBonus((v) => !v))}>
                А если наоборот?
              </button>
              {bonus && (
                <div>
                  <button onClick={() => smooth(() => setBookOpen((v) => !v))}>
                    {bookOpen ? "Книга открыта" : "Книга закрыта"}
                  </button>
                  <code>!bookOpen → {String(bookClosed(bookOpen))}</code>
                </div>
              )}
            </>
          )}
          {id === "I02" && result?.ok && index === 2 && (
            <button
              onClick={() =>
                smooth(() => {
                  clear();
                  setGuess("");
                  setIndex(3);
                  setSource(eveningCode(3));
                })
              }
            >
              А если есть только книга?
            </button>
          )}
          {id === "I02" && index === 3 && !result?.ok && (
            <button onClick={() => go(pages[id].next)}>Продолжить</button>
          )}
        </LessonEditor>
      </section>
    </Sheets>
  );
}
