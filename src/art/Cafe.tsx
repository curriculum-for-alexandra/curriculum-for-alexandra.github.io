import { plates } from "./plates";
import book from "../ui/Book.module.css";
import { lamps } from "../engine/exercises/coffee";
import s from "../ui/Finale.module.css";
const gold = "#edb960";
function Pastry({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 300)`} stroke="#7d3e20" strokeWidth="2">
      <path fill="url(#brioche)" d="M-48-16Q-50 24 0 23Q53 26 49-16Z" />
      <path
        d="M-42-14Q-62-28-33-30Q-18-49 1-32Q32-45 43-26Q60-9 33-7Q13 7-2-6Q-18 5-42-14Z"
        fill="#ffebc1"
      />
      <path
        d="M-50-26Q-54-47-38-50Q-37-69-19-65Q-5-84 10-69Q29-76 35-52Q55-51 50-28Q2-13-50-26"
        fill="url(#brioche)"
      />
      {Array.from({ length: 32 }, (_, i) => (
        <circle
          key={i}
          cx={((i * 31) % 69) - 34}
          cy={-33 - ((i * i) % 20)}
          r={1 + (i % 2)}
          fill="#ffe3af"
          stroke="none"
        />
      ))}
    </g>
  );
}
export function Cafe({
  page,
  count = 2,
  cups = 0,
}: {
  page: string;
  count?: number;
  cups?: number;
}) {
  const brewing = page === "C01";

  const { src, alt, width, height } = brewing ? plates.brew : plates.coffee;
  const sharing = page === "C02" || page === "C03";
  return (
    <div className={book.plate}>
      <img {...{ src, alt, width, height }} />
      {brewing ? (
        <svg
          viewBox="0 0 1536 1024"
          role="img"
          aria-label={"Готовых чашек — " + cups}
        >
          {cups > 0 && (
            <>
              <path
                d="M890 540Q809 518 799 595"
                fill="none"
                stroke="#ffebbf"
                strokeWidth="8"
              />
              <path
                d={
                  cups === 2
                    ? "M721 758H863L870 830H710Z"
                    : "M714 797H868L870 830H710Z"
                }
                fill="#54200dcc"
              />
              {[514, 1036].slice(0, cups).map((x) => (
                <path
                  key={x}
                  transform={`translate(${x} 708)`}
                  d="M0 0Q30 -35 0 -55T12 -139"
                  stroke="#fff4d9aa"
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
              ))}
            </>
          )}
        </svg>
      ) : (
        sharing && (
          <svg
            viewBox="0 0 1536 1024"
            role="img"
            aria-label={
              "Шу на блюдце — " +
              count +
              (count === 0
                ? ". У обоих крем на носу"
                : count === 1
                  ? ". Крем на носу у Кирилла"
                  : "")
            }
          >
            <defs>
              <radialGradient id="brioche" cx=".35" cy=".2" r=".8">
                <stop stopColor="#ffcd74" />
                <stop offset=".6" stopColor="#bf5e1d" />
                <stop offset="1" stopColor="#63250e" />
              </radialGradient>
            </defs>
            <g
              transform="translate(714 338) scale(1.55)"
              style={{ filter: "drop-shadow(6px 9px 6px #5a271575)" }}
            >
              {count > 0 && <Pastry x={58} />}
              {count === 2 && <Pastry x={-58} />}
            </g>
            {[
              [578, 335],
              [914, 370],
            ]
              .slice(0, 2 - count)
              .map(([x, y]) => (
                <path
                  key={x}
                  transform={`translate(${x} ${y})`}
                  d="M-13 6Q-19 -3 -8 -8L-5 -18Q12 -13 14 3Q12 15 -13 6"
                  fill="#fff1ce"
                  stroke="#c78548"
                  strokeWidth="2"
                />
              ))}
          </svg>
        )
      )}
    </div>
  );
}
export function LampGrid({ op }: { op: "&&" | "||" }) {
  return (
    <div className={s.grid}>
      {lamps(op).map(({ coffee, open, lit }, i) => (
        <div key={i} data-lit={lit}>
          <svg
            viewBox="0 0 150 90"
            role="img"
            aria-label={lit ? "Светло" : "Темно"}
          >
            <path
              stroke={gold}
              strokeWidth="2"
              fill={lit ? "#ffdb78" : "#215251"}
              d="M75 0V15L53 39H97L75 15"
            />
            <path
              stroke={gold}
              fill={open ? "#ffe3a5" : "#912d20"}
              d={
                open
                  ? "M58 60Q74 54 91 64Q110 54 124 60L130 80Q107 76 91 84Q74 76 51 80Z"
                  : "M60 69H122V83H60Z"
              }
            />
            {coffee && (
              <path
                fill="#eaa65e"
                stroke={gold}
                d="M15 57H45Q45 82 30 82Q15 82 15 57M45 61Q61 60 43 74"
              />
            )}
          </svg>
          {coffee ? "Кофе готов" : "Без кофе"}
          <br />
          {open ? "Книга открыта" : "Книга закрыта"}
        </div>
      ))}
    </div>
  );
}
