import { lines } from "../content/chapters/kirill";
import { kirill, type KirillState, type Reaction } from "./kirill";

export type Egg = "F04" | "F05";
export type Command =
  { type: "read"; name: string } | { type: "call"; name: string; arg?: string };

export function perform(
  state: KirillState,
  command: Command,
  found: readonly string[],
): { state: KirillState; egg?: Egg } {
  const next: KirillState = { ...state, opened: true, dot: true };
  const code = "kirill." + command.name;
  let reaction: Reaction;
  let egg: Egg | undefined;

  if (command.type === "read") {
    const property = kirill.properties.find((p) => p.name === command.name)!;
    const value = property.read(state);
    reaction = { code, kind: "value", text: JSON.stringify(value) };
    if (command.name === "isHungry") {
      if (!state.hungrySeen) reaction.comment = lines.hungry;
      next.hungrySeen = true;
    }
    return { state: { ...next, reaction } };
  }

  reaction = { code: code + "()", kind: "action", text: "" };
  // Серии прерывает любой другой метод. Чтение свойств им не мешает.
  if (command.name !== "lookAround") next.lookStreak = 0;
  if (command.name !== "standUp" && command.name !== "sitDown") next.cycles = 0;

  switch (command.name) {
    case "standUp":
      reaction.text = state.standing
        ? lines.alreadyStanding
        : state.stoodOnce
          ? lines.stand
          : lines.firstStand;
      next.standing = next.stoodOnce = true;
      break;
    case "sitDown":
      reaction.text = state.standing ? lines.sit : lines.alreadySitting;
      if (state.standing) {
        next.standing = false;
        if (!state.satOnce) reaction.comment = lines.athlete;
        next.satOnce = true;
        next.cycles = state.cycles + 1;
        if (next.cycles >= 3 && !found.includes("F04")) egg = "F04";
      }
      break;
    case "think": {
      next.thinks = state.thinks + 1;
      const extra = state.stoodOnce && state.satOnce ? [lines.updown] : [];
      const later = [...extra, ...lines.thoughts];
      reaction.kind = "thought";
      reaction.text =
        next.thinks <= 2
          ? lines.dualism
          : later[(next.thinks - 3) % later.length];
      break;
    }
    case "lookAround":
      next.looks = state.looks + 1;
      next.lookStreak = state.lookStreak + 1;
      reaction.text = lines.looks[state.looks % lines.looks.length];
      if (next.lookStreak >= 4 && !found.includes("F05")) egg = "F05";
      break;
    case "say":
      reaction = {
        code: code + "(" + JSON.stringify(command.arg) + ")",
        kind: "speech",
        text: command.arg!,
      };
      break;
  }
  if (egg === "F05") reaction.egg = lines.observer;
  return { state: { ...next, reaction }, egg };
}
