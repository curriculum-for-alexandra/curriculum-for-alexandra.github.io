// Пасхалка «Звартноца»: нетерпеливые клики ломают табло,
// а чинит его scoreboard.reload() в консоли браузера.
import { useLayoutEffect, useRef, useState } from "react";

declare global {
  interface Window {
    scoreboard?: { reload(): string };
  }
}
export const COOLDOWN = 500;
export const PATIENCE = 3;

export function useScoreboard(refresh: () => void, enabled: boolean) {
  const [cooling, setCooling] = useState(false);
  const [broken, setBroken] = useState(false);
  // Клики приходят быстрее, чем страница успевает перерисоваться.
  const live = useRef({ cooling: false, broken: false, clicks: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function rest() {
    clearTimeout(timer.current);
    live.current.cooling = false;
    setCooling(false);
  }
  useLayoutEffect(() => {
    if (!enabled) return;
    const scoreboard = {
      reload() {
        if (!live.current.broken)
          return "Табло работает. Насколько это вообще возможно.";
        live.current.broken = false;
        setBroken(false);
        rest();
        return "Табло перезагружено. Расписание, к сожалению, осталось прежним.";
      },
    };
    window.scoreboard = scoreboard;
    return () => {
      clearTimeout(timer.current);
      if (window.scoreboard === scoreboard) delete window.scoreboard;
    };
  }, [enabled]);

  function press() {
    const state = live.current;
    if (state.broken) return;
    if (!state.cooling) {
      Object.assign(state, { cooling: true, clicks: 0 });
      setCooling(true);
      timer.current = setTimeout(rest, COOLDOWN);
      refresh();
    } else if (++state.clicks >= PATIENCE) {
      state.broken = true;
      setBroken(true);
      console.warn("Табло вылетов не отвечает. Попробуйте scoreboard.reload()");
    }
  }
  return { press, broken, disabled: cooling || broken };
}
