// Per-capita GDP (人均GDP, yuan) for the 11 county-level units of Jining City,
// Shandong Province. Source: 《济宁统计年鉴》(Jining Statistical Yearbook,
// Jining Municipal Bureau of Statistics). Years 2020-2024 only.
// DO NOT change any number.

export const YEARS = [2020, 2021, 2022, 2023, 2024];

export const COUNTIES: { name: string; color: string }[] = [
  { name: "兖州区", color: "#D64545" },
  { name: "邹城市", color: "#EF8354" },
  { name: "微山县", color: "#2E86AB" },
  { name: "曲阜市", color: "#2A9D8F" },
  { name: "任城区", color: "#7B5EA7" },
  { name: "鱼台县", color: "#4C9F70" },
  { name: "金乡县", color: "#C9A227" },
  { name: "嘉祥县", color: "#5B8DEF" },
  { name: "汶上县", color: "#D96C9B" },
  { name: "泗水县", color: "#8C7B6C" },
  { name: "梁山县", color: "#6A994E" },
];

export const DATA: Record<number, Record<string, number>> = {
  2020: {
    任城区: 51049,
    兖州区: 94594,
    微山县: 60647,
    鱼台县: 42121,
    金乡县: 33838,
    嘉祥县: 31018,
    汶上县: 32222,
    泗水县: 33643,
    梁山县: 32275,
    曲阜市: 56720,
    邹城市: 69833,
  },
  2021: {
    任城区: 54977,
    兖州区: 108655,
    微山县: 69753,
    鱼台县: 52177,
    金乡县: 38843,
    嘉祥县: 35330,
    汶上县: 36560,
    泗水县: 37572,
    梁山县: 36857,
    曲阜市: 64747,
    邹城市: 82559,
  },
  2022: {
    任城区: 56640,
    兖州区: 109960,
    微山县: 72383,
    鱼台县: 55546,
    金乡县: 41369,
    嘉祥县: 37607,
    汶上县: 39028,
    泗水县: 40347,
    梁山县: 39673,
    曲阜市: 68840,
    邹城市: 87275,
  },
  2023: {
    任城区: 59823,
    兖州区: 114997,
    微山县: 75089,
    鱼台县: 61236,
    金乡县: 45471,
    嘉祥县: 41819,
    汶上县: 43148,
    泗水县: 43734,
    梁山县: 43258,
    曲阜市: 72335,
    邹城市: 91592,
  },
  2024: {
    任城区: 61619,
    兖州区: 118900,
    微山县: 79399,
    鱼台县: 64598,
    金乡县: 48279,
    嘉祥县: 44274,
    汶上县: 45602,
    泗水县: 44544,
    梁山县: 45436,
    曲阜市: 74564,
    邹城市: 96930,
  },
};

export const MAX_VALUE = 118900; // max across all years (兖州区 2024)

export const fmtValue = (v: number): string =>
  `${Math.round(v).toLocaleString("en-US")}元`;
