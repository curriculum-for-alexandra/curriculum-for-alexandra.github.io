import { parse } from "acorn";
import type { Page } from "../content/book";
import { draftLocals, evaluate } from "./evaluate";
import { scene, variable, type SceneState, type Environment } from "./scene";

export function workshop(
  page: Page,
  state: SceneState,
  source: string,
  fallback?: string,
) {
  const base = scene(page, true, state);
  const locals = draftLocals(source, base);
  const saved = draftLocals(fallback ?? "", base);
  let stale = false;
  const values = { ...state };
  if (page.startsWith("V")) {
    for (const [name, entry] of base.names) {
      if (entry.kind !== "variable") continue;
      const value = locals.get(name);
      if (
        value !== undefined &&
        (typeof value === entry.type ||
          (name === "jugglingItems" && typeof value === "number"))
      ) {
        Object.assign(values, { [name]: value });
      } else {
        stale = true;
        if (saved.has(name)) Object.assign(values, { [name]: saved.get(name) });
      }
    }
  }
  const env = scene(page, true, values);
  for (const [name, value] of locals) {
    if (!env.names.has(name))
      env.names.set(name, variable(name, value, "Из задания"));
  }
  return { env, stale };
}
export function separate(source: string, env: Environment) {
  try {
    const body = parse(source, { ecmaVersion: 2022 }).body;
    if (body.length !== 1 || body[0].type !== "ExpressionStatement")
      return false;
    const expr = body[0].expression;
    if (
      (env.page === "C04" && expr.type === "LogicalExpression") ||
      (env.page === "C03" && expr.type === "BinaryExpression")
    )
      return false;
    return "results" in evaluate(source, env, true);
  } catch {
    return false;
  }
}
