import { offsetTowerFoundations, type OffsetFloor, type PaintedBounds } from './offsetTowerPaintings';

export const readingRoomsPainting = {
  width: 983,
  height: 3457,
  floors: [
    {
      year: 2027, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [804, 366, 95, 35],
      exhibits: [],
    },
    {
      year: 2026, upperEdge: [795, 699, 618, 539, 424, 414, 419, 400, 387, 375], inscription: [855, 442, 91, 34],
      exhibits: [],
    },
    {
      year: 2025, upperEdge: [844, 755, 665, 603, 566, 581, 591, 559, 540, 529], inscription: [767, 576, 108, 39],
      exhibits: [],
    },
    {
      year: 2024, upperEdge: [968, 897, 904, 931, 963, 934, 888, 844, 800, 763], inscription: [630, 931, 100, 37],
      exhibits: [[247, 1062, 73, 81], [390, 1072, 57, 51], [556, 1057, 52, 90], [677, 1074, 73, 54], [338, 1231, 162, 123], [561, 1246, 52, 81], [853, 1123, 46, 52]],
    },
    {
      year: 2023, upperEdge: [1463, 1316, 1305, 1341, 1354, 1353, 1327, 1283, 1241, 1209], inscription: [689, 1356, 100, 35],
      exhibits: [[198, 1452, 88, 47], [361, 1449, 105, 95], [552, 1461, 69, 105], [270, 1520, 47, 84], [422, 1596, 95, 78], [583, 1562, 179, 98], [787, 1506, 96, 83]],
    },
    {
      year: 2022, upperEdge: [1773, 1684, 1643, 1665, 1677, 1687, 1662, 1628, 1599, 1586], inscription: [714, 1672, 103, 39],
      exhibits: [[321, 1893, 30, 44], [383, 1929, 27, 42], [410, 1856, 81, 47], [596, 1902, 208, 83], [220, 1903, 39, 74], null, null],
    },
    {
      year: 2021, upperEdge: [1918, 1934, 1949, 1964, 1974, 1988, 2006, 2001, 1979, 1954], inscription: [258, 1979, 115, 46],
      exhibits: [[620, 2182, 37, 22], [540, 2157, 47, 30], null, [242, 2091, 59, 125], [714, 2146, 56, 64], [665, 2174, 27, 27], null],
    },
    {
      year: 2020, upperEdge: [2145, 2190, 2222, 2239, 2258, 2265, 2265, 2251, 2226, 2197], inscription: [269, 2248, 125, 44],
      exhibits: [null, [101, 2425, 105, 73], [365, 2415, 137, 76], null, [481, 2325, 34, 49], [508, 2440, 91, 39], [284, 2319, 61, 64]],
    },
    {
      year: 2019, upperEdge: [2609, 2592, 2616, 2619, 2624, 2626, 2621, 2611, 2613, 2648], inscription: [166, 2729, 52, 39],
      exhibits: [[559, 2808, 19, 22], [270, 2797, 74, 79], null, [84, 2743, 78, 46], [429, 2790, 54, 46], [372, 2793, 68, 69], [760, 2857, 27, 32]],
    },
    {
      year: 2018, upperEdge: [2846, 2871, 2884, 2893, 2900, 2898, 2883, 2888, 2915, 2966], inscription: [117, 2984, 61, 37],
      exhibits: [[220, 3111, 64, 24], [160, 3080, 83, 59], [282, 3123, 64, 24], [583, 2972, 39, 74], [676, 3067, 86, 42], [414, 3084, 138, 54], [733, 3040, 29, 79]],
    },
  ],
} satisfies { width: number, height: number, floors: OffsetFloor[] };

export const upperGalleriesPainting = {
  width: 983,
  height: 1601,
  floors: readingRoomsPainting.floors.filter(floor => floor.year >= 2023).map(floor => {
    switch (floor.year) {
      case 2026: return {...floor, inscription: [781, 575, 104, 42]};
      case 2025: return {...floor, inscription: null};
      case 2023: return {...floor, exhibits: [[195, 1441, 37, 26], [351, 1460, 63, 72], [515, 1470, 36, 71], null, null, null, [735, 1470, 102, 53]]};
      default: return floor;
    }
  }),
} satisfies { width: number, height: number, floors: OffsetFloor[] };

const dungeonHeightIncrease = 178;

function shiftDungeonBounds([x, y, width, height]: PaintedBounds): PaintedBounds {
  return [x, y + dungeonHeightIncrease, width, height];
}

export const dungeonFoundationsPainting = {
  width: offsetTowerFoundations.width,
  height: offsetTowerFoundations.height + dungeonHeightIncrease,
  floors: [
    {
      year: 2017, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [615, 198, 72, 40],
      exhibits: [[355, 369, 178, 68], [558, 347, 83, 109]],
    },
    ...offsetTowerFoundations.floors.slice(1).map(floor => ({
      year: floor.year,
      upperEdge: floor.year === 2016
        ? [506, 453, 444, 445, 452, 451, 450, 449, 437, 452]
        : floor.upperEdge.map(y => y + dungeonHeightIncrease),
      inscription: floor.inscription && shiftDungeonBounds(floor.inscription),
      exhibits: floor.exhibits.map(shiftDungeonBounds),
    })),
  ],
} satisfies { width: number, height: number, floors: OffsetFloor[] };
