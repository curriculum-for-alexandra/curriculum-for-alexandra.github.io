export const tonicStories = {
  T01: [
    "Из соседней комнаты донёсся тихий металлический звон.",
    "Александра подняла глаза от книги.",
    "— Джин? — предположил Кирилл.",
    "— Тоник.",
    "— Откуда ты знаешь?",
    "— Джин бы уже закончил.",
    "Из соседней комнаты донёсся ещё один тихий металлический звон.",
  ],
  T02: [
    "— Сколько у тебя было колец? — спросил Кирилл.",
    "— Сейчас или до того, как мы начали читать?",
    "— А это существенно?",
    "— Для чистоты эксперимента — да.",
  ],
};

export const inventory = [
  "Кольцо",
  "Ещё одно кольцо",
  "Флакон духов",
  "Ещё один флакон духов",
];

export const tonicTasks = {
  T01: {
    prompt: "Допиши оба флакона. Предметы можно поменять местами.",
    starter: 'const items = [\n  "Кольцо",\n  "Ещё одно кольцо"\n]',
    hints: [
      "Массив хранит значения по порядку. Каких предметов в нём не хватает?",
      "Квадратные скобки отмечают границы массива, а запятые разделяют элементы.",
    ],
    note: "Массив хранит несколько значений по порядку.",
    example:
      "const items = [\n" +
      inventory.map((item) => '  "' + item + '"').join(",\n") +
      "\n]",
  },
  T02: {
    prompt: "Узнай длину массива и столкни первый флакон духов по индексу.",
    starter: "tonic.pushSlowly(items[0])",
    hints: [
      "Счёт позиций начинается с нуля. Где стоит первый флакон?",
      "Длину сообщает items.length, а предмет — items[номер].",
    ],
    note: "Первый индекс равен 0, последний — length - 1.",
    example: "items.length\ntonic.pushSlowly(items[2])",
  },
};

export const tonicIds = [
  "T01",
  "T02",
  "T03",
  "T04",
  "T05",
  "T06",
  "T07",
] as const;
export type TonicId = (typeof tonicIds)[number];
export const isTonicPage = (id: string): id is TonicId =>
  tonicIds.some((t) => t === id);
export const extended = [...inventory, "Карандаш", "Ластик"];
export const withCoffee = [inventory[0], inventory[2], "Кофе", inventory[1]];
export const otherItems = ["Карандаш", "Ручка", "Ластик"];
export function tableFor(id: TonicId, second = false) {
  if (id === "T03" && second) return extended;
  if (id === "T07" && second) return otherItems;
  return id >= "T05" ? withCoffee : inventory;
}
