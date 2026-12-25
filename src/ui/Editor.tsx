import { useRef } from "react";
import { smooth } from "./motion";
import s from "./Editor.module.css";

export function Syntax({ text }: { text: string }) {
  const parts = text.split(
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\b(?:if|else|let|const|typeof|true|false|\d+)\b|[a-zA-Z_$][\w$]*(?=\s*\())/g,
  );
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const kind = part.startsWith("/")
      ? s.comment
      : /^['"]/.test(part)
        ? s.string
        : /^(true|false|\d+)$/.test(part)
          ? s.literal
          : /^(if|else|let|const|typeof)$/.test(part)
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
  speech?: boolean;
  active?: number;
};
export function Editor({ value, change, run, error, speech, active }: Props) {
  const layer = useRef<HTMLPreElement>(null);
  const first = useRef(true);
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
          aria-label={
            speech ? "Код CosmoScript — реплика Кирилла" : "Код CosmoScript"
          }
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
          onClick={(e) => {
            if (
              speech &&
              first.current &&
              value === 'kirill.say("")' &&
              e.currentTarget.selectionStart === e.currentTarget.selectionEnd
            )
              e.currentTarget.setSelectionRange(
                value.length - 2,
                value.length - 2,
              );
            first.current = false;
          }}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              smooth(run);
            }
          }}
        />
      </div>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}
