import type { Progress, TonicProgress } from "./tonic/progress";
import type { ProgramProgress, Programs } from "./exercises/progress";
import type { ProgramId } from "../content/chapters/programs";
import type { TonicId } from "../content/chapters/tonic";
import { flightStatuses } from "../content/chapters/prologue";
import type { MeetingProgress } from "./exercises/meeting";
import { pages, type Exercise, type Page } from "../content/book";
import type { KirillState } from "../world/kirill";
import type { Outcome, Steps } from "./exercises/sequence";
export type Bookmark = {
  version: 1;
  page: Page;
  resume?: Page;
  flightUpdate?: number;
  spellsOpen?: boolean;
  tonic?: TonicProgress;
  programs?: Programs;
  meeting?: MeetingProgress;
  kirill?: KirillState;
  done: Exercise[];
  skipped: Exercise[];
  glossary: Exercise[];
  secrets: ("F01" | "F02" | "F03" | "F04" | "F05")[];
  ticketLine?: string;
  selectedCancelled: boolean;
  lastRunCancelled: boolean | null;
  steps: Steps;
};
export const initial: Bookmark = {
  version: 1,
  page: "cover",
  done: [],
  skipped: [],
  glossary: [],
  secrets: [],
  selectedCancelled: true,
  lastRunCancelled: null,
  steps: {},
};
type Action =
  | {
      type: "meeting";
      progress: MeetingProgress;
      ran?: boolean;
      success?: boolean;
    }
  | {
      type: "program";
      id: ProgramId;
      progress: ProgramProgress;
      ran?: boolean;
      success?: boolean;
    }
  | {
      type: "tonic";
      id: TonicId;
      progress: Progress;
      ran?: boolean;
      success?: boolean;
    }
  | { type: "reread" }
  | { type: "refreshBoard" }
  | { type: "turnCosmo" }
  | { type: "kirill"; state: KirillState }
  | { type: "discover"; id: Bookmark["secrets"][number] }
  | { type: "go"; page: Page }
  | { type: "skip"; id: Exercise }
  | { type: "run"; id: Exercise; result: Outcome }
  | { type: "selectFlight"; cancelled: boolean }
  | { type: "example"; steps: Steps }
  | { type: "reset" };
const add = <T>(list: T[], id: T) => Array.from(new Set([...list, id]));
export function bookReducer(state: Bookmark, a: Action): Bookmark {
  switch (a.type) {
    case "tonic":
    case "program":
    case "meeting": {
      const id = a.type === "meeting" ? "V04" : a.id;
      if (state.page !== id) return state;
      return {
        ...state,
        ...(a.type === "tonic"
          ? { tonic: { ...state.tonic, [a.id]: a.progress } }
          : a.type === "program"
            ? { programs: { ...state.programs, [a.id]: a.progress } }
            : { meeting: a.progress }),
        glossary: a.ran ? add(state.glossary, id) : state.glossary,
        done: a.success ? add(state.done, id) : state.done,
        skipped: a.success
          ? state.skipped.filter((other) => other !== id)
          : state.skipped,
      };
    }
    case "reread":
      return {
        ...state,
        page: "cover",
        resume: "airport",
        spellsOpen: undefined,
        flightUpdate: 0,
      };
    case "turnCosmo":
      return state.page === "cosmo" ? { ...state, spellsOpen: true } : state;
    case "kirill":
      return { ...state, kirill: a.state };
    case "refreshBoard": {
      const flightUpdate = (state.flightUpdate ?? 0) + 1;
      if (state.page !== "airport" || flightUpdate >= flightStatuses.length)
        return state;
      return {
        ...state,
        flightUpdate,
        secrets:
          flightUpdate === flightStatuses.length - 1
            ? add(state.secrets, "F01")
            : state.secrets,
      };
    }
    case "discover":
      return { ...state, secrets: add(state.secrets, a.id) };
    case "example":
      return { ...state, steps: { ...state.steps, ...a.steps } };
    case "selectFlight":
      return { ...state, selectedCancelled: a.cancelled };
    case "reset":
      return initial;
    case "go":
      return {
        ...state,
        page: a.page,
        spellsOpen:
          a.page === "cover" || (a.page === "cosmo" && state.page === "cover")
            ? state.spellsOpen
            : undefined,
        resume: a.page === "cover" ? state.resume : a.page,
      };
    case "skip":
      return bookReducer(
        {
          ...state,
          skipped: state.done.includes(a.id)
            ? state.skipped
            : add(state.skipped, a.id),
        },
        { type: "go", page: pages[a.id].next },
      );
    case "run":
      return {
        ...state,
        steps: { ...state.steps, ...a.result.steps },
        lastRunCancelled:
          a.id === "I03" ? state.selectedCancelled : state.lastRunCancelled,
        glossary: add(state.glossary, a.id),
        done: a.result.ok ? add(state.done, a.id) : state.done,
        skipped: a.result.ok
          ? state.skipped.filter((id) => id !== a.id)
          : state.skipped,
        // Самую первую собственную реплику Кирилл повторит в развилке.
        ticketLine: state.ticketLine ?? a.result.ticketLine,
      };
  }
}
