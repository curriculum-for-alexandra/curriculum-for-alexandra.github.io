import {
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { connect } from "../bridge/console";
import { Journey } from "../art/Journey";
import { KirillFigure } from "../art/KirillFigure";
import {
  ending,
  firstStep,
  hints,
  lessons,
  scene,
  task,
} from "../content/chapters/kirill";
import { sample } from "../content/chapters/prologue";
import { pages, type Page } from "../content/book";
import type { Bookmark, bookReducer } from "../engine/bookReducer";
import { speechCode } from "../engine/code";
import { say } from "../engine/exercises";
import { readCommand } from "../world/command";
import { freshKirill, type KirillState } from "../world/kirill";
import { perform, type Command } from "../world/perform";
import { Editor } from "./Editor";
import { Paragraphs, Rich, Rule } from "./Elements";
import { smooth } from "./motion";
import { Sheets } from "./Sheets";
import b from "./Book.module.css";
import l from "./Lesson.module.css";
import s from "./FirstWord.module.css";

type Props = {
  heading: ReactNode;
  book: Bookmark;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
};
const start = "kirill";

export function FirstWord({ heading, book, dispatch, go }: Props) {
  const passed = book.done.includes("P01");
  const state: KirillState = book.kirill ?? {
    ...freshKirill,
    // Старая закладка: задание уже выполнено в прежней версии разворота.
    opened: passed || !!book.ticketLine,
    dot: passed || !!book.ticketLine,
    demo: passed && !book.ticketLine,
  };
  const done = passed && !state.replay;
  const source =
    state.draft ??
    (done || book.ticketLine ? speechCode(book.ticketLine ?? sample) : start);
  const [error, setError] = useState("");
  const [hint, setHint] = useState(0);

  // Консоль может вызвать несколько команд до следующей отрисовки.
  const live = useRef({ state, secrets: book.secrets });
  useLayoutEffect(() => {
    live.current = { state, secrets: book.secrets };
  });
  function commit(next: KirillState) {
    live.current = { ...live.current, state: next };
    dispatch({ type: "kirill", state: next });
  }
  function execute(command: Command, draft: string, demo: boolean) {
    const { state: before, secrets } = live.current;
    const result = perform(before, command, secrets);
    const spoken =
      command.type === "call" && command.name === "say"
        ? say(command.arg!, demo)
        : undefined;
    commit({
      ...result.state,
      draft,
      demo,
      replay: spoken?.ok ? undefined : before.replay,
    });
    if (result.egg) {
      live.current.secrets = [...secrets, result.egg];
      dispatch({ type: "discover", id: result.egg });
    }
    if (spoken) dispatch({ type: "run", id: "P01", result: spoken });
    setError("");
  }
  function run() {
    const draft = live.current.state.draft ?? source;
    const command = readCommand(draft);
    if (command.type === "help") return setError(command.message);
    execute(command, draft, live.current.state.demo);
  }
  function edit(text: string, demo = false) {
    const before = live.current.state;
    commit({
      ...before,
      draft: text,
      demo,
      opened: true,
      dot: before.dot || /\bkirill\s*\./.test(text),
    });
    setError("");
  }

  const actions = useRef({ execute });
  useLayoutEffect(() => {
    actions.current = { execute };
  });
  useLayoutEffect(
    () =>
      connect(
        "P01",
        (action) => {
          if (action.kind !== "say") return;
          if (!action.text.trim())
            return setError(say(action.text, false).messages[0]);
          actions.current.execute(
            { type: "call", name: "say", arg: action.text },
            speechCode(action.text),
            false,
          );
        },
        {
          read: () => live.current.state,
          call: (name) =>
            actions.current.execute(
              { type: "call", name },
              "kirill." + name + "()",
              false,
            ),
        },
      ),
    [],
  );

  // Прогресс остаётся в закладке, а сам разворот начинается заново.
  function restart(opened: boolean) {
    commit({
      ...freshKirill,
      opened,
      draft: start,
      replay: passed || undefined,
    });
    setError("");
    setHint(0);
  }
  function nextHint() {
    if (hint === 2) edit(speechCode(sample), true);
    setHint(Math.min(3, hint + 1));
  }
  const reaction = state.reaction;

  if (!state.opened)
    return (
      <Sheets heading={heading}>
        <article className={l.left}>
          <div className={b.scene + " " + l.picture}>
            <Journey stage="P01" />
          </div>
          <div className={b.story + " " + l.story}>
            <Paragraphs lines={scene.left} />
          </div>
        </article>
        <section className={b.right}>
          <Paragraphs lines={scene.thinking} />
          <Rule />
          <p className={s.chapterLine}>{scene.chapter}</p>
          <Rule />
          <Paragraphs lines={scene.looking} />
          <button
            className={b.primary}
            onClick={() =>
              smooth(
                () => commit({ ...live.current.state, opened: true }),
                "forward",
              )
            }
          >
            Заглянуть в книгу
          </button>
        </section>
      </Sheets>
    );

  return (
    <Sheets heading={heading}>
      <article className={l.left}>
        <KirillFigure state={state} />
        <div className={s.stage + " " + l.reaction} aria-live="polite">
          {reaction && (
            <>
              <code>{reaction.code}</code>
              {(reaction.kind === "action" || reaction.kind === "value") && (
                <div
                  className={reaction.kind === "value" ? s.value : s.action}
                  data-kind={reaction.kind}
                >
                  {reaction.text}
                </div>
              )}
              {reaction.comment && <p>{reaction.comment}</p>}
              {reaction.egg && <p className={s.egg}>{reaction.egg}</p>}
            </>
          )}
          {done && (
            <div className={s.ending}>
              <Paragraphs lines={ending} />
            </div>
          )}
        </div>
        <button
          className={l.back}
          onClick={() => smooth(() => restart(false), "backward")}
        >
          Перечитать сцену
        </button>
      </article>
      <section className={b.right + " " + l.right}>
        <div className={s.lesson} aria-live="polite">
          <Paragraphs
            lines={
              done
                ? lessons.argument
                : state.dot
                  ? lessons.members
                  : lessons.object
            }
          />
          {state.dot && !done && (
            <p>
              <Rich text="`kirill.name` · `kirill.standUp()`" />
            </p>
          )}
        </div>
        <Rule />
        {!done && (
          <div className={b.prompt + " " + l.task}>
            <Rich text={state.dot ? task : task + " " + firstStep} />
          </div>
        )}
        <Editor
          page="P01"
          value={source}
          change={(text) => edit(text)}
          run={run}
          error={error}
        />
        <div>
          <button onClick={() => smooth(() => restart(true))}>
            Начать сначала
          </button>
          {done && <button onClick={() => smooth(run)}>Ещё раз</button>}
        </div>
        <button
          className={b.primary}
          onClick={() => (done ? go(pages.P01.next) : smooth(run))}
        >
          {done ? "Продолжить" : "Выполнить"}
        </button>
        {!done && (
          <>
            <div className={b.secondary}>
              <button disabled={hint === 3} onClick={() => smooth(nextHint)}>
                {
                  [
                    "Подсказка",
                    "Ещё подсказка",
                    "Показать решение",
                    "Решение в редакторе",
                  ][hint]
                }
              </button>
              <span>·</span>
              <button onClick={() => dispatch({ type: "skip", id: "P01" })}>
                Пропустить
              </button>
            </div>
            <div aria-live="polite">
              {hint > 0 && (
                <aside>
                  <Paragraphs lines={hints.slice(hint - 1, hint)} />
                </aside>
              )}
            </div>
          </>
        )}
      </section>
    </Sheets>
  );
}
