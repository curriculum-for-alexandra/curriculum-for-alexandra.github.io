import { describe, it, expect } from "vitest";
import { accept, complete } from "./complete";
import { evaluate } from "./evaluate";
import { scene, objectEntry } from "./scene";
import { workshop, separate } from "./workshop";
import type { WorldObject } from "./types";

const names = (source: string, env = scene("C01"), caret = source.length) =>
  complete(source, caret, env.page, env)?.items.map((i) => i.name) ?? [];
const run = (source: string, env = scene("V04", true)) => {
  const out = evaluate(source, env);
  if ("error" in out) throw Error(out.error);
  return out.results.map((x) => x.value);
};

describe("context", () => {
  it("keeps declarations local", () => {
    const example =
      "const coffeeWeight = 18\nconst coffeeRatio = 16\nlet water = cof";
    expect(names(example)).toEqual(
      expect.arrayContaining(["coffeeWeight", "coffeeRatio"]),
    );
    expect(names("const co")).toEqual([]);
    expect(names("let water = wa")).toEqual([]);
    expect(names("cof\nlet coffeeNext=3", scene("C01"), 3)).not.toContain(
      "coffeeNext",
    );
    expect(names("{ let secret=1; } se")).toEqual([]);
    expect(names("{ let secret=1; se")).toEqual(["secret"]);
    expect(names('let x="a"; {let x=false;} x.')).toHaveLength(4);
    expect(names('let x="a"; x=2; x.')).toEqual([]);
    expect(names("let x=missing; x.")).toEqual([]);
  });
  it.each([
    '"kirill.',
    "/* kirill.",
    "// kirill.",
    "2.",
    "x.kirill.",
    "kirill.foo.",
    "kirill.say().",
    "kirill?.",
    "kirill.unknown",
  ])("no menu in %s", (code) => expect(names(code, scene("I01"))).toEqual([]));
  it("uses the page and mode", () => {
    expect(names("kirill.", scene("P02"))).toEqual(["juggle", "stop"]);
    expect(names("kirill.", scene("P02", true))).toContain("think");
    expect(names("kirill.", scene("I01"))).toEqual(["say"]);
    expect(names("if (cat.", scene("I01"))).toEqual(["name"]);
    expect(names("kirill.", scene("I02"))).toEqual(["listenToJazz", "makePun"]);
    expect(names("alexandra.", scene("I02"))).toEqual(["read"]);
    expect(names("take", scene("I03"))).toEqual(["takeMinibus", "takePlane"]);
    expect(names("alexandra.nickname.", scene("V04", true))).toHaveLength(4);
    expect(names("alexandra.energy.", scene("V04", true))).toEqual([]);
    expect(names("coffee.", scene("C01", true))).toEqual([]);
  });
  it("preserves arguments, suffix and newlines", () => {
    const code = 'kirill.saz ("Привет!")\nnext';
    const at = complete(code, 9, "I01")!;
    expect(accept(code, at, at.items[0]).value).toBe(
      code.replace("saz", "say"),
    );
    const short = complete("ki", 2, "P02")!;
    expect(accept("ki", short, short.items[0])).toEqual({
      value: "kirill",
      caret: 6,
    });
  });
  it("supports future signatures without registering new names in the book", () => {
    const env = scene("I02", true);
    const tonic: WorldObject<null> = {
      name: "tonic",
      properties: [],
      methods: [
        {
          name: "pushSlowly",
          pages: ["I02"],
          description: "Подвинуть",
          returns: "void",
          parameters: [
            {
              name: "distance",
              description: "На сколько",
              type: "number",
              insert: "expression",
            },
          ],
        },
        {
          name: "lookAt",
          pages: ["I02"],
          description: "Посмотреть",
          returns: "void",
          parameters: [
            {
              name: "who",
              description: "На кого",
              type: "object",
              insert: { reference: "alexandra" },
            },
          ],
        },
      ],
    };
    env.names.set("tonic", objectEntry(tonic, "I02", null));
    env.names.set(
      "items",
      objectEntry<string[]>(
        {
          name: "items",
          properties: [
            {
              name: "length",
              type: "number",
              description: "Длина",
              pages: ["I02"],
              read: (a) => a.length,
            },
          ],
          methods: [],
        },
        "I02",
        [],
      ),
    );
    expect(names("items.", env)).toEqual(["length"]);
    const at = complete("tonic.", 6, "I02", env)!;
    expect(accept("tonic.", at, at.items[0])).toEqual({
      value: "tonic.pushSlowly()",
      caret: 17,
    });
    expect(accept("tonic.", at, at.items[1]).value).toBe(
      "tonic.lookAt(alexandra)",
    );
    expect(scene("I02", true).names.has("tonic")).toBe(false);
  });
});
describe("experiments", () => {
  it.each([
    ['const nickname="Йес"; nickname.length', 3],
    ['"😀".length', 2],
    ["nickname.toLowerCase()", "йес"],
    ["alexandra.nickname.toUpperCase()", "ЙЕС"],
    ['nickname.includes("ес")', true],
    ['nickname.includes("ЕС")', false],
    ["let x=2; x-=1; x===1", true],
    ["let energy=3; energy=energy*2; energy", 6],
    ["!false && (true || false)", true],
  ] as const)("evaluates %s", (src, v) => expect(run(src)).toEqual([v]));
  it.each([
    "let x=1",
    "const n=1;n=2;n",
    "alexandra.energy=3; 1",
    "window",
    "document.cookie",
    "this",
    "({}).constructor",
    "nickname.__proto__",
    'nickname["length"]',
    "new Date()",
    'eval("2")',
    "while(true){}",
    "1/0",
    'const x="a";' + "x;".repeat(35),
    'let x="a";' + "x+=x;".repeat(13) + "x",
    "nickname.toUpperCase(1)",
    "nickname.includes(false)",
  ])("rejects %s", (src) =>
    expect(evaluate(src, scene("V04", true))).toHaveProperty("error"),
  );
  it("reads scene values without spending or choosing", () => {
    const env = workshop(
      "C01",
      { mass: 15 },
      "const coffee=15; const ratio=16; let water=coffee*ratio",
    ).env;
    expect(run("coffeeInfo.origin", env)).toEqual(["Эфиопия"]);
    expect(run("coffeeInfo.weight", env)).toEqual([15]);
    expect(run("water", env)).toEqual([240]);
    expect(
      run(
        "const coffeeWeight=18; const coffeeRatio=16; let water=coffeeWeight*coffeeRatio; water",
        env,
      ),
    ).toEqual([288]);
    expect(
      run("shu", workshop("C02", { count: 1 }, "let shu=2; shu-=1").env),
    ).toEqual([1]);
    expect(run("shu", scene("C03", true, { count: 0 }))).toEqual([0]);
    expect(run("bookOpen", scene("C04", true, { open: false }))).toEqual([
      false,
    ]);
    expect(run("cat.name", scene("I01", true))).toEqual(["Джин", "Тоник"]);
    expect(run("kirill.think()", scene("P02", true))[0]).toContain(
      "критической массы",
    );
    expect(separate("kirill.stop();kirill.juggle()", scene("P02", true))).toBe(
      false,
    );
  });
  it("projects completed strings, skips partial code and keeps actions inert", () => {
    const { env } = workshop(
      "V04",
      {},
      'const label="Йес".toUpperCase()\nlet incomplete=',
    );
    expect(run("label", env)).toEqual(["ЙЕС"]);
    expect(env.names.has("incomplete")).toBe(false);
    const preview = scene("P02", true);
    let calls = 0;
    preview.names.get("kirill")!.members![0].invoke = () => ++calls;
    expect(separate("kirill.juggle()", preview)).toBe(true);
    expect(names("const x=kirill.juggle(); x.", preview)).toEqual([]);
    expect(calls).toBe(0);
  });
  it("keeps types and fallback explicit", () => {
    for (const v of [3, "3"]) {
      const code = "let jugglingItems=" + JSON.stringify(v);
      const { env } = workshop("V02", {}, code);
      expect(run("kirill.jugglingItems", env)).toEqual([v]);
      expect(names(code + "\njugglingItems.", scene("V02"))).toHaveLength(
        v === 3 ? 0 : 4,
      );
    }
    const previous = workshop(
      "V03",
      {},
      "let isTalking=",
      "let isTalking=false",
    );
    expect(previous.stale).toBe(true);
    expect(run("kirill.isTalking", previous.env)).toEqual([false]);
    const draft = workshop(
      "V04",
      {},
      'const nickname="Йес";let energy=70;nickname="Саша"',
    );
    expect(run("alexandra.nickname", draft.env)).toEqual(["Йес"]);
  });
});
