import type { Page } from "../content/book";

export type ValueType = "string" | "number" | "boolean";
export type Scalar = string | number | boolean;
export type Insertion = "text" | "expression" | { reference: string };
export interface WorldParameter {
  insert?: Insertion;
  name: string;
  type: ValueType | "object" | "array";
  description: string;
}
export interface WorldMember {
  name: string;
  description: string;
  pages: readonly Page[];
  experimentOnly?: boolean;
  consoleOnly?: readonly Page[];
}
export interface WorldProperty<S> extends WorldMember {
  type: ValueType;
  read: (state: S) => string | number | boolean;
}
export interface WorldMethod extends WorldMember {
  parameters: WorldParameter[];
  returns: "void" | ValueType;
  perform?: (text: string) => Scalar;
}
export interface WorldObject<S> {
  name: string;
  properties: WorldProperty<S>[];
  methods: WorldMethod[];
}
export function membersOn<S>(
  object: WorldObject<S>,
  page: Page,
  experiment = false,
) {
  return [
    ...object.properties.map((m) => ({ ...m, kind: "property" as const })),
    ...object.methods.map((m) => ({ ...m, kind: "method" as const })),
  ].filter(
    (m) =>
      m.pages.includes(page) &&
      (!m.experimentOnly || experiment) &&
      !m.consoleOnly?.includes(page),
  );
}
