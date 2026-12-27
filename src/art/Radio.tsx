import { driverSings, type BusState } from "../world/marshrutka";
import { plates } from "./plates";
import b from "../ui/Book.module.css";
import s from "./Radio.module.css";

export function Radio({ state }: { state: BusState }) {
  const { musicOn, musicOff, driverSinging } = plates;
  const frame = !state.isMusicOn
    ? musicOff
    : driverSings(state)
      ? driverSinging
      : musicOn;
  return (
    <>
      <div className={b.plate + " " + s.frames}>
        {[musicOn, driverSinging, musicOff].map(
          ({ src, alt, width, height }) => {
            const shown = src === frame.src;
            return (
              <img
                key={src}
                {...{ src, alt, width, height }}
                data-shown={shown}
                aria-hidden={!shown}
              />
            );
          },
        )}
      </div>
      <div className={s.dial} data-on={state.isMusicOn} aria-live="polite">
        <span aria-hidden="true">♪</span>
        <span>{state.isMusicOn ? "Музыка включена" : "Музыка выключена"}</span>
        <span className={s.scale} aria-hidden="true">
          <i style={{ width: state.volume + "%" }} />
        </span>
        <span aria-label={"Громкость " + state.volume}>{state.volume}</span>
      </div>
    </>
  );
}
