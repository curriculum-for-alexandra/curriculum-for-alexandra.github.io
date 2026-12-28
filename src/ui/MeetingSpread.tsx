import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { plates } from "../art/plates";
import { connect, connectObject } from "../bridge/console";
import { pages, tasks, type Page } from "../content/book";
import { arrival, goat, meetingSteps, memo } from "../content/chapters/meeting";
import type { Bookmark, bookReducer } from "../engine/bookReducer";
import {
  freshProgress,
  whatIsLeft,
  type MeetingProgress,
} from "../engine/exercises/meeting";
import {
  days,
  freshMeeting,
  meeting,
  sayGoodbye,
  type MeetingState,
} from "../world/meeting";
import { runProgram, trialFor, type Outcome } from "../world/program";
import { scene } from "../world/scene";
import { Syntax } from "./Editor";
import { Paragraphs, Rich, Rule } from "./Elements";
import { LessonEditor } from "./LessonEditor";
import { smooth } from "./motion";
import { Output } from "./Output";
import { RunControls } from "./RunControls";
import { Sheets } from "./Sheets";
import b from "./Book.module.css";
import l from "./Lesson.module.css";
import s from "./Meeting.module.css";

type Props = {
  heading: ReactNode;
  book: Bookmark;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
  glossary: () => void;
};

function Memo({ go, glossary }: Pick<Props, "go" | "glossary">) {
  return (
    <aside className={s.memo} aria-label="Памятка">
      <ul>
        {memo.map(([term, code, page]) => (
          <li key={term}>
            <button
              title={"Открыть «" + pages[page].title + "»"}
              onClick={() => go(page)}
            >
              {term}
            </button>
            <code>
              <Syntax text={code} />
            </code>
          </li>
        ))}
      </ul>
      <button
        onClick={(e) => {
          e.currentTarget.focus();
          glossary();
        }}
      >
        Всё изученное — в справочнике
      </button>
    </aside>
  );
}
function Invitation({ state }: { state: MeetingState }) {
  return (
    <div className={s.invitation}>
      <dl aria-label="Следующая встреча">
        <div>
          <dt>Город</dt>
          <dd>{state.city}</dd>
        </div>
        <div>
          <dt>До встречи</dt>
          <dd>{days(state.daysUntil)}</dd>
        </div>
      </dl>
      <div className={b.speech}>{state.farewell}</div>
    </div>
  );
}

export function MeetingSpread({
  heading,
  book,
  dispatch,
  go,
  glossary,
}: Props) {
  const task = tasks.V04;
  const p = book.meeting ?? freshProgress;
  const [last, setLast] = useState<Outcome>();
  function save(changes: Partial<MeetingProgress>, ran = false, ok = false) {
    dispatch({
      type: "meeting",
      progress: { ...p, ...changes },
      ran,
      success: ok,
    });
  }
  // Консоль может дать несколько команд до следующей отрисовки.
  const live = useRef<{
    state: MeetingState;
    change?: (next: MeetingState) => void;
  }>({ state: p.state });
  useLayoutEffect(() => {
    live.current = {
      state: p.state,
      change(next) {
        live.current.state = next;
        save({ state: next, complete: p.complete && !whatIsLeft(next) });
      },
    };
  });
  useLayoutEffect(() => {
    const change = (next: MeetingState) => live.current.change!(next);
    const disconnect = [
      connect("V04", (action) => {
        if (action.kind === "say" && action.text.trim())
          change(sayGoodbye(live.current.state, action.text));
      }),
      connectObject(meeting, () => live.current.state, change),
    ];
    return () => disconnect.forEach((stop) => stop());
  }, []);
  function edit(code: string) {
    setLast(undefined);
    save({ code, complete: false });
  }
  function run() {
    const outcome = runProgram(
      p.code,
      scene("V04", false, { meeting: p.state }),
    );
    const state = outcome.meeting!;
    const ok = !outcome.error && !whatIsLeft(state);
    setLast(outcome);
    save({ state, complete: ok }, !outcome.error, ok);
  }
  const [visit, setVisit] = useState(0);
  const trial = useMemo(
    () => trialFor("V04", p.code, { meeting: p.state }),
    // Каждый новый вход в пробный режим начинается с чистой копии.
    [p.code, p.state, visit],
  );
  const turn = (open: boolean) =>
    smooth(() => {
      setLast(undefined);
      save({ open });
    });
  const { src, alt, width, height } = p.open ? plates.tbilisi : plates.goat;
  const left = last && !last.error && !p.complete ? whatIsLeft(p.state) : "";
  return (
    <Sheets heading={heading}>
      <article className={l.left}>
        <div className={b.plate + " " + l.picture}>
          <img key={src} {...{ src, alt, width, height }} />
        </div>
        {p.open ? (
          <>
            <div className={l.reaction + " " + s.result} aria-live="polite">
              {left && (
                <p>
                  <Rich text={left} />
                </p>
              )}
              {p.complete && <Invitation state={p.state} />}
              <Output run={last} lesson={false} />
            </div>
            {!p.complete && <Memo go={go} glossary={glossary} />}
            <button className={l.back} onClick={() => turn(false)}>
              Перечитать сцену
            </button>
          </>
        ) : (
          <div className={b.story + " " + l.story}>
            <Paragraphs lines={goat} />
          </div>
        )}
      </article>
      <section className={b.right + " " + l.right + " " + s.right}>
        {p.open ? (
          <>
            {!p.complete && (
              <div className={b.prompt + " " + l.task + " " + s.plan}>
                <Rich text={task.prompt} />
                <ol aria-label="План встречи">
                  {meetingSteps.map(([key, name, instruction]) => (
                    <li key={key} data-done={!!p.state[key]}>
                      {name && (
                        <>
                          <code className={b.term}>{name}</code> —{" "}
                        </>
                      )}
                      <Rich text={instruction} />
                      {!!p.state[key] && (
                        <span aria-label="Выполнено" role="img">
                          {" "}
                          ✓
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
                Пиши каждую команду с новой строки. Можно нажимать «Выполнить»
                после каждого шага.
              </div>
            )}
            <LessonEditor
              page="V04"
              value={p.code}
              change={edit}
              run={run}
              error={last?.error}
              restore={() => save(p)}
              experiment={{
                ...trial,
                enter: () => setVisit(visit + 1),
                leave: () => {},
              }}
            >
              <RunControls
                id="V04"
                result={
                  p.complete || (last && !last.error)
                    ? { ok: p.complete, messages: [] }
                    : undefined
                }
                run={run}
                skip={() => dispatch({ type: "skip", id: "V04" })}
                advance={() => go(pages.V04.next)}
                preset={(solution) => {
                  setLast(undefined);
                  save({
                    code: solution ? task.example : "",
                    complete: false,
                    ...(!solution && { state: freshMeeting }),
                  });
                }}
              />
            </LessonEditor>
          </>
        ) : (
          <div className={s.arrival}>
            <Rule />
            <Paragraphs lines={arrival} />
            <Rule />
            <button className={b.primary} onClick={() => turn(true)}>
              Открыть на закладке
            </button>
            <div className={b.secondary}>
              <button onClick={() => dispatch({ type: "skip", id: "V04" })}>
                Пропустить
              </button>
            </div>
          </div>
        )}
      </section>
    </Sheets>
  );
}
