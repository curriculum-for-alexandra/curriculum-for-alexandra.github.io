import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type Dispatch,
} from "react";
import { pages, tasks, type Page } from "../content/book";
import {
  tableFor,
  inventory,
  tonicStories,
  type TonicId,
} from "../content/chapters/tonic";
import { loopScenes } from "../content/chapters/tonicLoops";
import { checkInventory, checkIndexes } from "../engine/tonic/goals";
import {
  checkLoop,
  checkFunction,
  declaration,
  sameFunction,
} from "../engine/tonic/loops";
import { start, playback, apply, type Frame } from "../engine/tonic/playback";
import { dataFor, methods, trialFor, type Table } from "../engine/tonic/trial";
import type { Progress } from "../engine/tonic/progress";
import type { Bookmark, bookReducer } from "../engine/bookReducer";
import { Vanity } from "../art/Vanity";
import { LessonEditor } from "./LessonEditor";
import { Sheets } from "./Sheets";
import { Paragraphs } from "./Elements";
import { TonicIndexes, insertItem } from "./TonicIndexes";
import { TonicLoop } from "./TonicLoop";
import b from "./Book.module.css";
import s from "./Tonic.module.css";

type Props = {
  heading: ReactNode;
  id: TonicId;
  book: Bookmark;
  go: (id: Page) => void;
  dispatch: Dispatch<Parameters<typeof bookReducer>[1]>;
};
const tips = {
  T01: (
    <>
      Как записать сразу несколько предметов? Массив хранит их по порядку.
      Квадратные скобки отмечают границы, запятые разделяют элементы. Нажми на
      предмет, чтобы добавить его.
    </>
  ),
  T02: (
    <>
      Длина равна числу элементов. Первый индекс равен нулю, последний — длине
      минус один. Попробуй <code>tonic.pushSlowly(items[0])</code>.
    </>
  ),
  T03: (
    <>
      Цикл <code>for…of</code> берёт значения из <code>items</code> по очереди.
      На каждом шаге <code>item</code> — текущий предмет. Всё в фигурных скобках
      повторяется для каждого.
    </>
  ),
  T04: (
    <>
      Щёлкни по двери. Условие читает <code>alexandra.isWatching</code> при
      каждой проверке. Тоник продолжает сдвигать вещи в любом случае.
    </>
  ),
  T05: (
    <>
      Команда <code>continue</code> пропускает остальные действия этого шага и
      переходит к следующему предмету. Кольцо после чашки тоже должно упасть.
    </>
  ),
  T06: (
    <>
      Замени одну команду. В отличие от <code>continue</code>, команда{" "}
      <code>break</code> останавливает весь цикл.
    </>
  ),
  T07: (
    <>
      Функция даёт опыту имя. Объявление ничего не запускает. При вызове
      параметр <code>items</code> получает переданный набор.
    </>
  ),
};
function starter(id: TonicId, second = false, fn?: string) {
  if (id === "T03" && !second) return "tonic.pushSlowly(items[0])";
  if (id === "T07")
    return second
      ? (fn ?? loopScenes.T07.starter).trimEnd() + "\n"
      : loopScenes.T07.starter + "conductExperiment(items)";
  return tasks[id].starter;
}
export function TonicSpread({ id, heading, book, go, dispatch }: Props) {
  const task = tasks[id];
  const p: Progress = book.tonic?.[id] ?? { code: starter(id) };
  const { code, second = false } = p;
  const items = p.table ?? tableFor(id, second);
  const [frame, setFrame] = useState<Frame>(() => ({
    ...start,
    fallen: p.fallen ?? [],
  }));
  const [playing, play] = useState(false);
  const [hint, setHint] = useState(0);
  const [feedback, tell] = useState("");
  const [trial, setTrial] = useState<Table | null>(null);
  const [comparison, setComparison] = useState("");
  const next = useRef<(() => Frame) | null>(null);
  const watching = useRef(!!p.watching);
  const simple = id === "T01" || id === "T02";
  const manual = id === "T03" && !second;
  const table = trial ?? { items, frame, watching: !!p.watching };
  function save(changes: Partial<Progress>, ran = false, success = false) {
    dispatch({
      type: "tonic",
      id,
      progress: { ...p, ...changes },
      ran,
      success,
    });
  }
  function reset(changes: Partial<Progress> = {}) {
    next.current = null;
    play(false);
    setFrame(start);
    tell("");
    setComparison("");
    save({ fallen: [], complete: false, ...changes });
  }
  function edit(text: string) {
    reset({ code: text });
  }
  function extend() {
    setHint(0);
    reset({
      second: true,
      table: undefined,
      code:
        id === "T03" && p.complete ? code : starter(id, true, p.firstFunction),
    });
  }
  function toggle() {
    if (trial) return setTrial({ ...trial, watching: !trial.watching });
    watching.current = !watching.current;
    save({ watching: watching.current });
  }
  function runSimple() {
    tell("");
    if (id === "T01") {
      const r = checkInventory(code);
      setFrame({ ...start, error: r.error });
      if (!r.error)
        tell(
          !r.table
            ? "Объяви массив предметов."
            : r.done
              ? "Всё на месте."
              : "Пока здесь не весь набор. Нужны два кольца и два флакона.",
        );
      save({ table: r.table ?? items, complete: r.done }, !r.error, r.done);
    } else {
      const r = checkIndexes(code, { length: !!p.length, flask: !!p.flask });
      const f = r.steps.reduce((a, step) => apply(a, step, items), start);
      setFrame({ ...f, error: r.error });
      tell(
        [
          r.steps
            .flatMap((st) =>
              st.type === "value"
                ? [
                    typeof st.value === "object" && st.value.kind === "array"
                      ? JSON.stringify(st.value.items)
                      : (JSON.stringify(st.value) ?? "undefined"),
                  ]
                : [],
            )
            .join(" · "),
          r.comment,
        ]
          .filter(Boolean)
          .join("\n"),
      );
      save(
        { ...r.goals, fallen: f.fallen, complete: r.done },
        !r.error,
        r.done && !r.error,
      );
    }
  }
  function finish(f: Frame) {
    play(false);
    if (f.error || simple) return;
    const left = items.filter((_, i) => !f.fallen.includes(i));
    const summary = left.length
      ? "На столике · " + left.join(", ")
      : "Столик пуст.";
    if (comparison) {
      tell(summary);
      return;
    }
    let success = false;
    let note = "";
    const progress: Partial<Progress> = { fallen: f.fallen };
    if (id === "T07") {
      const fn = declaration(code);
      const calls = checkFunction(code);
      if (!fn || (!calls.first && !calls.second))
        note =
          "Объявление само ничего не запускает. Вызови функцию и передай ей набор.";
      else if (
        !second &&
        calls.first &&
        !calls.second &&
        left.join() === "Кофе"
      ) {
        progress.firstFunction = fn.text;
        note = "Кофе уцелел. Теперь проведи второй опыт.";
      } else if (
        second &&
        calls.second &&
        !calls.first &&
        !left.length &&
        p.firstFunction &&
        sameFunction(p.firstFunction, fn.text)
      )
        success = true;
      else
        note = second
          ? "Сохрани прежнюю функцию и передай ей otherItems."
          : "В первом опыте вызови функцию только для items.";
    } else {
      const expected =
        id === "T06"
          ? items.slice(0, items.indexOf("Кофе")).map((_, i) => i)
          : items.flatMap((item, i) =>
              id === "T05" && item === "Кофе" ? [] : [i],
            );
      success = checkLoop(id, code) && expected.join() === f.fallen.join();
      if (!success) {
        if (manual && f.fallen.length === 4)
          note = "Получилось. А если предметов станет больше?";
        else
          note =
            id === "T04"
              ? "Проверь оба случая. Взгляд нужен до толчка, невинный вид — после."
              : id === "T05"
                ? "Пропусти только кофе с помощью continue."
                : id === "T06"
                  ? "Останови цикл на кофе с помощью break."
                  : "Попробуй for…of и невинный вид после каждого падения.";
      } else if (id === "T06")
        note =
          p.prediction === "Останется"
            ? "Прогноз подтвердился."
            : "Кольцо осталось. До него цикл не дошёл.";
    }
    tell([summary, note].join(" "));
    save({ ...progress, complete: success }, true, success);
  }
  function step() {
    if (!next.current) return;
    const f = next.current();
    setFrame(f);
    if (f.finished) {
      next.current = null;
      finish(f);
    }
  }
  function launch(auto: boolean, compare = "") {
    if (simple) return runSimple();
    if (id === "T06" && !p.prediction) {
      tell("Сначала выбери прогноз для последнего кольца.");
      return;
    }
    if (!next.current || compare) {
      tell("");
      setComparison(compare);
      setFrame(start);
      next.current = playback(compare || code, items, {
        data: dataFor(id, items),
        methods: methods(id),
        isWatching: () => watching.current,
      });
    }
    if (auto) play(true);
    else step();
  }
  useEffect(() => {
    if (!playing || trial) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = frame.moving
      ? 1100
      : frame.cat === "look" || frame.cat === "innocent"
        ? 440
        : 220;
    const timer = setTimeout(step, still ? 0 : delay);
    return () => clearTimeout(timer);
  });
  const experiment = {
    ...trialFor(id, code, table, setTrial),
    enter: () => {
      play(false);
      setTrial({ ...table });
    },
    leave: () => setTrial(null),
  };
  const story = simple
    ? tonicStories[id]
    : p.complete && loopScenes[id].after.length
      ? loopScenes[id].after
      : id === "T03" && manual && p.fallen?.length !== 4
        ? ["Тоник аккуратно положил лапу на первое кольцо."]
        : loopScenes[id].before;
  const solution = manual
    ? inventory.map((_, i) => "tonic.pushSlowly(items[" + i + "])").join("\n")
    : id === "T07"
      ? starter(id, second, p.firstFunction) +
        (second
          ? (declaration(p.firstFunction ?? "")?.name ?? "conductExperiment") +
            "(otherItems)"
          : "")
      : task.example;
  const hints = manual
    ? ["Начни с первого кольца.", "Повтори строку для индексов 1, 2 и 3."]
    : task.hints;
  const view = table.frame;
  const name = id === "T07" && second ? "otherItems" : "items";
  return (
    <Sheets heading={heading}>
      <article className={s.left} data-watch={id === "T04"}>
        <Vanity
          {...table}
          trial={!!trial}
          watch={id === "T04" ? toggle : undefined}
          insert={
            id === "T01" && !trial
              ? (n) => edit(insertItem(code, n))
              : undefined
          }
        />
        {id === "T04" && (
          <div className={s.info}>
            <button onClick={toggle} aria-pressed={table.watching}>
              {table.watching ? "Саша выходит" : "Саша входит"}
            </button>
            <code>alexandra.isWatching = {String(table.watching)}</code>
          </div>
        )}
        {(id !== "T01" || trial || p.table) && (
          <div className={s.array} aria-label="Данные опыта">
            <code>const {name} = [</code>
            {table.items.map((item, i) => (
              <span key={i} className={view.index === i ? s.lit : ""}>
                <b aria-label={"Индекс " + i}>{i}</b> {JSON.stringify(item)}
                {i < table.items.length - 1 ? "," : ""}
              </span>
            ))}
            <code>]</code>
          </div>
        )}
        <div aria-live="polite" className={s.info}>
          {view.parameter && (
            <div>
              {view.parameter}
              {second && id === "T07" ? " · из otherItems" : ""}
            </div>
          )}
          {view.current && <code>{view.current}</code>}
          {view.jump && (
            <div>
              {view.jump === "break"
                ? "break · выход из цикла"
                : "continue · к следующему предмету"}
            </div>
          )}
          {view.cat !== "idle" && !view.finished && (
            <div>
              {view.cat === "look"
                ? "Тоник смотрит на Сашу."
                : view.cat === "push"
                  ? "Тоник тянется лапой."
                  : "Тоник принимает невинный вид."}
            </div>
          )}
          {!!view.fallen.length && (
            <div>
              На полу · {view.fallen.map((i) => table.items[i]).join(", ")}
            </div>
          )}
        </div>
        {story.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
        {id === "T01" && (
          <p className={s.caption}>
            Александра открыла CosmoScript на красной закладке. «О способах
            хранения нескольких предметов в одном месте. Примечание. Автор не
            несёт ответственности за их дальнейшую сохранность».
          </p>
        )}
        {id === "T03" && second && (
          <p className={s.caption}>
            О пользе повторения. В особенности автоматического.
          </p>
        )}
      </article>
      <section className={b.right + " " + s.right}>
        {id === "T07" && <small>Даны два массива · items и otherItems</small>}
        {id === "T01" && <code>const item = "Кольцо"</code>}
        {!manual && <p>{tips[id]}</p>}
        <p className={s.caption}>
          {p.complete
            ? "Опыт завершён."
            : manual
              ? "Столкни все четыре предмета. Добавь или продублируй строки."
              : id === "T07"
                ? second
                  ? "Вызови ту же функцию для otherItems."
                  : "Первый опыт. Запусти функцию для items."
                : task.prompt}
        </p>
        <LessonEditor
          page={id}
          experiment={experiment}
          value={code}
          change={edit}
          restore={() => save(p)}
          active={!comparison && frame.line ? frame.line - 1 : undefined}
          error={frame.error}
          run={() => (playing ? play(false) : launch(true))}
        >
          <div className={s.actions}>
            <button
              className={b.primary + " " + s.major}
              onClick={() => (playing ? play(false) : launch(true))}
            >
              {playing
                ? "Пауза"
                : next.current
                  ? "Продолжить выполнение"
                  : "Выполнить"}
            </button>
            {p.complete && (
              <button
                className={b.primary + " " + s.major}
                onClick={() => go(pages[id].next)}
              >
                Продолжить
              </button>
            )}
          </div>
          {simple ? (
            <TonicIndexes id={id} progress={p} edit={edit} />
          ) : (
            <TonicLoop
              id={id}
              p={p}
              step={() => launch(false)}
              playing={playing}
              reset={() => reset()}
              extend={extend}
              compare={(src) => launch(true, src)}
              predict={(prediction) => save({ prediction })}
            />
          )}
          {comparison && (
            <div>
              Сравнение ·{" "}
              <code>
                {comparison.includes("continue")
                  ? "continue"
                  : comparison.includes("break")
                    ? "break"
                    : "Без условия"}
              </code>
            </div>
          )}
          <div
            aria-live="polite"
            className={s.info}
            style={{ whiteSpace: "pre-line" }}
          >
            {feedback || (!simple && view.message)}
          </div>
          <div className={s.actions}>
            <button
              onClick={() => {
                if (hint === 2) edit(solution);
                setHint((hint + 1) % 4);
              }}
            >
              {
                ["Подсказка", "Ещё подсказка", "Показать решение", "Скрыть"][
                  hint
                ]
              }
            </button>
            <button
              onClick={() => {
                setHint(0);
                reset({ code: starter(id, second, p.firstFunction) });
              }}
            >
              Вернуть пример
            </button>
            <button onClick={() => dispatch({ type: "skip", id })}>
              Пропустить
            </button>
          </div>
          {hint > 0 && (
            <aside>
              <Paragraphs lines={hints.slice(0, hint)} />
            </aside>
          )}
        </LessonEditor>
      </section>
    </Sheets>
  );
}
