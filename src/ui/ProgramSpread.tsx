import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { Journey } from "../art/Journey";
import { Radio } from "../art/Radio";
import { connect, connectBus } from "../bridge/console";
import { pages, stories, tasks, type Page } from "../content/book";
import {
  cards,
  conversion,
  programEndings,
  remarks,
  speak,
  type ProgramId,
} from "../content/chapters/programs";
import type { Bookmark, bookReducer } from "../engine/bookReducer";
import { judge, type Verdict } from "../engine/exercises/programs";
import type { ProgramProgress } from "../engine/exercises/progress";
import { runProgram, trialFor, type Outcome } from "../world/program";
import { freshBus, type BusState } from "../world/marshrutka";
import { scene } from "../world/scene";
import { Editor } from "./Editor";
import { Halves, Paragraphs, Rule } from "./Elements";
import { LessonEditor } from "./LessonEditor";
import { smooth } from "./motion";
import { RunControls } from "./RunControls";
import { Sheets } from "./Sheets";
import b from "./Book.module.css";
import s from "./Program.module.css";

type Props = {
  id: ProgramId;
  heading: ReactNode;
  book: Bookmark;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
};
type Run = Outcome & { verdict?: Verdict };

function Rich({ text }: { text: string }) {
  return text
    .split("`")
    .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}
/** Значения показаны без кавычек, как в настоящей консоли, но с типом. */
function Output({ run, lesson }: { run?: Run; lesson: boolean }) {
  const lines = run?.events.flatMap((e) => (e.kind === "log" ? [e] : []));
  const spoke = run?.events.some((e) => e.kind === "say");
  return (
    <div aria-live="polite" className={s.output}>
      {!!lines?.length && (
        <ol aria-label="Вывод программы">
          {lines.map(({ values }, i) => (
            <li key={i}>
              <span>{values.map(String).join(" ")}</span>
              {values.length === 1 && <small>{typeof values[0]}</small>}
            </li>
          ))}
        </ol>
      )}
      {run && !run.error && !run.bus && !lines?.length && !spoke && (
        <p>{remarks.silent}</p>
      )}
      {lesson &&
        run?.remarks.map((remark) => <p key={remark}>{remarks[remark]}</p>)}
    </div>
  );
}

export function ProgramSpread({ id, heading, book, dispatch, go }: Props) {
  const task = tasks[id];
  const p: ProgramProgress = book.programs?.[id] ?? {
    code: task.starter,
    card: 0,
    seen: 0,
    task: false,
    complete: false,
  };
  const lessons = cards[id];
  const card = lessons[p.card];
  const [samples, setSamples] = useState(() => lessons.map((c) => c.code));
  // В пособии у маршрутки своя музыка: опыты не решают задание заранее.
  const [lab, setLab] = useState(freshBus);
  const bus = id === "V03" ? (p.task ? (p.bus ?? freshBus) : lab) : undefined;
  function perform(source: string, graded: boolean): Run {
    const outcome = runProgram(source, scene(id, false, { bus }));
    return graded
      ? { ...outcome, verdict: judge(id, source, outcome) }
      : outcome;
  }
  const [last, setLast] = useState<Run | undefined>(() => {
    if (!p.task || !p.complete) return;
    // Повторный запуск мог бы снова включить музыку.
    return bus
      ? {
          events: [],
          values: new Map(),
          remarks: [],
          bus,
          verdict: { ok: true, messages: [] },
        }
      : perform(p.code, true);
  });
  function save(changes: Partial<ProgramProgress>, ran = false, ok = false) {
    dispatch({
      type: "program",
      id,
      progress: { ...p, ...changes },
      ran,
      success: ok,
    });
  }
  useLayoutEffect(
    () =>
      connect(id, (action) => {
        if (action.kind !== "style") return;
        const { style } = action;
        setLast({
          events: [{ kind: "say", style, text: speak(style), named: false }],
          values: new Map(),
          remarks: [],
        });
      }),
    [id],
  );
  // Консоль может дать несколько команд до следующей отрисовки.
  const live = useRef<{
    bus?: BusState;
    change?: (next: BusState) => void;
  }>({});
  useLayoutEffect(() => {
    live.current = {
      bus,
      change(next) {
        live.current.bus = next;
        // Включённая музыка отменяет показанную развязку.
        const complete = p.complete && !next.isMusicOn;
        if (!complete) setLast(undefined);
        if (p.task) save({ bus: next, complete });
        else setLab(next);
      },
    };
  });
  useLayoutEffect(() => {
    if (id !== "V03") return;
    return connectBus(
      () => live.current.bus!,
      (next) => live.current.change!(next),
    );
  }, [id]);
  function edit(code: string) {
    setLast(undefined);
    save({ code, complete: false });
  }
  function check() {
    const run = perform(p.code, true);
    setLast(run);
    const ok = !!run.verdict?.ok;
    save({ complete: ok, bus: run.bus }, !run.error, ok);
  }
  const source = samples[p.card];
  function sample(code: string) {
    setLast(undefined);
    setSamples(samples.map((old, i) => (i === p.card ? code : old)));
  }
  function tryOut() {
    const run = perform(source, false);
    setLast(run);
    if (run.bus) setLab(run.bus);
    save({});
  }
  function open(changes: Partial<ProgramProgress>) {
    smooth(() => {
      setLast(undefined);
      setLab(freshBus);
      save(changes);
    });
  }
  const turn = (index: number) =>
    open({ card: index, seen: Math.max(p.seen, index) });

  const [visit, setVisit] = useState(0);
  const trial = useMemo(
    () => trialFor(id, p.code, bus),
    // Каждый новый вход в пробный режим начинается с чистой копии.
    [id, p.code, bus, visit],
  );
  const speech = last?.events.flatMap((e) => (e.kind === "say" ? [e] : []));
  const verdict = last?.verdict;
  const messages = verdict?.messages ?? [];
  const solved = !!verdict?.ok;
  const final = p.card === lessons.length - 1;
  return (
    <Sheets heading={heading}>
      <article className={s.page}>
        <div className={b.scene}>
          {bus ? <Radio state={bus} /> : <Journey stage={id} />}
        </div>
        <div className={b.story + " " + s.story}>
          {p.task && <Output run={last} lesson={false} />}
          <div aria-live="polite" className={s.reaction}>
            {speech?.slice(-3).map(({ text }, i) => (
              <div key={i} className={b.speech}>
                {text}
              </div>
            ))}
            {messages.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {solved && (
              <>
                <Paragraphs lines={programEndings[id]} />
                {id === "V02" && (
                  <>
                    <Halves label="Две половинки мандарина" />
                    <small>{conversion}</small>
                  </>
                )}
              </>
            )}
          </div>
          {!speech?.length && !messages.length && !solved && (
            <Paragraphs lines={stories[id]} />
          )}
        </div>
        {p.task && (
          <button className={s.back} onClick={() => open({ task: false })}>
            ‹ Вернуться к пособию
          </button>
        )}
      </article>
      <section className={b.right + " " + s.right}>
        {p.task ? (
          <>
            <div className={b.prompt}>{task.prompt}</div>
            <Rule />
            <LessonEditor
              page={id}
              value={p.code}
              change={edit}
              run={check}
              error={last?.error}
              restore={() => save(p)}
              experiment={{
                ...trial,
                enter: () => setVisit(visit + 1),
                leave: () => {},
              }}
            >
              <RunControls
                id={id}
                result={
                  verdict && !last?.error
                    ? { ok: solved, messages: [] }
                    : undefined
                }
                run={check}
                skip={() => dispatch({ type: "skip", id })}
                advance={() => go(pages[id].next)}
                preset={(solution) => {
                  setLast(undefined);
                  save({
                    code: solution ? task.example : task.starter,
                    complete: false,
                    ...(bus && !solution && { bus: freshBus }),
                  });
                }}
              />
            </LessonEditor>
          </>
        ) : (
          <>
            <div className={s.card}>
              <h2>{card.title}</h2>
              {card.text.map((line) => (
                <p key={line}>
                  <Rich text={line} />
                </p>
              ))}
            </div>
            <Editor
              page={id}
              value={source}
              change={sample}
              run={tryOut}
              error={last?.error}
            />
            <Output run={last} lesson />
            <div className={s.turn}>
              <button disabled={p.card === 0} onClick={() => turn(p.card - 1)}>
                ‹ Назад
              </button>
              <button className={b.primary} onClick={() => smooth(tryOut)}>
                Выполнить
              </button>
              <button disabled={final} onClick={() => turn(p.card + 1)}>
                Дальше ›
              </button>
            </div>
            <small>
              {p.card + 1} из {lessons.length}
              {source !== card.code && (
                <button
                  className={s.back}
                  onClick={() =>
                    smooth(() => {
                      sample(card.code);
                      setLab(freshBus);
                    })
                  }
                >
                  Вернуть пример
                </button>
              )}
            </small>
            <div className={b.secondary}>
              <button
                className={final ? s.ready : ""}
                onClick={() => open({ task: true })}
              >
                Перейти к заданию
              </button>
              <span>·</span>
              <button onClick={() => dispatch({ type: "skip", id })}>
                Пропустить
              </button>
            </div>
          </>
        )}
      </section>
    </Sheets>
  );
}
