import { smooth } from "./motion";
import s from "./Book.module.css";
import { plates } from "../art/plates";
import { useState } from "react";
import { Hotspots, DetailView, type FindsProps } from "./Finds";
import { cats } from "../engine/exercises";
export function Rule() {
  return (
    <div className={s.rule} aria-hidden="true">
      ◆
    </div>
  );
}
export function Halves({ label }: { label: string }) {
  return (
    <div className={s.halves} role="img" aria-label={label}>
      <i />
      <i />
    </div>
  );
}
/** Код внутри текста отмечен обратными кавычками. */
export function Rich({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 ? (
      <code key={i} className={s.term}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}
export function Paragraphs({ lines }: { lines: string[] }) {
  return lines.map((line) => (
    <p key={line}>
      <Rich text={line} />
    </p>
  ));
}
export function Room({
  labels,
  finds,
}: {
  labels: boolean;
  finds?: FindsProps;
}) {
  const [detail, setDetail] = useState<{
    id: "F02" | "F03";
    repeat: boolean;
    key: number;
  }>();
  const { src, alt, width, height } = plates.room;
  return (
    <>
      <div className={s.room}>
        <img {...{ src, alt, width, height }} />
        {labels && cats.map((cat) => <span key={cat}>{cat}</span>)}
        {finds && (
          <Hotspots
            secrets={finds.secrets}
            open={(id) =>
              smooth(() => {
                setDetail({
                  id,
                  repeat: finds.secrets.includes(id),
                  key: (detail?.key ?? 0) + 1,
                });
                finds.discover(id);
              })
            }
          />
        )}
      </div>
      {finds && (
        <div aria-live="polite">
          {detail && (
            <DetailView
              key={detail.key}
              id={detail.id}
              repeat={detail.repeat}
            />
          )}
        </div>
      )}
    </>
  );
}
