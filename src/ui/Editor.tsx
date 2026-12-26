import type { Environment } from "../world/scene";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { smooth } from "./motion";
import s from "./Editor.module.css";
import { useCompletion } from "./Completion";
import type { Page } from "../content/book";

export function Syntax({ text }: { text: string }) {
  const parts = text.split(
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\b(?:if|else|let|const|typeof|function|for|of|continue|break|true|false|\d+)\b|[a-zA-Z_$][\w$]*(?=\s*\())/g,
  );
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const kind = part.startsWith("/")
      ? s.comment
      : /^['"]/.test(part)
        ? s.string
        : /^(true|false|\d+)$/.test(part)
          ? s.literal
          : /^(if|else|let|const|typeof|function|for|of|continue|break)$/.test(
                part,
              )
            ? s.keyword
            : s.method;
    return (
      <span key={i} className={kind}>
        {part}
      </span>
    );
  });
}
type Props = {
  value: string;
  change: (text: string) => void;
  run: () => void;
  error?: string;
  active?: number;
  /** Включает автодополнение для объектов этой страницы. */
  page: Page;
  env?: Environment;
  input?: RefObject<HTMLTextAreaElement | null>;
};
export function Editor({
  value,
  change,
  run,
  error,
  active,
  page,
  env,
  input,
}: Props) {
  const layer = useRef<HTMLPreElement>(null);
  const own = useRef<HTMLTextAreaElement>(null);
  const field = input ?? own;
  const composing = useRef(false);
  useLayoutEffect(() => {
    if (active === undefined || !layer.current || !field.current) return;
    const row = layer.current.children[active] as HTMLElement | undefined;
    if (!row) return;
    const t = field.current;
    if (
      row.offsetTop < t.scrollTop ||
      row.offsetTop + row.offsetHeight > t.scrollTop + t.clientHeight
    )
      t.scrollTop = Math.max(0, row.offsetTop - t.clientHeight / 3);
    layer.current.scrollTop = t.scrollTop;
  }, [active, field]);
  const first = useRef(true);
  const menu = useCompletion({ value, change, page, env, field, layer });
  return (
    <>
      <div className={s.editor}>
        <pre aria-hidden="true" ref={layer}>
          {value.split("\n").map((line, i) => (
            <span key={i} className={active === i ? s.active : undefined}>
              <Syntax text={line} />
              {"\n"}
            </span>
          ))}
        </pre>
        <textarea
          aria-label="Код CosmoScript"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          maxLength={4096}
          value={value}
          aria-invalid={!!error}
          onScroll={(e) => {
            if (layer.current)
              layer.current.scrollTop = e.currentTarget.scrollTop;
          }}
          ref={field}
          {...menu.attributes}
          onClick={(e) => {
            menu.close();
            // Первое касание ставит курсор после имени объекта.
            const at = e.currentTarget.selectionStart;
            if (
              page === "P01" &&
              first.current &&
              value === "kirill" &&
              at === e.currentTarget.selectionEnd
            )
              e.currentTarget.setSelectionRange(value.length, value.length);
            // Нетронутая запись с точкой сразу показывает, что умеет объект.
            if (first.current && page === "V03" && value === "marshrutka.") {
              e.currentTarget.setSelectionRange(value.length, value.length);
              menu.update(value, value.length);
            }
            first.current = false;
          }}
          onBlur={menu.close}
          onCompositionStart={() => {
            composing.current = true;
            menu.close();
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onChange={(e) => {
            change(e.target.value);
            if (!composing.current)
              menu.update(e.target.value, e.target.selectionStart);
          }}
          onKeyDown={(e) => {
            if (composing.current || e.nativeEvent.isComposing || menu.key(e))
              return;
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              menu.close();
              smooth(run);
            }
          }}
        />
      </div>
      {menu.list}
      {error && (
        <p className={page === "P01" ? s.gentle : s.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
