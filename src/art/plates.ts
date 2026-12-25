import cover from "./plates/cover.webp";
import airport from "./plates/airport.webp";
import cosmo from "./plates/cosmo.webp";
import bench from "./plates/bench.webp";
import road from "./plates/road.webp";
import brew from "./plates/brew.webp";
import coffee from "./plates/coffee.webp";
import sky from "./plates/sky.webp";
import room from "./room.webp";

const landscape = { width: 1536, height: 1024 };
export const plates = {
  cover: {
    src: cover,
    width: 1024,
    height: 1536,
    alt: "На тёмном переплёте золотятся фары маршрутки на горной дороге",
    states: ["new", "resume"],
    points: {},
  },
  airport: {
    src: airport,
    ...landscape,
    alt: "Саша с билетом ждёт рейса в Звартноце. За стеклом горы Еревана.",
    states: ["cancelled", "update", "bus", "wheels"],
    points: { board: [0.29, 0.28] },
  },
  bench: {
    src: bench,
    ...landscape,
    alt: "Саша сидит на скамейке у остановки. Одна рука лежит на колене, другая касается книги с золотой козой на переплёте. Вдали показалась маршрутка.",
    states: ["bench"],
    points: {},
  },
  cosmo: {
    src: cosmo,
    ...landscape,
    alt: "Александра читает книгу с золотой козой на обложке. Над страницами парит крошечная планета с кольцами.",
    states: ["title", "spells"],
    points: {},
  },
  road: {
    src: road,
    ...landscape,
    alt: "В маршрутке из Еревана в Тбилиси попутчица с золотой брошью обращается к Саше. Кирилл сидит через проход. За окном храм.",
    states: ["ride", "stop", "replay", "halves", "energy"],
    points: {},
  },
  brew: {
    src: brew,
    ...landscape,
    alt: "Саша держит чайник над воронкой. Кирилл следит за приготовлением кофе.",
    states: [0, 1, 2],
    points: {},
  },
  coffee: {
    src: coffee,
    ...landscape,
    alt: "Саша и Кирилл в ереванской кофейне. На столе книга, билет и две чашки.",
    states: [2, 1, 0, "lamps"],
    points: {},
  },
  sky: {
    src: sky,
    ...landscape,
    alt: "Под крылом самолёта горная дорога, крошечная маршрутка и три мандарина",
    states: ["flight"],
    points: {},
  },
  room: {
    src: room,
    width: 746,
    height: 716,
    alt: "Саша и Кирилл за кофе у окна заснеженного Еревана. Слева Джин прижал лапой закладку. Справа Тоник смотрит прямо на тебя, подталкивая флакон к краю.",
    states: ["rest", "ribbon", "stain", "bottle"],
    points: { F02: [0.158, 0.78], F03: [0.92, 0.644] },
  },
};
