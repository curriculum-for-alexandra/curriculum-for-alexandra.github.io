export const variableStories = {
  V01: [
    "За поворотом показался древний храм. Кирилл набрал воздуха.",
    "На этот раз Саша успела заглянуть в книгу заранее.",
  ],
  V02: [
    "— А куда делись ещё два мандарина?",
    "— Их забрали.",
    "— Хорошо, что у нас осталась запись выступления.",
  ],
  V03: [
    "— Так вот, если вернуться к вопросу о природе света…",
    "Саша перевернула страницу.",
  ],
  V04: [
    "Под заголовком «Сведения о пассажире» Саша нашла своё давнее прозвище.",
    "— Любопытно. В билетных кассах меня так ещё никто не называл.",
  ],
  memory: [
    "К Тбилиси на билете не осталось свободного места. Саша заложила им книгу.",
    "Много страниц спустя на уголке билета проступило кофейное пятно.",
  ],
};
export const vocabulary = {
  ordinary: "Смотри, какой красивый храм",
  academic: "Обрати внимание на удивительную сохранность сооружения",
  kirill:
    "Саша, а ты когда-нибудь задумывалась о корпускулярно-волновом дуализме?",
};
export const variableTasks = {
  V01: {
    prompt: 'Узнай, как звучит Кирилл в режиме "kirill"',
    hints: [
      'Вместо "ordinary" попробуй "academic" или "kirill"',
      "Напиши имя попутчика маленькими буквами",
    ],
    note: "Переменная хранит значение под именем. Здесь имя — vocabulary, а значение — строка, то есть текст в кавычках. Знак = записывает значение.",
    example: 'let vocabulary = "ordinary"',
    label: "Словарь Кирилла",
    prefix: "let vocabulary = ",
    options: ['"ordinary"', '"academic"', '"kirill"'],
    solution: '"kirill"',
  },
  V02: {
    prompt: "Восстанови три мандарина для повтора. Запиши число без кавычек",
    hints: ["Сравни две тройки", "У текста есть кавычки"],
    note: "Оператор typeof сообщает тип значения. Текст и число могут выглядеть одинаково. Для этого трюка мы принимаем только числа.",
    example: 'let jugglingItems = "3"\ntypeof jugglingItems',
    label: "Количество мандаринов",
    prefix: "let jugglingItems = ",
    options: ['"3"', "2", "3"],
    solution: "3",
  },
  V03: {
    prompt: "Оставь на минутку только дорогу",
    hints: [
      "Сейчас утверждение „Кирилл говорит“ верно",
      "Как записать, что оно больше не верно?",
    ],
    note: 'У логического значения два варианта — true и false. В кавычках "false" было бы текстом.',
    example: "let isTalking = true",
    label: "Кирилл говорит",
    prefix: "let isTalking = ",
    options: ["true", "false"],
    solution: "false",
  },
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
