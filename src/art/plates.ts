import cover from "./plates/cover.webp";
import airport from "./plates/airport.webp";
import cosmo from "./plates/cosmo.webp";
import spells from "./plates/spells.webp";
import bench from "./plates/bench.webp";
import road from "./plates/road.webp";
import brew from "./plates/brew.webp";
import coffee from "./plates/coffee.webp";
import sky from "./plates/sky.webp";
import mandarinsGift from "./plates/mandarinsgift.webp";
import mandarinsJuggling from "./plates/mandarinsjuggling.webp";
import mandarinsEndless from "./plates/mandarinsendless.webp";
import mandarinsCaught from "./plates/mandarinscaught.webp";
import sharedMandarin from "./plates/sharedmandarin.webp";
import mandarin from "./plates/onemandarin.webp";
import monastery from "./plates/monastery.webp";
import musicOn from "./plates/musicon.webp";
import driverSinging from "./plates/driversinging.webp";
import musicOff from "./plates/musicoff.webp";
import goat from "./plates/goat.webp";
import tbilisi from "./plates/tbilisi.webp";
import room from "./room.webp";

const landscape = { width: 1536, height: 1024 };
export const mandarins = {
  gift: {
    src: mandarinsGift,
    ...landscape,
    alt: "Попутчица с золотой брошью вручает Кириллу три мандарина",
  },
  juggling: {
    src: mandarinsJuggling,
    ...landscape,
    alt: "Кирилл жонглирует тремя мандаринами, попутчица смотрит на них",
  },
  endless: {
    src: mandarinsEndless,
    ...landscape,
    alt: "Кирилл никак не может остановиться и с мольбой смотрит на Александру, пока три мандарина всё ещё в воздухе",
  },
  caught: {
    src: mandarinsCaught,
    ...landscape,
    alt: "Кирилл поймал все три мандарина",
  },
};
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
    states: ["title"],
    points: {},
  },
  spells: {
    src: spells,
    ...landscape,
    alt: "Страница книги переворачивается сама. Из неё вылетает золотая пыль и складывается в небе в созвездие скачущей козы. Александра с улыбкой смотрит на него.",
    states: ["spells"],
    points: {},
  },
  road: {
    src: road,
    ...landscape,
    alt: "В маршрутке из Еревана в Тбилиси попутчица с золотой брошью обращается к Саше. Кирилл сидит через проход. За окном храм.",
    states: ["ride"],
    points: {},
  },
  mandarin: {
    src: mandarin,
    ...landscape,
    alt: "Александра держит на ладони последний мандарин. На коленях открытая книга. Кирилл смотрит на мандарин.",
    states: ["program"],
    points: {},
  },
  sharedMandarin: {
    src: sharedMandarin,
    ...landscape,
    alt: "Кирилл и Саша улыбаются друг другу. У каждого в ладони по половинке мандарина.",
    states: ["program"],
    points: {},
  },
  monastery: {
    src: monastery,
    ...landscape,
    alt: "Кирилл поднял палец и собирается что-то сказать. Александра держит открытую книгу. За окном маршрутки древний храм.",
    states: ["program"],
    points: {},
  },
  musicOn: {
    src: musicOn,
    ...landscape,
    alt: "Из радио гремит музыка. Водитель сияет, Кирилл и Александра закрывают уши.",
    states: ["program"],
    points: {},
  },
  driverSinging: {
    src: driverSinging,
    ...landscape,
    alt: "Водитель поёт во весь голос. Кирилл пытается его перекричать.",
    states: ["program"],
    points: {},
  },
  musicOff: {
    src: musicOff,
    ...landscape,
    alt: "Радио молчит. Водитель озадачен, Кирилл и Александра с улыбкой переглядываются.",
    states: ["program"],
    points: {},
  },
  goat: {
    src: goat,
    ...landscape,
    alt: "На закате у горной дороги стоит вислоухая коза с золотой брошью на ошейнике. Маршрутка уезжает к храму.",
    states: ["story"],
    points: {},
  },
  tbilisi: {
    src: tbilisi,
    ...landscape,
    alt: "Вечерняя улица Тбилиси. Кирилл с дорожной сумкой и Александра с книгой и чемоданом смотрят друг на друга.",
    states: ["program"],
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
