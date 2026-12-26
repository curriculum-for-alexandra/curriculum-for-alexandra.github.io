import { isTonicPage } from "../content/chapters/tonic";
import { tonicScene } from "./tonic";
import { cats } from "../engine/exercises";
import type { Page } from "../content/book";
import { kirill, freshKirill } from "./kirill";
import { freshBus, marshrutka, type BusState } from "./marshrutka";
import {
  freshMeeting,
  meeting,
  sayGoodbye,
  show,
  type MeetingState,
} from "./meeting";
import { output } from "./output";
import {
  membersOn,
  type Scalar,
  type WorldMethod,
  type WorldObject,
  type ValueType,
} from "./types";

export type SceneState = {
  mass?: number;
  ratio?: number;
  count?: number;
  coffee?: boolean;
  open?: boolean;
  book?: boolean;
  music?: boolean;
  flight?: boolean;
  bus?: BusState;
  meeting?: MeetingState;
};
export type Entry = {
  name: string;
  description: string;
  kind: "property" | "method" | "object" | "function" | "variable";
  type?: ValueType;
  parameters?: WorldMethod["parameters"];
  value?: Scalar;
  invoke?: (text: string) => Scalar;
  members?: Entry[];
  /** Эти действия меняют состояние объекта сцены. */
  assign?: (value: Scalar) => void;
  noticed?: () => void;
  apply?: (value?: Scalar) => void;
};
export interface Environment {
  names: Map<string, Entry>;
  page: Page;
  experiment: boolean;
  bus?: { current: BusState };
  meeting?: { current: MeetingState };
  /** Сцена узнаёт, что программа вывела и читала ли для этого свойства. */
  printed?: (values: Scalar[], read: boolean) => void;
}
export const strings: Entry[] = [
  {
    name: "length",
    kind: "property",
    description: "Длина строки",
    type: "number",
  },
  {
    name: "toUpperCase",
    kind: "method",
    description: "Строка заглавными буквами",
    type: "string",
    parameters: [],
  },
  {
    name: "toLowerCase",
    kind: "method",
    description: "Строка строчными буквами",
    type: "string",
    parameters: [],
  },
  {
    name: "includes",
    kind: "method",
    description: "Есть ли такой текст с учётом регистра",
    type: "boolean",
    parameters: [{ type: "string", name: "text", description: "Что искать" }],
  },
];
export function objectEntry<S>(
  obj: WorldObject<S>,
  page: Page,
  state: S,
  experiment = false,
): Entry {
  const members: Entry[] = membersOn(obj, page, experiment).map((m) =>
    m.kind === "property"
      ? { ...m, value: m.read(state) }
      : {
          ...m,
          invoke: m.perform,
          type: m.returns === "void" ? undefined : m.returns,
        },
  );
  return {
    name: obj.name,
    kind: "object",
    description: "Объект сцены",
    members,
  };
}
/** Объект с изменяемым состоянием: каждое чтение видит последние правки. */
export function liveEntry<S>(
  object: WorldObject<S>,
  page: Page,
  live: { current: S },
): Entry {
  const members = membersOn(object, page).map((m): Entry => {
    const { name, description } = m;
    if (m.kind === "method") {
      const { parameters, change } = m;
      return {
        name,
        description,
        kind: "method",
        parameters,
        apply:
          change &&
          ((value) => {
            live.current = change(live.current, value);
          }),
      };
    }
    const { type, read, write, observe } = m;
    return {
      name,
      description,
      kind: "property",
      type,
      get value() {
        return read(live.current);
      },
      assign:
        write &&
        ((value) => {
          live.current = write(live.current, value);
        }),
      noticed:
        observe &&
        (() => {
          live.current = observe(live.current);
        }),
    };
  });
  return {
    name: object.name,
    kind: "object",
    description: "Объект сцены",
    members,
  };
}
export function variable(
  name: string,
  value?: Scalar,
  description = "",
): Entry {
  return {
    name,
    description,
    kind: "variable",
    value,
    type: value === undefined ? undefined : (typeof value as ValueType),
  };
}
function property(name: string, value: Scalar, description: string): Entry {
  return { ...variable(name, value, description), kind: "property" };
}
function action(name: string, description: string, response: string): Entry {
  return {
    name,
    description,
    kind: "method",
    parameters: [],
    invoke: () => response,
  };
}
export function scene(
  page: Page,
  experiment = false,
  state: SceneState = {},
): Environment {
  if (isTonicPage(page)) return tonicScene(page, experiment);
  const names = new Map<string, Entry>();
  const live: Pick<Environment, "bus" | "meeting" | "printed"> = {};
  function add(entry: Entry) {
    names.set(entry.name, entry);
  }
  function object(name: string, ...members: Entry[]) {
    if (members.length)
      add({ name, kind: "object", description: "Объект сцены", members });
  }
  function local(name: string, value: Scalar, description: string) {
    add(variable(name, value, description));
  }
  const person = objectEntry(kirill, page, freshKirill, experiment);
  const methods = person.members!;
  // Reuse the P01 signature without exposing P01 commands to other scenes.
  const say = () => ({
    ...objectEntry(kirill, "P01", freshKirill).members!.find(
      (m) => m.name === "say",
    )!,
    invoke: (text: string) => "Кирилл сказал «" + text + "».",
  });
  switch (page) {
    case "P01":
      add(person);
      break;
    case "P02":
    case "I02": {
      const reactions = new Map([
        ["startJuggle", "Кирилл подбросил мандарины."],
        ["stopJuggle", "Кирилл поймал мандарины и остановился."],
        ["listenToJazz", "Кирилл слушает джаз и отбивает такт пальцем."],
      ]);
      for (const m of methods) {
        const response = reactions.get(m.name);
        if (response) m.invoke = () => response;
      }
      if (page === "P02") {
        if (experiment)
          methods.push(
            action(
              "think",
              "О чём думает Кирилл",
              "Интересно, сколько мандаринов потребуется для достижения критической массы?",
            ),
          );
      } else {
        local("hasBook", state.book ?? true, "Есть ли книга");
        local("hasMusic", state.music ?? true, "Есть ли музыка");
        object(
          "alexandra",
          action("read", "Почитать", "Саша открыла книгу и нашла закладку."),
        );
        methods.push(
          action(
            "makePun",
            "Сказать каламбур",
            "— Придётся импровизировать. Вот тебе и джаз.",
          ),
        );
      }
      add(person);
      break;
    }
    case "V01":
      // В пробном режиме Кирилл может сказать и что-нибудь своё.
      if (experiment) methods.push(say());
      add(person);
      add(objectEntry(output, page, null));
      break;
    case "V02":
      add(objectEntry(output, page, null));
      break;
    case "V03":
      live.bus = { current: state.bus ?? freshBus };
      add(liveEntry(marshrutka, page, live.bus));
      add(objectEntry(output, page, null));
      break;
    case "V04": {
      const plan = { current: state.meeting ?? freshMeeting };
      live.meeting = plan;
      live.printed = (values, read) => {
        plan.current = show(plan.current, values, read);
      };
      for (const m of methods)
        if (m.name === "say")
          m.invoke = (text) => {
            plan.current = sayGoodbye(plan.current, text);
            return text;
          };
      add(liveEntry(meeting, page, plan));
      add(person);
      add(objectEntry(output, page, null));
      break;
    }
    case "C01": {
      const mass = state.mass ?? 18,
        ratio = state.ratio ?? 16;
      local("coffee", mass, "Масса кофе");
      local("ratio", ratio, "Пропорция");
      if (!experiment)
        add({ ...variable("water", undefined, "Масса воды"), type: "number" });
      if (experiment)
        object(
          "coffeeInfo",
          property("origin", "Эфиопия", "Откуда кофе"),
          property("weight", mass, "Масса кофе в граммах"),
          property("ratio", ratio, "Пропорция"),
        );
      break;
    }
    case "C02":
    case "C03":
      local(
        "shu",
        state.count ?? (page === "C02" ? 2 : 1),
        "Сколько шу на блюдце",
      );
      break;
    case "C04":
      local("hasCoffee", state.coffee ?? true, "Готов ли кофе");
      local("bookOpen", state.open ?? true, "Открыта ли книга");
      break;
    case "I01":
      object("cat", property("name", cats[0], "Имя каждого кота"));
      object("kirill", say());
      break;
    case "I03":
      local("flightCancelled", state.flight ?? true, "Отменён ли рейс");
      add({
        ...action(
          "takeMinibus",
          "Поехать на маршрутке",
          "Маршрутка отъезжает от остановки. За окном Ереван.",
        ),
        kind: "function",
      });
      add({
        ...action(
          "takePlane",
          "Полететь на самолёте",
          "Самолёт взлетает. Внизу блестит горная дорога.",
        ),
        kind: "function",
      });
      break;
  }
  return { page, experiment, names, ...live };
}
