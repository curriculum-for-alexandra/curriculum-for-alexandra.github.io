import {
  cards,
  isProgram,
  type ProgramId,
} from "../../content/chapters/programs";

import { validBus, type BusState } from "../../world/marshrutka";

export type ProgramProgress = {
  code: string;
  /** Открытая страница пособия и самая дальняя из прочитанных. */
  card: number;
  seen: number;
  /** Пособие пройдено, открыто задание. */
  task: boolean;
  complete: boolean;
  /** Только у V03: музыка в маршрутке. */
  bus?: BusState;
};
export type Programs = Partial<Record<ProgramId, ProgramProgress>>;

export function validPrograms(data: unknown): data is Programs {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  return Object.entries(data).every(([id, p]) => {
    if (!isProgram(id) || !p || typeof p !== "object") return false;
    const page = (n: unknown) =>
      Number.isInteger(n) && Number(n) >= 0 && Number(n) < cards[id].length;
    return (
      typeof p.code === "string" &&
      p.code.length <= 4096 &&
      page(p.card) &&
      page(p.seen) &&
      typeof p.task === "boolean" &&
      typeof p.complete === "boolean" &&
      (p.bus === undefined || validBus(p.bus))
    );
  });
}
