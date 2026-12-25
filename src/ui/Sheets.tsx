import type { ReactNode } from "react";
import s from "./Book.module.css";

export function Sheets({
  heading,
  children,
  airport = false,
}: {
  heading: ReactNode;
  children: [ReactNode, ReactNode];
  airport?: boolean;
}) {
  const [story, exercise] = children;
  return (
    <>
      <div className={s.sheet} data-side="left">
        {airport ? heading : story}
      </div>
      <div className={s.sheet} data-side="right">
        <div className={s.vine} />
        <div className={s.ribbon} />
        {airport ? (
          story
        ) : (
          <>
            {heading}
            {exercise}
          </>
        )}
      </div>
    </>
  );
}
