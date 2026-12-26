import sitting from "./plates/kirillsitting.webp";
import upright from "./plates/kirillstanding.webp";
import thinking from "./plates/kirillthink.webp";
import speaking from "./plates/kirillsay.webp";
import windowView from "./plates/kirillwindow.webp";
import reader from "./plates/kirillreader.webp";
import goat from "./plates/kirillgoat.webp";
import type { KirillState } from "../world/kirill";
import s from "../ui/FirstWord.module.css";

const views = [
  [windowView, "Кирилл смотрит в окно маршрутки"],
  [reader, "Кирилл смотрит, как Александра читает книгу"],
  [goat, "Золотая коза на брошке подмигивает Кириллу"],
];

function portrait({ reaction, standing, looks }: KirillState) {
  if (reaction?.kind === "thought") return [thinking, "Кирилл задумался"];
  if (reaction?.kind === "speech") return [speaking, "Кирилл говорит"];
  if (reaction?.code === "kirill.lookAround()" && looks > 0)
    return views[(looks - 1) % views.length];
  return standing ? [upright, "Кирилл стоит"] : [sitting, "Кирилл сидит"];
}

export function KirillFigure({ state }: { state: KirillState }) {
  const [src, alt] = portrait(state);
  const { reaction } = state;
  return (
    <div className={s.figure}>
      <img key={src} src={src} alt={alt} />
      <div aria-live="polite" className={s.bubbles}>
        {(reaction?.kind === "speech" || reaction?.kind === "thought") && (
          <div className={s.bubble} data-kind={reaction.kind}>
            {reaction.text}
          </div>
        )}
      </div>
    </div>
  );
}
