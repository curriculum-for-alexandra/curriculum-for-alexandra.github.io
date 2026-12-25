import { laterStories, laterTasks } from "./chapters/finale";
import {
  tasks as otherTasks,
  stories as otherStories,
} from "./chapters/prologue";
import { variableStories, variableTasks } from "./chapters/variables";
export const tasks = { ...laterTasks, ...otherTasks, ...variableTasks };
export const stories = { ...laterStories, ...otherStories, ...variableStories };
export type Exercise = keyof typeof tasks;
export const exercises = Object.keys(tasks) as Exercise[];
export const pages = {
  cover: {
    title:
      "Чрезвычайные происшествия госпожи Ес и некоторые особенности устройства мироздания",
    next: "airport",
  },
  airport: { title: "Звартноц", next: "bench", folio: 2 },
  bench: { title: "Свободное место", next: "cosmo", folio: 4 },
  cosmo: { title: "CosmoScript", next: "P01", folio: 6 },
  P01: { title: "Право первого слова", next: "P02", folio: 8 },
  P02: { title: "На три счёта", next: "road", folio: 10 },
  road: { title: "На дорогу", next: "V01", folio: 12 },
  V01: { title: "Храм", next: "V02", folio: 14 },
  V02: { title: "Мандариновая опись", next: "V03", folio: 16 },
  V03: { title: "Минута молчания", next: "V04", folio: 18 },
  V04: { title: "Йес", next: "memory", folio: 20 },
  memory: { title: "Много страниц спустя", next: "C01", folio: 22 },
  C01: { title: "На расстоянии", next: "C02", folio: 24 },
  C02: { title: "Прошу", next: "C03", folio: 26 },
  C03: { title: "Проверка показаний", next: "C04", folio: 28 },
  C04: { title: "Условия для чтения", next: "I01", folio: 30 },
  I02: { title: "Порядок на вечер", next: "I03", folio: 34 },
  I03: { title: "А что, если?", next: "letter", folio: 36 },
  I01: { title: "Вопрос о тождестве", next: "I02", folio: 32 },
  letter: { title: "На обороте", next: "cover", folio: 38 },
} as const;
export type Page = keyof typeof pages;
export const ids = Object.keys(pages) as Page[];
export const chapters = [
  {
    title: "Пролог",
    pages: ["airport", "bench", "cosmo", "P01", "P02", "road"],
  },
  {
    title: "Глава I · Некоторые свойства Кирилла",
    pages: ["V01", "V02", "V03", "V04"],
  },
  {
    title: "Глава II · Кофе, шу и прочие основания для счастья",
    pages: ["memory", "C01", "C02", "C03", "C04"],
  },
  { title: "Глава III · Мы", pages: ["I01", "I02", "I03"] },
  { title: "Эпилог", pages: ["letter"] },
] satisfies { title: string; pages: Page[] }[];
