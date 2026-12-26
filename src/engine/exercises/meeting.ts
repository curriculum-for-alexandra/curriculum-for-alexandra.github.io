import { missing } from "../../content/chapters/meeting";
import {
  freshMeeting,
  validMeeting,
  type MeetingState,
} from "../../world/meeting";

export type MeetingProgress = {
  code: string;
  /** Сцена прочитана, книга открыта на закладке. */
  open: boolean;
  complete: boolean;
  state: MeetingState;
};
export const freshProgress: MeetingProgress = {
  code: "",
  open: false,
  complete: false,
  state: freshMeeting,
};
/** Чего ещё не хватает для встречи. Способ записи не важен. */
export function whatIsLeft(state: MeetingState): string | undefined {
  const { city, daysUntil, isConfirmed, farewell, shown } = state;
  if (!city && !daysUntil && !isConfirmed) return missing.nothing;
  if (!city) return missing.city;
  if (!daysUntil) return missing.days;
  if (!isConfirmed) return missing.confirm;
  if (!farewell) return missing.farewell;
  if (!shown) return missing.shown;
}
export function validProgress(data: unknown): data is MeetingProgress {
  const p = data as MeetingProgress | null;
  return (
    !!p &&
    typeof p === "object" &&
    typeof p.code === "string" &&
    p.code.length <= 4096 &&
    typeof p.open === "boolean" &&
    typeof p.complete === "boolean" &&
    validMeeting(p.state)
  );
}
