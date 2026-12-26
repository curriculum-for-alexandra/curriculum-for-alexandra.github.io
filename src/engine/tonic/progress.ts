import {
  isTonicPage,
  tableFor,
  type TonicId,
} from "../../content/chapters/tonic";
export type Progress = {
  code: string;
  second?: boolean;
  length?: boolean;
  flask?: boolean;
  watching?: boolean;
  prediction?: string;
  firstFunction?: string;
  table?: string[];
  fallen?: number[];
  complete?: boolean;
};
export type TonicProgress = Partial<Record<TonicId, Progress>>;
export function validTonic(data: unknown): data is TonicProgress {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  return Object.entries(data).every(
    ([key, v]) =>
      isTonicPage(key) &&
      v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      typeof v.code === "string" &&
      Object.entries(v).every(([k, x]) => {
        switch (k) {
          case "code":
          case "firstFunction":
            return typeof x === "string" && x.length <= 4096;
          case "second":
          case "length":
          case "flask":
          case "watching":
          case "complete":
            return typeof x === "boolean";
          case "prediction":
            return x === "" || x === "Останется" || x === "Упадёт";
          case "table":
            return (
              Array.isArray(x) &&
              x.length <= 12 &&
              x.every((t) => typeof t === "string" && t.length <= 4096)
            );
          case "fallen":
            return (
              Array.isArray(x) &&
              x.length <= 12 &&
              new Set(x).size === x.length &&
              x.every(
                (i) =>
                  Number.isInteger(i) &&
                  i >= 0 &&
                  i <
                    (Array.isArray(v.table) ? v.table : tableFor(key, v.second))
                      .length,
              )
            );
          default:
            return false;
        }
      }),
  );
}
