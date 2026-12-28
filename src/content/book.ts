import { tonicIds, tonicTasks, tonicStories } from "./chapters/tonic";
import { loopScenes } from "./chapters/tonicLoops";
import { laterStories, laterTasks } from "./chapters/finale";
import {
  tasks as otherTasks,
  stories as otherStories,
} from "./chapters/prologue";
import { meetingTask } from "./chapters/meeting";
import { programStories, programTasks } from "./chapters/programs";
export const tasks = {
  ...laterTasks,
  ...otherTasks,
  ...programTasks,
  V04: meetingTask,
  ...tonicTasks,
  ...loopScenes,
  T07: {
    ...loopScenes.T07,
    example: loopScenes.T07.starter + loopScenes.T07.example,
  },
};
export const stories = {
  ...laterStories,
  ...otherStories,
  ...programStories,
  ...tonicStories,
  T03: loopScenes.T03.before,
  T04: loopScenes.T04.before,
  T05: loopScenes.T05.before,
  T06: loopScenes.T06.before,
  T07: loopScenes.T07.before,
};
export type Exercise = keyof typeof tasks;
export const exercises = Object.keys(tasks) as Exercise[];
export const pages = {
  cover: {
    title:
      "О роли парнокопытных в устройстве мироздания, или Невероятные приключения госпожи Ес",
    next: "airport",
  },
  airport: { title: "Звартноц", next: "bench", folio: 2 },
  bench: { title: "Непредусмотренный багаж", next: "cosmo", folio: 4 },
  cosmo: { title: "CosmoScript", next: "P01", folio: 6 },
  P01: { title: "Право первого слова", next: "P02", folio: 8 },
  P02: { title: "На три счёта", next: "V02", folio: 10 },
  V02: { title: "Мандарин неопределённого типа", next: "V01", folio: 12 },
  V01: { title: "Храм", next: "V03", folio: 14 },
  V03: { title: "Тише едешь", next: "V04", folio: 16 },
  V04: {
    title: "Некоторые обстоятельства будущего",
    next: "farewell",
    folio: 18,
  },
  farewell: { title: "До встречи", next: "memory" },
  memory: { title: "Много страниц спустя", next: "C01", folio: 20 },
  C01: { title: "На расстоянии", next: "C02", folio: 22 },
  C02: { title: "Прошу", next: "C03", folio: 24 },
  C03: { title: "Проверка показаний", next: "C04", folio: 26 },
  C04: { title: "Условия для чтения", next: "I01", folio: 28 },
  I01: { title: "Вопрос о тождестве", next: "I02", folio: 30 },
  I02: { title: "Порядок на вечер", next: "T01", folio: 32 },
  T01: { title: "Опись имущества", next: "T02", folio: 34 },
  T02: { title: "Нулевое кольцо", next: "T03", folio: 36 },
  T03: { title: "Методичность", next: "T04", folio: 38 },
  T04: { title: "Эффект наблюдателя", next: "T05", folio: 40 },
  T05: { title: "Исключение из правила", next: "T06", folio: 42 },
  T06: { title: "Предел терпения", next: "T07", folio: 44 },
  T07: { title: "Научный метод", next: "I03", folio: 46 },
  I03: { title: "А что, если?", next: "letter", folio: 48 },
  letter: { title: "На обороте", next: "cover", folio: 50 },
} as const;
export type Page = keyof typeof pages;
/** Обложка и её оборот: у них нет разворота и номеров страниц. */
export type Outside = "cover" | "farewell";
export const isOutside = (page: Page): page is Outside =>
  page === "cover" || page === "farewell";
export const ids = Object.keys(pages) as Page[];
export const chapters = [
  { title: "Пролог", pages: ["airport", "bench", "cosmo"] },
  {
    title: "Книга I · Некоторые свойства Кирилла",
    // Название видно в оглавлении, но не над заголовками разворотов.
    unlabelled: true,
    pages: ["P01", "P02", "V02", "V01", "V03", "V04", "farewell"],
  },
  {
    title: "Книга II · Кофе, шу и прочие основания для счастья",
    pages: ["memory", "C01", "C02", "C03", "C04"],
  },
  { title: "Книга III · Мы", pages: ["I01", "I02"] },
  {
    title: "Книга IV · О природе вещей и причинах их падения",
    pages: [...tonicIds],
  },
  { title: "Развилка", pages: ["I03"] },
  { title: "Эпилог", pages: ["letter"] },
] satisfies { title: string; unlabelled?: true; pages: Page[] }[];
export const inFirstBook = (page: Page) =>
  (chapters[1].pages as Page[]).includes(page);
