import { smooth } from "./motion";
import { useState } from "react";
import s from "./Finds.module.css";
import { plates } from "../art/plates";
import type { Bookmark } from "../engine/bookReducer";

export type FindsProps = {
  secrets: Bookmark["secrets"];
  discover: (id: Bookmark["secrets"][number]) => void;
};
const updates = [
  "",
  "Уточняем время следующего уточнения",
  "Ближайший вылет — с автовокзала",
  "Просьба застегнуть ремни. Особенно на поворотах",
];

export function Departures({ secrets, discover }: FindsProps) {
  const [index, setIndex] = useState(secrets.includes("F01") ? 3 : 0);
  return (
    <div className={s.departures}>
      <button
        id="refresh-flight"
        aria-label="Обновить табло"
        onClick={() =>
          smooth(() => {
            if (index === 2) discover("F01");
            setIndex(Math.min(3, index + 1));
          })
        }
      >
        Обновить табло
      </button>
      <div aria-live="polite">
        {updates[index]}
        {index === 3 && (
          <div className={s.strip}>
            <svg
              viewBox="0 0 80 44"
              role="img"
              aria-label="Самолёт сложил крылья и уехал на колёсах"
            >
              <g stroke="#f4c575" strokeWidth="3" fill="#10353b">
                <circle cx="20" cy="37" r="5" />
                <circle cx="60" cy="37" r="5" />
              </g>
              <path fill="#fff2b8" d="M5 8H13L24 21H62Q84 30 68 32H18Z" />
              <path
                className={s.wing}
                fill="#d79140"
                d="M42 28L20 3H32L59 28Z"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
const actions = { F02: "Потянуть за закладку", F03: "Приглядеться к флакону" };
type Detail = keyof typeof actions;
export function Hotspots({
  secrets,
  open,
}: {
  secrets: FindsProps["secrets"];
  open: (id: Detail) => void;
}) {
  return (Object.keys(actions) as Detail[]).map((id) => {
    const [x, y] = plates.room.points[id];
    return (
      <button
        key={id}
        title={actions[id]}
        aria-label={actions[id]}
        className={s.spot}
        style={{ left: x * 100 + "%", top: y * 100 + "%" }}
        onClick={() => open(id)}
        data-found={secrets.includes(id)}
      />
    );
  });
}
export function DetailView({ id, repeat }: { id: Detail; repeat: boolean }) {
  const gin = id === "F02";
  return (
    <div className={s.detail}>
      <svg
        viewBox="0 0 240 76"
        role="img"
        aria-label={
          gin
            ? repeat
              ? "Джин подтянул книгу. На билете кофейное пятно"
              : "Джин прижал ленту лапой и подтянул книгу"
            : "Саша обернулась. Тоник смотрит ей в глаза и лапой сдвигает флакон ещё на миллиметр."
        }
      >
        <defs>
          <linearGradient id="amber" x2="1" y2="1">
            <stop stopColor="#ffecb0" />
            <stop offset=".6" stopColor="#ad460d" />
            <stop offset="1" stopColor="#ffcd74" />
          </linearGradient>
          <linearGradient id="fur" x2="0" y2="1">
            <stop stopColor="#975534" />
            <stop offset=".35" stopColor="#4e3025" />
            <stop offset="1" stopColor="#1c1a20" />
          </linearGradient>
        </defs>
        <path d="M4 60H236M30 64H210" stroke="#b58743" />
        {gin && repeat && (
          <g transform="translate(148 17) rotate(-9)">
            <path d="M0 0H68V38H0Z" fill="#ffefce" stroke="#bb8349" />
            <circle
              cx="42"
              cy="18"
              r="14"
              fill="#8e461632"
              stroke="#944e2399"
              strokeDasharray="62 3 18 2"
              strokeWidth="3"
            />
          </g>
        )}
        <g className={gin ? s.pull : s.push}>
          {gin ? (
            <g stroke="#aa772f" strokeWidth="2">
              <rect
                x="55"
                y="29"
                width="107"
                height="30"
                rx="6"
                fill="#083941"
              />
              <path d="M161 34H65Q57 44 65 54H161" fill="#ffdfa1" />
              <path d="M87 35L76 73L90 67L96 74L101 35" fill="#b12c1b" />
            </g>
          ) : (
            <g stroke="#995016" strokeWidth="2">
              <path d="M143 22H158V8H143Z" fill="#f4b14f" />
              <rect
                x="130"
                y="22"
                width="42"
                height="37"
                rx="6"
                fill="url(#amber)"
              />
              <path
                d="M136 49V28H164M147 11V17"
                stroke="#ffefac"
                fill="none"
                strokeWidth="3"
              />
            </g>
          )}
          <g
            transform={gin ? "translate(90 14)" : "translate(124 29)"}
            fill="url(#fur)"
            stroke="#1f1312"
            strokeWidth="1.5"
          >
            <path d="M-79 -8Q-65 -13 -39 -2L-23 0Q-9 -5 0 1Q10 8 6 15Q7 20 -1 20Q-5 25 -12 21Q-22 25 -29 17L-67 15Q-86 14 -79 -8Z" />
            <path
              d="M-2 20Q-5 14 -2 10M-12 21Q-16 15 -11 11M-42 -3L-35 9M-57 -6L-51 7"
              fill="none"
            />
          </g>
        </g>
        {!gin && (
          <>
            <g fill="url(#fur)" stroke="#432723" strokeWidth="1.4">
              <path d="M11 57Q5 39 14 24L11 4L29 15Q39 11 51 15L66 4L63 26Q72 53 46 58Z" />
              <path d="M15 10L19 22L25 17ZM62 10L59 22L54 17Z" fill="#ce8357" />
              <path
                d="M27 28Q37 23 44 30Q34 41 27 28M51 29Q58 21 63 26Q60 36 51 29"
                fill="#fbd668"
              />
              <g className={s.gaze} fill="#231819">
                <ellipse cx="39" cy="30" rx="2" ry="4" />
                <ellipse cx="60" cy="28" rx="2" ry="4" />
              </g>
              <path fill="#ec9564" d="M44 37L52 36L49 41Z" />
              <path
                d="M41 39L13 35M41 42L12 46M54 38L76 32M55 41L78 43"
                stroke="#ffdba4"
                strokeWidth=".8"
              />
            </g>
            <g className={s.turn} stroke="#582c21" strokeWidth="1.4">
              <path
                fill="#482322"
                d="M190 51Q185 43 191 32Q179 3 211 4Q237 5 232 42L235 52Q211 62 190 51"
              />
              <path
                fill="#f6ba83"
                d="M192 25Q205 21 211 13L220 33L214 37L219 54L202 55L202 46Q190 49 191 39L186 36L192 30Z"
              />
              <path fill="#7c2217" d="M189 59Q196 49 217 47L231 59Z" />
              <path d="M194 27L202 29M192 40L198 39" fill="none" />
              <circle cx="195" cy="29" r="1.5" />
              <circle cx="217" cy="36" r="3" fill="#eeb459" />
            </g>
          </>
        )}
      </svg>
      {gin
        ? "По мнению Джина, вы остановились на странице, на которой он лежит."
        : "Зрительный контакт установлен. Работа продолжается."}
    </div>
  );
}
