import { tokenizer } from "acorn";
import { validPrograms } from "../engine/exercises/progress";
import { validTonic } from "../engine/tonic/progress";
import { flightStatuses } from "../content/chapters/prologue";
import { limits } from "../engine/exercises/sequence";
import { validProgress } from "../engine/exercises/meeting";
import { freshKirill } from "../world/kirill";
import { exercises, ids, pages } from "../content/book";
import { initial, type Bookmark } from "../engine/bookReducer";
export const key = "yes-book:book1:v1";
export type Mode = "saved" | "memory" | "corrupt" | "unknown";
function valid(b: Bookmark) {
  return (
    b?.version === 1 &&
    (b.spellsOpen === undefined || typeof b.spellsOpen === "boolean") &&
    (b.flightUpdate === undefined ||
      (Number.isInteger(b.flightUpdate) &&
        b.flightUpdate >= 0 &&
        b.flightUpdate < flightStatuses.length)) &&
    typeof b.page === "string" &&
    (b.resume === undefined || typeof b.resume === "string") &&
    [b.done, b.skipped, b.glossary].every(
      (arr) => Array.isArray(arr) && arr.every((id) => exercises.includes(id)),
    ) &&
    Array.isArray(b.secrets) &&
    b.secrets.every((id) => ["F01", "F02", "F03", "F04", "F05"].includes(id)) &&
    (b.ticketLine === undefined || typeof b.ticketLine === "string") &&
    typeof b.selectedCancelled === "boolean" &&
    (b.lastRunCancelled === null || typeof b.lastRunCancelled === "boolean") &&
    !!b.steps &&
    typeof b.steps === "object" &&
    !Array.isArray(b.steps) &&
    Object.entries(b.steps).every(
      ([k, v]) =>
        Object.hasOwn(limits, k) &&
        limits[k as keyof typeof limits].includes(v),
    )
  );
}
/** Прежние версии книги: разворот «На дорогу» и ответы с выбором из списка. */
function migrate(b: Bookmark) {
  const old = b as unknown as Record<string, unknown> | null;
  if (!old || typeof old !== "object") return;
  for (const field of ["page", "resume"])
    if (old[field] === "road") old[field] = pages.P02.next;
  delete old.answers;
}
// Обновляем только обращения к методу, сохраняя строки и комментарии.
function migrateTemple(code: string) {
  if (!code.includes("sayInStyle")) return code;
  let result = "";
  let start = 0;
  let receiver = false;
  let member = false;
  try {
    for (const token of tokenizer(code, { ecmaVersion: "latest" })) {
      if (
        member &&
        token.type.label === "name" &&
        code.slice(token.start, token.end) === "sayInStyle"
      ) {
        result += code.slice(start, token.start) + "speak";
        start = token.end;
      }
      member = receiver && token.type.label === ".";
      receiver =
        token.type.label === "name" &&
        code.slice(token.start, token.end) === "kirill";
    }
  } catch {
    // В черновике может быть незакрытая строка. Оставляем хвост как есть.
  }
  return result + code.slice(start);
}
function validKirill(k: unknown) {
  if (!k || typeof k !== "object" || Array.isArray(k)) return false;
  const state = k as Record<string, unknown>;
  const reaction = state.reaction as Record<string, unknown> | undefined;
  return (
    Object.entries(freshKirill).every(
      ([name, value]) => typeof state[name] === typeof value,
    ) &&
    (state.draft === undefined || typeof state.draft === "string") &&
    [state.replay, state.puzzled].every(
      (flag) => flag === undefined || typeof flag === "boolean",
    ) &&
    (reaction === undefined ||
      (!!reaction &&
        ["value", "action", "thought", "speech"].includes(
          reaction.kind as string,
        ) &&
        typeof reaction.code === "string" &&
        typeof reaction.text === "string" &&
        [reaction.comment, reaction.egg].every(
          (line) => line === undefined || typeof line === "string",
        )))
  );
}
export function load(): { state: Bookmark; mode: Mode } {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { state: initial, mode: "memory" };
  }
  if (raw === null) return { state: initial, mode: "saved" };
  try {
    const b: Bookmark = JSON.parse(raw);
    migrate(b);
    if (valid(b)) {
      if (b.programs !== undefined && !validPrograms(b.programs))
        delete b.programs;
      const temple = b.programs?.V01;
      if (temple) temple.code = migrateTemple(temple.code);
      if (b.meeting !== undefined && !validProgress(b.meeting))
        delete b.meeting;
      if (b.tonic !== undefined && !validTonic(b.tonic)) delete b.tonic;
      // Повреждённое исследование не должно стоить всего прогресса.
      if (b.kirill !== undefined && !validKirill(b.kirill)) delete b.kirill;
      if (b.resume === "cover" || (b.resume && !ids.includes(b.resume)))
        delete b.resume;
      if (!ids.includes(b.page))
        return { state: { ...b, page: "cover" }, mode: "unknown" };
      return { state: b, mode: "saved" };
    }
  } catch {
    /* Preserve the original until an explicit reset. */
  }
  return { state: initial, mode: "corrupt" };
}
export function save(state: Bookmark) {
  try {
    if (state === initial) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
