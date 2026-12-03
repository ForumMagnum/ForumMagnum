export type PaintedBounds = [centerX: number, centerY: number, width: number, height: number];

export interface PaintedFloor {
  year: number | 'basement'
  upperEdge: number[]
  inscription: PaintedBounds | null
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
    },
    {
      year: 2026, upperEdge: [795, 699, 618, 539, 424, 414, 419, 400, 387, 375], inscription: [855, 442, 91, 34],
    },
    {
      year: 2025, upperEdge: [844, 755, 665, 603, 566, 581, 591, 559, 540, 529], inscription: [767, 576, 108, 39],
    },
    {
      year: 2024, upperEdge: [968, 897, 904, 931, 963, 934, 888, 844, 800, 763], inscription: [630, 931, 100, 37],
    },
    {
      year: 2023, upperEdge: [1432, 1365, 1319, 1351, 1368, 1353, 1327, 1287, 1237, 1220], inscription: [690, 1357, 93, 46],
    },
    {
      year: 2022, upperEdge: [1734, 1676, 1637, 1649, 1661, 1662, 1654, 1641, 1627, 1629], inscription: [490, 1653, 112, 42],
    },
    {
      year: 2021, upperEdge: [1799, 1851, 1874, 1882, 1885, 1894, 1895, 1891, 1877, 1831], inscription: [479, 1903, 110, 39],
    },
    {
      year: 2020, upperEdge: [2085, 2116, 2130, 2140, 2144, 2145, 2142, 2134, 2115, 2066], inscription: [469, 2170, 137, 43],
    },
    {
      year: 2019, upperEdge: [2422, 2417, 2440, 2433, 2428, 2425, 2424, 2422, 2398, 2410], inscription: [103, 2517, 65, 41],
    },
    {
      year: 2018, upperEdge: [2549, 2613, 2673, 2678, 2680, 2681, 2681, 2680, 2680, 2651], inscription: [185, 2726, 67, 42],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };
