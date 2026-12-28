import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { createPortal, flushSync } from "react-dom";
import type { Page } from "../content/book";
import {
  accept,
  complete,
  type Completion,
  type Suggestion,
} from "../world/complete";
import type { Environment } from "../world/scene";
import s from "./Editor.module.css";

const kinds = {
  property: "Свойство",
  method: "Метод",
  object: "Объект",
  variable: "Переменная",
  function: "Функция",
};
const types = {
  string: "строка",
  number: "число",
  boolean: "логическое значение",
};

// Подсветка уже повторяет текст поля, поэтому курсор измеряется по ней.
function caretRect(layer: HTMLElement, caret: number) {
  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  let left = caret;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent!.length;
    if (
      left < length ||
      (left === length && !node.textContent?.endsWith("\n"))
    ) {
      const range = document.createRange();
      range.setStart(node, Math.max(0, left - 1));
      range.setEnd(node, left || 1);
      const rect = range.getBoundingClientRect();
      return left ? rect : new DOMRect(rect.left, rect.top, 0, rect.height);
    }
    left -= length;
  }
  return layer.getBoundingClientRect();
}

type Props = {
  value: string;
  change: (value: string) => void;
  page?: Page;
  env?: Environment;
  field: RefObject<HTMLTextAreaElement | null>;
  layer: RefObject<HTMLPreElement | null>;
};
export function useCompletion({
  value,
  change,
  page,
  env,
  field,
  layer,
}: Props) {
  const [open, setOpen] = useState<Completion & { caret: number }>();
  const [index, setIndex] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  // Список прокручивают клавиши, а под мышью он остаётся на месте.
  const follow = useRef(true);
  const pointer = useRef("");
  const id = useId();
  const close = () => setOpen(undefined);

  function update(text: string, caret: number, manual = false) {
    const found = page && complete(text, caret, page, env, manual);
    follow.current = true;
    if (!open) pointer.current = "";
    setIndex(0);
    setOpen(found ? { ...found, caret } : undefined);
  }
  function choose(item: Suggestion) {
    const next = accept(value, open!, item);
    if (next.value.length > 4096) return close();
    flushSync(() => {
      change(next.value);
      close();
    });
    field.current!.focus();
    field.current!.setSelectionRange(next.caret, next.caret);
  }
  function key(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!page) return false;
    if (e.ctrlKey && e.code === "Space") {
      e.preventDefault();
      update(value, e.currentTarget.selectionStart, true);
      return true;
    }
    if (!open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
    const count = open.items.length;
    follow.current = true;
    if (e.key === "ArrowDown") setIndex((index + 1) % count);
    else if (e.key === "ArrowUp") setIndex((index + count - 1) % count);
    else if (e.key === "Enter" || e.key === "Tab") choose(open.items[index]);
    else if (e.key === "Escape") close();
    else {
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) close();
      return false;
    }
    e.preventDefault();
    return true;
  }

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const menu = box.current!;
      const at = caretRect(layer.current!, open!.caret);
      const list = menu.querySelector("ul")!;
      const under = innerHeight - at.bottom - 12;
      // Под курсором меню не закрывает объяснение: сначала сжимаем список.
      const flip = under < 150 && at.top > under;
      const footer = menu.offsetHeight - list.offsetHeight;
      const room = (flip ? at.top - 12 : under) - footer;
      list.style.maxHeight = Math.max(30, Math.min(232, room)) + "px";
      const x = Math.min(at.right, innerWidth - menu.offsetWidth - 8);
      const y = flip ? at.top - menu.offsetHeight - 4 : at.bottom + 4;
      menu.style.left = Math.max(8, x) + "px";
      menu.style.top = Math.max(8, y) + "px";
    }
    const input = field.current!;
    // WebKit can delay scrolling to the last line until after selectionchange.
    if (open.caret === value.length && input.scrollHeight > input.clientHeight)
      input.scrollTop = input.scrollHeight;
    layer.current!.scrollTop = input.scrollTop;
    place();
    // The paper may be rescaled after the editor changes height.
    const observer = new ResizeObserver(place);
    observer.observe(layer.current!);
    const paper = layer.current!.closest("[data-side]")?.parentElement;
    if (paper) observer.observe(paper);
    addEventListener("resize", place);
    const moved = () => {
      const t = field.current;
      if (
        t?.selectionStart !== open.caret ||
        t.selectionEnd !== open.caret ||
        t.value !== value
      )
        setOpen(undefined);
    };
    const scroll = (e: Event) => {
      if (!box.current || box.current.contains(e.target as Node)) return;
      if (e.target === field.current && field.current)
        layer.current!.scrollTop = field.current.scrollTop;
      place();
      const at = caretRect(layer.current!, open!.caret);
      const bounds = field.current!.getBoundingClientRect();
      if (
        e.target === field.current &&
        (at.bottom < bounds.top || at.top > bounds.bottom)
      )
        setOpen(undefined);
    };
    document.addEventListener("selectionchange", moved);
    addEventListener("scroll", scroll, true);
    return () => {
      observer.disconnect();
      removeEventListener("resize", place);
      document.removeEventListener("selectionchange", moved);
      removeEventListener("scroll", scroll, true);
    };
  }, [open, index, layer, field, value]);
  useLayoutEffect(() => {
    if (!follow.current) return;
    box.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [index, open]);

  const list =
    open &&
    createPortal(
      <div
        className={s.menu}
        ref={box}
        // Фокус остаётся в редакторе при выборе мышью.
        onMouseDown={(e) => e.preventDefault()}
      >
        <ul id={id} role="listbox" aria-label="Подсказки CosmoScript">
          {open.items.map((item, i) => (
            <li
              key={item.name}
              id={id + item.name}
              role="option"
              aria-selected={i === index}
              data-kind={item.kind}
              title={kinds[item.kind]}
              onMouseMove={(e) => {
                // Браузер шлёт это событие и тогда, когда список появился или
                // сдвинулся под неподвижной мышью. Такие случаи не считаются.
                const at = e.screenX + " " + e.screenY;
                const before = pointer.current;
                pointer.current = at;
                if (!before || at === before) return;
                follow.current = false;
                setIndex(i);
              }}
              onClick={() => choose(item)}
            >
              <i aria-hidden="true">{item.parameters ? "ƒ" : "◆"}</i>
              {item.name}
              {item.parameters ? "()" : ""}
            </li>
          ))}
        </ul>
        <p aria-live="polite">
          {kinds[open.items[index].kind]}
          {open.items[index].type &&
            " · " + types[open.items[index].type!]}.{" "}
          {open.items[index].description}
        </p>
      </div>,
      document.body,
    );
  return {
    list,
    key,
    update,
    close,
    attributes: page
      ? {
          "aria-expanded": !!open,
          "aria-autocomplete": "list" as const,
          "aria-controls": open ? id : undefined,
          "aria-activedescendant": open
            ? id + open.items[index].name
            : undefined,
        }
      : {},
  };
}
