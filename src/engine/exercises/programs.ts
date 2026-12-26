// Проверяется смысл программы: значения и связи между ними, а не запись.
import { verdicts, type ProgramId } from "../../content/chapters/programs";
import { runProgram, type Outcome } from "../../world/program";
import { scene } from "../../world/scene";

export type Verdict = { ok: boolean; messages: string[] };
const not = (...messages: string[]): Verdict => ({ ok: false, messages });

function shareMandarin(source: string, { values }: Outcome): Verdict {
  const say = verdicts.V02;
  const mandarins = values.get("mandarins");
  const portion = values.get("portion");
  if (mandarins === undefined || portion === undefined) return not(say.names);
  if (typeof mandarins !== "number")
    return portion === 0.5 ? not(...say.text) : not(say.string);
  if (mandarins !== 1 || portion !== 0.5) return not(say.one);
  // Если мандаринов станет три, доля тоже должна вырасти втрое.
  const probe = runProgram(source, scene("V02"), new Map([["mandarins", 3]]));
  return probe.values.get("portion") === 1.5
    ? { ok: true, messages: [] }
    : not(say.aside);
}
function chooseStyle({ events }: Outcome): Verdict {
  const say = verdicts.V01;
  const spoken = events.flatMap((e) => (e.kind === "say" ? [e] : []));
  if (!spoken.length) return not(say.silent);
  const own = spoken.filter((e) => e.style === "kirill");
  if (own.some((e) => e.named)) return { ok: true, messages: [] };
  return not(own.length ? say.literal : say.other);
}
function quieten({ bus }: Outcome): Verdict {
  const say = verdicts.V03;
  if (!bus) return not();
  if (!bus.isMusicOn)
    return bus.checked ? { ok: true, messages: [] } : not(say.check);
  if (bus.volume === 0) return not(say.mute);
  return bus.volume < 100 ? not(say.quieter) : not();
}
export function judge(
  id: ProgramId,
  source: string,
  outcome: Outcome,
): Verdict {
  if (outcome.error) return not();
  switch (id) {
    case "V01":
      return chooseStyle(outcome);
    case "V02":
      return shareMandarin(source, outcome);
    case "V03":
      return quieten(outcome);
  }
}
