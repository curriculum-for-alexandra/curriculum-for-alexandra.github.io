import type { Environment } from "../world/scene";
import {
  useRef,
  useLayoutEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Editor } from "./Editor";
import { evaluate, type Evaluation } from "../world/evaluate";
import { separate, workshop } from "../world/workshop";
import { type SceneState, scene } from "../world/scene";
import { isVariable } from "../content/chapters/variables";
import s from "./Editor.module.css";
import b from "./Book.module.css";

type Props = ComponentProps<typeof Editor> & {
  experiment?: {
    env: Environment;
    enter: () => void;
    leave: () => void;
    check: (source: string) => Evaluation;
  };
  children: ReactNode;
  state?: SceneState;
  fallback?: string;
  restore: () => void;
};
type Snapshot = {
  source: string;
  restore: () => void;
  start: number;
  end: number;
  scroll: number;
};

export function LessonEditor({
  page,
  value,
  change,
  run,
  error,
  active,
  children,
  experiment,
  state = {},
  fallback,
  restore,
}: Props) {
  const field = useRef<HTMLTextAreaElement>(null);
  const backup = useRef<Snapshot | null>(null);
  const position = useRef<Snapshot | null>(null);
  const [trial, setTrial] = useState<string | null>(null);
  const [output, setOutput] = useState<Evaluation>();
  const trying = trial !== null;
  const snapshot = (): Snapshot => ({
    source: value,
    restore,
    start: field.current!.selectionStart,
    end: field.current!.selectionEnd,
    scroll: field.current!.scrollTop,
  });
  // Capture the selection before the browser replaces the draft, including paste.
  useLayoutEffect(() => {
    if (trying) return;
    const t = field.current!;
    const remember = () => {
      if (
        value.trim() &&
        t.selectionStart === 0 &&
        t.selectionEnd === value.length
      )
        backup.current = snapshot();
    };
    t.addEventListener("beforeinput", remember);
    return () => t.removeEventListener("beforeinput", remember);
  });
  function edit(text: string) {
    if (
      value.trim() &&
      value.includes("\n") &&
      !text.includes("\n") &&
      backup.current?.source !== value
    )
      backup.current = snapshot();
    change(text);
  }
  const { env, stale } = experiment
    ? { env: experiment.env, stale: false }
    : workshop(page, state, value, fallback);
  function canTransfer() {
    if (experiment) return false;
    const original = backup.current;
    return separate(
      value,
      original ? workshop(page, state, original.source, fallback).env : env,
    );
  }
  const transfer = !!error && canTransfer();
  function enter() {
    const copy = transfer || canTransfer();
    const previous = copy && backup.current;
    position.current = previous || snapshot();
    if (previous) previous.restore();
    backup.current = null;
    setOutput(undefined);
    experiment?.enter();
    setTrial(copy ? value : "");
  }
  useLayoutEffect(() => {
    const p = position.current;
    if (!p) return;
    const t = field.current!;
    t.focus({ preventScroll: true });
    if (trying) t.setSelectionRange(t.value.length, t.value.length);
    else {
      t.setSelectionRange(p.start, p.end);
      t.scrollTop = p.scroll;
      position.current = null;
    }
  }, [trying]);
  function check() {
    if (trial !== null)
      setOutput(experiment ? experiment.check(trial) : evaluate(trial, env));
  }
  return (
    <>
      {trying && (
        <div className={s.explore}>
          <p>Можно проверить команду. Твоё решение сохранено</p>
          <small>
            Доступны <code>{[...env.names.keys()].join(", ")}</code>
          </small>
        </div>
      )}
      <Editor
        page={page}
        input={field}
        env={trying ? env : scene(page, false, state)}
        value={trial ?? value}
        change={
          trying
            ? (t) => {
                setTrial(t);
                setOutput(undefined);
              }
            : edit
        }
        run={trying ? check : run}
        active={trying ? undefined : active}
        error={
          trying
            ? output && "error" in output
              ? output.error
              : undefined
            : transfer
              ? "Эту команду можно проверить отдельно."
              : error
        }
      />
      {trying ? (
        <div className={s.explore}>
          <div aria-live="polite">
            {output &&
              "results" in output &&
              output.results.map(({ cat, type, value }, i) => (
                <p key={i}>
                  {cat && cat + " — "}
                  <span
                    className={
                      type === "string"
                        ? s.string
                        : type === "action"
                          ? s.method
                          : s.literal
                    }
                  >
                    {type === "action" ? (
                      value
                    ) : (
                      <code>{JSON.stringify(value)}</code>
                    )}
                  </span>
                </p>
              ))}
          </div>
          <button className={b.primary} onClick={check}>
            Выполнить
          </button>
          <div>
            <button
              onClick={() => {
                experiment?.leave();
                setTrial(null);
              }}
            >
              К заданию
            </button>
          </div>
          {stale && (
            <p>
              {fallback
                ? "Для недостающих данных взяты последние применённые значения."
                : "Для недостающих данных взяты исходные значения."}
            </p>
          )}
          {isVariable(page) && (
            <small>
              CosmoScript передаёт персонажу результат упражнения, а в
              JavaScript у переменной самой по себе такой связи нет.
            </small>
          )}
        </div>
      ) : (
        <div className={s.try}>
          <button onClick={enter}>Попробовать отдельно</button>
        </div>
      )}
      <div hidden={trying} className={s.controls}>
        {children}
      </div>
    </>
  );
}
