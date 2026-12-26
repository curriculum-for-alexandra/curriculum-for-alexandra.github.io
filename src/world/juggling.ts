// Сцена с мандаринами. Редактор и консоль браузера меняют её одинаково.
import { nudges, reactions } from "../content/chapters/juggling";
import { readProgram } from "./command";
import { freshKirill, kirill } from "./kirill";
import type { Command } from "./perform";

export type Phase = "gift" | "juggling" | "caught";
export type Step = {
  line: number;
  phase: Phase;
  code: string;
  value?: string;
  text?: string;
  /** Сколько миллисекунд держать кадр, если дальше есть ещё команды. */
  hold: number;
};
export type Performance = { steps: Step[]; ok: boolean; nudge?: string };
export const JUGGLING_TIME = 2500;
const SHORT_PAUSE = 900;

export function act(phase: Phase, command: Command, line = 0): Step {
  const code = "kirill." + command.name;
  if (command.type === "read") {
    const property = kirill.properties.find((p) => p.name === command.name)!;
    const value = JSON.stringify(property.read(freshKirill));
    return { line, phase, code, value, hold: SHORT_PAUSE };
  }
  const juggling = phase === "juggling";
  return command.name === "startJuggle"
    ? {
        line,
        phase: "juggling",
        code: code + "()",
        text: juggling ? reactions.alreadyJuggling : reactions.start,
        hold: JUGGLING_TIME,
      }
    : {
        line,
        phase: juggling ? "caught" : phase,
        code: code + "()",
        text: juggling ? reactions.stop : reactions.nothingToStop,
        hold: SHORT_PAUSE,
      };
}

/** Задание решено, когда за один запуск Кирилл начал и закончил. */
export function rehearse(
  source: string,
  from: Phase,
): Performance | { message: string } {
  const program = readProgram(source, "P02");
  if ("message" in program) return program;
  const steps: Step[] = [];
  let phase = from;
  for (const { command, line } of program) {
    const step = act(phase, command, line);
    steps.push(step);
    phase = step.phase;
  }
  const calls = program.flatMap(({ command }) =>
    command.type === "call" ? [command.name] : [],
  );
  const started = calls.includes("startJuggle");
  const ok = started && phase === "caught";
  const nudge = ok
    ? undefined
    : started
      ? calls.length === 2 && calls[0] === "stopJuggle"
        ? nudges.reversed
        : nudges.inTheAir
      : from === "juggling" && phase === "caught"
        ? nudges.apart
        : undefined;
  return { steps, ok, nudge };
}
