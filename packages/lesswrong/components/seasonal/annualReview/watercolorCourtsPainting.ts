export type PaintedBounds = [centerX: number, centerY: number, width: number, height: number];

export interface PaintedFloor {
  year: number | 'basement'
  upperEdge: number[]
  inscription: PaintedBounds | null
  exhibits: PaintedBounds[]
}

export function courtBandStyle(top: number, bottom: number, panelHeight: number) {
  const height = bottom - top;
  return {
    top: `${100 * top / panelHeight}%`, height: `${100 * height / panelHeight}%`,
    '--paint-height': `${100 * panelHeight / height}%`, '--paint-position': `${100 * top / (panelHeight - height)}%`,
  };
}

export const watercolorCourtsPainting = {
  width: 983,
  height: 3231,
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
      exhibits: [[244, 1048, 111, 123], [391, 1076, 87, 69], [558, 1046, 86, 118], [677, 1069, 86, 74], [353, 1239, 189, 160], [562, 1253, 70, 107], [858, 1102, 77, 77]],
    },
    {
      year: 2023, upperEdge: [1432, 1365, 1319, 1351, 1368, 1353, 1327, 1287, 1237, 1220], inscription: [690, 1357, 93, 46],
      exhibits: [[199, 1452, 107, 62], [364, 1447, 114, 118], [553, 1466, 72, 128], [262, 1513, 59, 96], [412, 1590, 128, 97], [589, 1551, 202, 103], [781, 1513, 118, 104]],
    },
    {
      year: 2022, upperEdge: [1734, 1676, 1637, 1649, 1661, 1662, 1654, 1641, 1627, 1629], inscription: [490, 1653, 112, 42],
      exhibits: [[273, 1791, 57, 56], [184, 1826, 52, 75], [553, 1767, 139, 67], [525, 1820, 202, 69], [387, 1830, 52, 71], [596, 1858, 79, 55], [802, 1743, 52, 86]],
    },
    {
      year: 2021, upperEdge: [1799, 1851, 1874, 1882, 1885, 1894, 1895, 1891, 1877, 1831], inscription: [479, 1903, 110, 39],
      exhibits: [[276, 2059, 71, 50], [419, 2061, 52, 59], [524, 2041, 64, 71], [160, 1987, 64, 114], [606, 2033, 61, 108], [309, 2000, 52, 50], [734, 1977, 225, 125]],
    },
    {
      year: 2020, upperEdge: [2085, 2116, 2130, 2140, 2144, 2145, 2142, 2134, 2115, 2066], inscription: [469, 2170, 137, 43],
      exhibits: [[129, 2327, 87, 131], [289, 2315, 132, 85], [414, 2289, 121, 60], [572, 2247, 58, 50], [477, 2250, 72, 78], [590, 2348, 104, 50], [788, 2232, 75, 104]],
    },
    {
      year: 2019, upperEdge: [2422, 2417, 2440, 2433, 2428, 2425, 2424, 2422, 2398, 2410], inscription: [103, 2517, 65, 41],
      exhibits: [[218, 2581, 62, 66], [392, 2584, 94, 123], [575, 2523, 115, 54], [249, 2492, 192, 78], [520, 2599, 98, 95], [646, 2597, 87, 91], [782, 2656, 52, 50]],
    },
    {
      year: 2018, upperEdge: [2549, 2613, 2673, 2678, 2680, 2681, 2681, 2680, 2680, 2651], inscription: [185, 2726, 67, 42],
      exhibits: [[198, 2836, 124, 63], [327, 2838, 116, 102], [586, 2825, 107, 63], [641, 2745, 80, 104], [669, 2849, 105, 95], [477, 2868, 157, 96], [768, 2788, 60, 108]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };
