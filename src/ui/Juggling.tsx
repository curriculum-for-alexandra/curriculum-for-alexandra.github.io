import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { mandarins } from "../art/plates";
import { connect } from "../bridge/console";
import { pages, tasks, type Page } from "../content/book";
import { ending, farewell, joke, story } from "../content/chapters/juggling";
import type { bookReducer } from "../engine/bookReducer";
import type { Result } from "../engine/exercises";
import {
  act,
  rehearse,
  type Performance,
  type Phase,
  type Step,
} from "../world/juggling";
import { Syntax } from "./Editor";
import { Paragraphs, Rich, Rule } from "./Elements";
import { LessonEditor } from "./LessonEditor";
import { smooth } from "./motion";
import { RunControls } from "./RunControls";
import { Sheets } from "./Sheets";
import b from "./Book.module.css";
import l from "./Lesson.module.css";
import s from "./Juggling.module.css";

type Props = {
  heading: ReactNode;
  completed: boolean;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
};
type View = { phase: Phase; log: Step[]; ok: boolean; nudge?: string };
const fresh: View = { phase: "gift", log: [], ok: false };
const solved: View = { phase: "caught", log: [], ok: true };
const phases = ["gift", "juggling", "caught", "endless"] as const;

export function Juggling({ heading, completed, dispatch, go }: Props) {
  const [code, setCode] = useState(completed ? tasks.P02.example : "");
  const [view, setView] = useState(completed ? solved : fresh);
  const [result, setResult] = useState<Result | undefined>(
    completed ? { ok: true, messages: [] } : undefined,
  );
  const [active, setActive] = useState<number>();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Консоль может вызвать несколько команд до следующей отрисовки.
  const phase = useRef(view.phase);

  function halt() {
    clearTimeout(timer.current);
    setPlaying(false);
    setActive(undefined);
    setResult(undefined);
    setError("");
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(
    () =>
      connect("P02", (action) => {
        if (action.kind !== "startJuggle" && action.kind !== "stopJuggle")
          return;
        halt();
        const step = act(phase.current, { type: "call", name: action.kind });
        phase.current = step.phase;
        setView({ phase: step.phase, log: [step], ok: false });
      }),
    [],
  );

  // Сцена остаётся как есть: жонглирование прерывает команда или сброс.
  function edit(text: string) {
    halt();
    setCode(text);
  }
  function preset(solution: boolean) {
    edit(solution ? tasks.P02.example : "");
    if (!solution) reread();
  }
  // Сцена возвращается к началу, а набранный код остаётся в редакторе.
  function reread() {
    halt();
    phase.current = "gift";
    setView(fresh);
  }
  function play({ steps, ok, nudge }: Performance, index: number) {
    const step = steps[index];
    const last = index === steps.length - 1;
    phase.current = step.phase;
    setActive(step.line);
    setView({
      phase: step.phase,
      log: steps.slice(0, index + 1),
      ok: last && ok,
      nudge: last ? nudge : undefined,
    });
    setPlaying(!last);
    if (last) {
      const outcome = { ok, messages: [] };
      setResult(outcome);
      dispatch({ type: "run", id: "P02", result: outcome });
    } else
      timer.current = setTimeout(
        () => play({ steps, ok, nudge }, index + 1),
        step.hold,
      );
  }
  function run() {
    if (playing) return;
    const performance = rehearse(code, phase.current);
    halt();
    if ("message" in performance) setError(performance.message);
    else play(performance, 0);
  }

  const { log, ok, nudge } = view;
  const told = !!log.length || ok;
  const frame = view.phase === "juggling" && !playing ? "endless" : view.phase;
  // После удачного трюка сцену договаривают герои, а не описания команд.
  const notes = (ok ? log.filter((step) => step.value) : log).slice(-4);
  return (
    <Sheets heading={heading}>
      <article className={l.left}>
        <div className={s.frames + " " + l.picture}>
          {phases.map((name) => (
            <img
              key={name}
              {...mandarins[name]}
              data-shown={name === frame}
              aria-hidden={name !== frame}
            />
          ))}
        </div>
        <div
          className={
            told
              ? s.text + " " + l.reaction
              : b.story + " " + s.text + " " + l.story
          }
          aria-live="polite"
        >
          {!told ? (
            story.map((passage, i) =>
              typeof passage === "string" ? (
                <p key={i}>{passage}</p>
              ) : (
                <pre key={i}>
                  <Syntax text={passage.code} />
                  {passage.value && (
                    <>
                      {" → "}
                      <Syntax text={passage.value} />
                    </>
                  )}
                </pre>
              ),
            )
          ) : (
            <>
              {notes.map((step, i) =>
                step.value ? (
                  <pre key={i}>
                    <Syntax text={step.code + " → " + step.value} />
                  </pre>
                ) : (
                  <p key={i}>{step.text}</p>
                ),
              )}
              {nudge && <p className={s.nudge}>{nudge}</p>}
              {ok && (
                <>
                  <Paragraphs lines={ending} />
                  <p className={s.joke}>
                    {joke.before}
                    <code>{joke.code}</code>
                    {joke.after}
                  </p>
                  <Paragraphs lines={farewell} />
                </>
              )}
            </>
          )}
        </div>
        {told && (
          <button className={l.back} onClick={() => smooth(reread, "backward")}>
            Перечитать сцену
          </button>
        )}
      </article>
      <section className={b.right + " " + l.right + " " + s.controls}>
        <div className={b.prompt + " " + l.task}>
          <Rich text={tasks.P02.prompt} />
        </div>
        <Rule />
        <LessonEditor
          page="P02"
          value={code}
          change={edit}
          run={run}
          error={error}
          active={active}
          restore={() => {
            setCode(code);
            setError(error);
            setResult(result);
            setActive(active);
          }}
        >
          <RunControls
            id="P02"
            disabled={playing}
            result={result}
            run={run}
            skip={() => dispatch({ type: "skip", id: "P02" })}
            advance={() => go(pages.P02.next)}
            preset={preset}
          />
        </LessonEditor>
      </section>
    </Sheets>
  );
}
