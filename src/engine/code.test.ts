import { it, expect } from "vitest";
import { inspect, speechCode, variableCode } from "./code";
it("reads only a single literal speech command", () => {
  const text = '  А "Мы" ты читал?\n<b>  ';
  expect(inspect(speechCode(text))).toMatchObject({ text });
  expect(inspect(" // пример\n kirill.say( 'Привет' );")).toMatchObject({
    text: "Привет",
  });
  for (const source of [
    'kirill.say("a");alert(1)',
    "kirill.say(input)",
    'kirill.say("a",1)',
    'other.say("a")',
    "kirill.say(1n)",
    'kirill.say("x"',
  ])
    expect(inspect(source)).not.toHaveProperty("text");
});
it("normalizes JS formatting without changing value types", () => {
  const code = inspect(
    "const nickname='Йес';let energy=70;energy=80; // здесь не строка",
  );
  if ("error" in code) throw Error(code.error);
  expect(code.matches(variableCode("V04", "energy = 80"))).toBe(true);
  expect(code.matches('const nickname="Йес";let energy=70;energy="80"')).toBe(
    false,
  );
});
