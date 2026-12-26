import { parse } from "acorn";
import type { Page } from "../content/book";
import { draftLocals, evaluate } from "./evaluate";
import { scene, variable, type SceneState, type Environment } from "./scene";

export function workshop(page: Page, state: SceneState, source: string) {
  const env = scene(page, true, state);
  for (const [name, value] of draftLocals(source, env))
    if (!env.names.has(name))
      env.names.set(name, variable(name, value, "Из задания"));
  return env;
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
