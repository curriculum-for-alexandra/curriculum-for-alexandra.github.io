import type { CSSProperties } from "react";
import type { Frame } from "../engine/tonic/playback";
import s from "./Vanity.module.css";

function Treasure({ label }: { label: string }) {
  const value = label.toLowerCase();
  const second = value.includes("ещё");
  return (
    <svg
      viewBox="0 0 64 74"
      aria-hidden="true"
      stroke="#592e15"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <ellipse cx="32" cy="66" rx="26" ry="5" fill="#42190199" stroke="none" />
      {value.includes("кольцо") ? (
        <g transform={second ? "rotate(14 30 55)" : "rotate(-10 30 55)"}>
          <ellipse
            cx="32"
            cy="55"
            rx="21"
            ry="10"
            fill="none"
            strokeWidth="9"
          />
          <ellipse
            cx="32"
            cy="55"
            rx="21"
            ry="10"
            fill="none"
            stroke="#f8b533"
            strokeWidth="6"
          />
          <ellipse
            cx="32"
            cy="53"
            rx="21"
            ry="10"
            fill="none"
            stroke="#fff9b0"
            strokeWidth="2"
          />
          <path
            d="M20 46L24 34H40L44 46L32 55Z"
            fill={second ? "#025582" : "#a22223"}
            stroke="gold"
            strokeWidth="3"
          />
          <path d="M24 42L32 36L28 45Z" fill="white" stroke="none" />
        </g>
      ) : value.includes("флакон") ? (
        <g>
          <path d="M22 16L17 6L32 2L47 6L42 16Z" fill="#f4ce95" />
          <path d="M24 14H40V29H24Z" fill="#fff0ad" />
          <rect
            x="18"
            y="17"
            width="28"
            height="8"
            rx="4"
            fill="#b56b13"
            stroke="#ffe297"
          />
          <rect
            x="8"
            y="26"
            width="48"
            height="40"
            rx={second ? 19 : 6}
            fill={second ? "#763252" : "#bf640d"}
            stroke="#ffda90"
            strokeWidth="3"
          />
          <path
            d="M14 54Q13 31 25 31"
            fill="none"
            stroke="#fff6da"
            strokeWidth="4"
          />
          <path d="M32 35L42 46L32 57L22 46Z" fill="#ffdd82" />
        </g>
      ) : value === "кофе" ? (
        <g fill="#ffe9b8">
          <ellipse cx="31" cy="60" rx="30" ry="8" />
          <circle
            cx="53"
            cy="41"
            r="9"
            fill="none"
            stroke="#ffebc1"
            strokeWidth="5"
          />
          <path d="M6 30Q8 62 28 61Q49 62 51 30Z" />
          <ellipse
            cx="28"
            cy="30"
            rx="22"
            ry="7"
            fill="#351710"
            stroke="#ffebc1"
            strokeWidth="4"
          />
          <path d="M28 40L34 48L28 55L22 48Z" fill="#ae3417" />
        </g>
      ) : value === "ластик" ? (
        <g transform="rotate(-16 32 54)">
          <rect x="9" y="39" width="46" height="24" rx="4" fill="#ead6b3" />
          <path d="M25 39H46V63H25Z" fill="#477b88" />
        </g>
      ) : (
        <g transform="rotate(-38 32 47)">
          <path d="M2 47L14 41H61V53H14Z" fill="#ffe6a1" />
          <path
            d="M15 41H60V53H15Z"
            fill={value === "ручка" ? "#235494" : "#ebaa35"}
          />
          <path d="M17 44H57" stroke="#fff5d3" />
        </g>
      )}
    </svg>
  );
}

type Props = {
  items: string[];
  frame: Frame;
  insert?: (name: string) => void;
  watch?: () => void;
  watching: boolean;
  trial: boolean;
};
export function Vanity({
  items,
  frame,
  insert,
  watch,
  watching,
  trial,
}: Props) {
  const x = (i: number) => 12 + (76 * (i + 0.5)) / items.length;
  const pos =
    frame.index !== undefined && items[frame.index] !== undefined
      ? x(frame.index)
      : 53;
  return (
    <div className={s.stage} aria-label="Туалетный столик Тоника">
      {watch && (
        <button
          className={s.door}
          aria-label="Дверь в комнату"
          aria-pressed={watching}
          onClick={watch}
        >
          {watching && (
            <svg viewBox="0 0 80 144" aria-hidden="true">
              <path
                d="M26 52C12 48 20 36 14 32Q12 19 24 12Q33 2 44 12Q58 12 55 31L60 39L54 41Q55 53 42 51L44 62L26 60Z"
                fill="#432219"
                stroke="#ffd57b"
              />
              <path
                d="M27 53Q4 61 11 92L17 99L6 142H64L51 94Q56 67 44 55L37 66Z"
                fill="#681e24"
                stroke="#ffc078"
                strokeWidth="2"
              />
              <path
                d="M14 76L35 99L54 79L58 87L36 109L12 92Z"
                fill="#8e3024"
                stroke="#de9145"
              />
              <path
                d="M39 74L55 80L72 68L67 88L54 98L37 90Z"
                fill="#14463f"
                stroke="#ffcc75"
                strokeWidth="2"
              />
            </svg>
          )}
        </button>
      )}
      <div
        role="img"
        aria-label={
          frame.cat === "look"
            ? "Тоник смотрит на Сашу"
            : frame.cat === "push"
              ? "Тоник тянется лапой"
              : "Невинный вид Тоника"
        }
        className={s.cat}
        data-pose={frame.cat}
        style={{ left: (frame.cat === "look" ? Math.max(43, pos) : pos) + "%" }}
      />
      {items.map((item, i) => {
        const fallen = frame.fallen.includes(i);
        const props = {
          className: s.item,
          style: {
            left: x(i) + "%",
            width: Math.min(10, 69 / items.length) + "%",
          } as CSSProperties,
          "data-fallen": fallen,
          "data-active": frame.index === i,
          title: item,
        };
        return insert ? (
          <button
            key={i}
            {...props}
            aria-label={"Вставить " + item}
            onClick={() => insert(item)}
          >
            <Treasure label={item} />
          </button>
        ) : (
          <div key={i} {...props}>
            <Treasure label={item} />
          </div>
        );
      })}
      {trial && <strong>Пробный опыт</strong>}
    </div>
  );
}
