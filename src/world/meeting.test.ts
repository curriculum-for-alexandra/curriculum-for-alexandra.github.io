import { describe, expect, it } from "vitest";
import { tasks } from "../content/book";
import { missing } from "../content/chapters/meeting";
import { whatIsLeft } from "../engine/exercises/meeting";
import { accept, complete } from "./complete";
import { days, freshMeeting, type MeetingState } from "./meeting";
import { runProgram, trialFor } from "./program";
import { scene } from "./scene";

const run = (source: string, meeting: MeetingState = freshMeeting) =>
  runProgram(source, scene("V04", false, { meeting }));
const after = (source: string, meeting?: MeetingState) => {
  const out = run(source, meeting);
  if (out.error) throw Error(out.error);
  return out.meeting!;
};

describe("meeting", () => {
  it("starts empty and really changes", () => {
    const out = run(
      "meeting.city\nmeeting.daysUntil\nmeeting.isConfirmed\nmeeting.city = 'Гюмри'\nmeeting.daysUntil = 3 + 4\nmeeting.daysUntil += 1\nconsole.log(meeting.city, meeting.daysUntil)",
    );
    expect(out.events.map((e) => e.kind === "log" && e.values)).toEqual([
      [""],
      [0],
      [false],
      ["Гюмри", 8],
    ]);
    expect(freshMeeting).toMatchObject({ city: "", daysUntil: 0 });
  });
  it.each([
    ["meeting.city = 5", "Город — это строка"],
    ['meeting.city = " "', "название города"],
    ["meeting.city = Yerevan", "заключи его в кавычки"],
    ['meeting.daysUntil = "3"', "без кавычек"],
    ["meeting.daysUntil = 0", "больше нуля"],
    ["meeting.daysUntil = -2", "больше нуля"],
    ["meeting.daysUntil = 1.5", "целое число"],
    ["meeting.daysUntil = 1 / 0", "целое число"],
    ["meeting.daysUntil = true", "целое число"],
    ['meeting.isConfirmed = "true"', "это строка"],
    ["meeting.isConfirmed = 1", "только true или false"],
    ["meeting.isConfirmed()", "без скобок"],
    ["meeting.place = 1", "нет"],
    ["meeting.", "После точки"],
    ["kirill.say()", "один аргумент"],
    ['kirill.say("")', "промолчал"],
    ["kirill.say(3)", "нужна строка"],
    ["kirill.say(meeting)", "это объект"],
    ["kirill.standUp()", "нет"],
  ])("explains %j and keeps the state", (source, part) => {
    const out = run(source);
    expect(out.error).toContain(part);
    expect(out.meeting).toEqual(freshMeeting);
  });
  it("declines days", () => {
    expect([1, 2, 5, 11, 21, 104, 365].map(days)).toEqual([
      "1 день",
      "2 дня",
      "5 дней",
      "11 дней",
      "21 день",
      "104 дня",
      "365 дней",
    ]);
  });
});

describe("V04 checks meaning", () => {
  const plan =
    'meeting.city = "Батуми"\nmeeting.daysUntil = 14\nmeeting.isConfirmed = true\n';
  it.each([
    tasks.V04.example,
    plan + 'kirill.say("Пока!")\nconsole.log(meeting.isConfirmed)',
    'kirill.say("Пока!")\n' + plan + "meeting.isConfirmed",
    plan + "kirill.say(meeting.city + '!')\nconsole.log(meeting.daysUntil)",
    "const yes = 2 === 2\nconst week = 7\nmeeting.isConfirmed = yes\nmeeting.daysUntil = week * 2\nmeeting.city = 'Tbilisi'\nkirill.say(`Увидимся`)\nlet result = meeting.isConfirmed\nconsole.log('Итог', result)",
    plan +
      "kirill.say('Пока')\nconsole.log('Через ' + meeting.daysUntil + ' дней')",
  ])("accepts %j", (source) =>
    expect(whatIsLeft(after(source))).toBeUndefined(),
  );
  it.each([
    ['kirill.say("Пока!")', missing.nothing],
    ["meeting.daysUntil = 3", missing.city],
    ['meeting.city = "Yerevan"', missing.days],
    ['meeting.city = "Yerevan"\nmeeting.daysUntil = 3', missing.confirm],
    [plan + "console.log(meeting.isConfirmed)", missing.farewell],
    [plan + 'kirill.say("Пока!")', missing.shown],
    [plan + 'kirill.say("Пока!")\nconsole.log("Готово")', missing.shown],
    [
      plan + 'kirill.say("Пока!")\nconsole.log(typeof meeting.isConfirmed)',
      missing.shown,
    ],
    [
      "console.log(meeting.isConfirmed)\n" + plan + 'kirill.say("Пока!")',
      missing.shown,
    ],
    [
      plan +
        'kirill.say("Пока!")\nmeeting.isConfirmed\nmeeting.isConfirmed = false',
      missing.confirm,
    ],
  ])("asks for the missing part in %j", (source, message) =>
    expect(whatIsLeft(after(source))).toBe(message),
  );
  it("can be assembled one command at a time", () => {
    let state = freshMeeting;
    for (const line of [
      ...plan.trim().split("\n"),
      'kirill.say("До встречи!")',
      "console.log(meeting.isConfirmed)",
    ])
      state = after(line, state);
    expect(whatIsLeft(state)).toBeUndefined();
  });
});

describe("V04 editor", () => {
  const names = (source: string) =>
    complete(source, source.length, "V04")?.items.map((i) => i.name) ?? [];
  it("completes objects, members and declared variables", () => {
    expect(names("meeting.")).toEqual(["city", "daysUntil", "isConfirmed"]);
    expect(names("kirill.")).toEqual(["say"]);
    expect(names("console.")).toEqual(["log"]);
    expect(names('let message = "Пока"\nkirill.say(me')).toEqual([
      "meeting",
      "message",
    ]);
    const at = complete("kirill.", 7, "V04")!;
    expect(accept("kirill.", at, at.items[0])).toEqual({
      value: 'kirill.say("")',
      caret: 12,
    });
  });
  it("a trial works on a copy", () => {
    const { check } = trialFor("V04", 'let city = "Yerevan"', {
      meeting: freshMeeting,
    });
    expect(check("meeting.city = city\nmeeting.daysUntil = 2")).toEqual({
      results: [
        {
          type: "action",
          value: "Город: Yerevan, через 2 дня, встреча не подтверждена.",
        },
      ],
    });
    expect(freshMeeting.city).toBe("");
  });
});
