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
import { Paragraphs, Rule } from "./Elements";
import { smooth } from "./motion";
import { Sheets } from "./Sheets";
import b from "./Book.module.css";
import s from "./FirstWord.module.css";

type Props = {
  heading: ReactNode;
  book: Bookmark;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
  go: (page: Page) => void;
  listen: () => void;
};
const start = "kirill";

export function FirstWord({ heading, book, dispatch, go, listen }: Props) {
  const done = book.done.includes("P01");
  const state: KirillState = book.kirill ?? {
    ...freshKirill,
    // Старая закладка: задание уже выполнено в прежней версии разворота.
    opened: done || !!book.ticketLine,
    dot: done || !!book.ticketLine,
    demo: done && !book.ticketLine,
  };
  const source =
    state.draft ??
    (done || book.ticketLine ? speechCode(book.ticketLine ?? sample) : start);
  const [error, setError] = useState("");
  const [hint, setHint] = useState(0);
  const [reread, setReread] = useState(false);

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
    commit({ ...result.state, draft, demo });
    if (result.egg) {
      live.current.secrets = [...secrets, result.egg];
      dispatch({ type: "discover", id: result.egg });
    }
    if (command.type === "call" && command.name === "say")
      dispatch({ type: "run", id: "P01", result: say(command.arg!, demo) });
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

  function nextHint() {
    if (hint === 2) edit(speechCode(sample), true);
    setHint(Math.min(3, hint + 1));
  }
  const intro = !state.opened || reread;
  const reaction = state.reaction;

  if (intro)
    return (
      <Sheets heading={heading}>
        <article>
          <div className={b.scene + " " + s.opening}>
            <Journey stage="P01" />
          </div>
          <div className={b.story}>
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
              smooth(() => {
                setReread(false);
                commit({ ...live.current.state, opened: true });
              }, "forward")
            }
          >
            Заглянуть в книгу
          </button>
        </section>
      </Sheets>
    );

  return (
    <Sheets heading={heading}>
      <article className={s.left}>
        <KirillFigure standing={state.standing} />
        <div className={s.stage} aria-live="polite">
          {reaction && (
            <>
              <code>{reaction.code}</code>
              <div
                className={
                  reaction.kind === "speech"
                    ? b.speech
                    : reaction.kind === "thought"
                      ? s.thought
                      : reaction.kind === "value"
                        ? s.value
                        : s.action
                }
                data-kind={reaction.kind}
              >
                {reaction.text}
              </div>
              {reaction.comment && <p>{reaction.comment}</p>}
              {reaction.egg && <p className={s.egg}>{reaction.egg}</p>}
            </>
          )}
          {done && (
            <div className={s.ending}>
              <Paragraphs lines={ending} />
              <button
                onClick={(e) => {
                  e.currentTarget.focus();
                  listen();
                }}
              >
                Послушать, о чём они говорили
              </button>
            </div>
          )}
        </div>
        {!done && hint > 0 && (
          <aside className={s.hints}>
            <Paragraphs lines={hints.slice(0, hint)} />
          </aside>
        )}
        <button onClick={() => smooth(() => setReread(true))}>
          Перечитать сцену
        </button>
      </article>
      <section className={b.right + " " + s.right}>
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
              <code>kirill.name</code> · <code>kirill.standUp()</code>
            </p>
          )}
        </div>
        <Rule />
        {!state.dot && (
          <p>
            Поставь точку после kirill, чтобы узнать, что с ним можно делать.
          </p>
        )}
        <Editor
          page="P01"
          value={source}
          change={(text) => edit(text)}
          run={run}
          error={error}
        />
        <button className={done ? "" : b.primary} onClick={() => smooth(run)}>
          Выполнить
        </button>
        <Rule />
        {!done && <p className={s.task}>{task}</p>}
        <div className={b.secondary}>
          <button onClick={() => smooth(() => edit(start))}>
            Вернуть пример
          </button>
          {!done && (
            <>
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
              <button onClick={() => dispatch({ type: "skip", id: "P01" })}>
                Пропустить
              </button>
            </>
          )}
        </div>
        {done && (
          <button className={b.primary} onClick={() => go(pages.P01.next)}>
            Продолжить
          </button>
        )}
      </section>
    </Sheets>
  );
}
