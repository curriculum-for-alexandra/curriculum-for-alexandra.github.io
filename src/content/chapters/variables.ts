export const variableStories = {
  V04: [
    "Под заголовком «Сведения о пассажире» Саша нашла своё давнее прозвище.",
    "— Любопытно. В билетных кассах меня так ещё никто не называл.",
  ],
  memory: [
    "К Тбилиси Саша заложила книгу билетом на тот самый самолёт.",
    "Много страниц спустя на уголке билета проступило кофейное пятно.",
  ],
};
export const variableTasks = {
  V04: {
    prompt: "После мандарина энергии стало 80. Исправь последнюю строку",
    hints: [
      "Посмотри на первые слова двух строк",
      "Переменной, объявленной через let, можно присвоить другое значение",
    ],
    note: "В этой программе const запрещает повторное присваивание переменной. let позволяет его.",
    example: 'const nickname = "Йес"\nlet energy = 70\nenergy = 80',
    label: "Новое значение",
    prefix: "",
    options: ['nickname = "Саша"', "energy = 80"],
    solution: "energy = 80",
  },
} as const;
export type VariableId = keyof typeof variableTasks;
export function isVariable(id: string): id is VariableId {
  return Object.hasOwn(variableTasks, id);
}
export function isOption(id: VariableId, choice: unknown) {
  return variableTasks[id].options.some((option) => option === choice);
}
