import { inventory } from "../content/chapters/tonic";
import type { Progress } from "../engine/tonic/progress";
import s from "./Tonic.module.css";
export function insertItem(code: string, name: string) {
  const at = code.lastIndexOf("]");
  if (at < 0) return code;
  const head = code.slice(0, at).trimEnd();
  const next =
    head +
    (/[,[]$/.test(head) ? "" : ",") +
    "\n  " +
    JSON.stringify(name) +
    "\n" +
    code.slice(at);
  return next.length > 4096 ? code : next;
}
export function TonicIndexes({
  id,
  progress,
  edit,
}: {
  id: "T01" | "T02";
  progress: Progress;
  edit: (code: string) => void;
}) {
  if (id === "T02")
    return (
      <p>
        {progress.length ? "✓" : "○"} длина · {progress.flask ? "✓" : "○"}{" "}
        первый флакон
      </p>
    );
  return (
    <div className={s.actions}>
      {inventory.slice(2).map((name) => (
        <button
          key={name}
          disabled={progress.code.includes(name)}
          onClick={() => edit(insertItem(progress.code, name))}
        >
          + {name}
        </button>
      ))}
    </div>
  );
}
