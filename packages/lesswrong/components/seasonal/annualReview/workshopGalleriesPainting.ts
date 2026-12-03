import type { OffsetFloor } from './offsetTowerPaintings';

export const workshopGalleriesPainting = {
  width: 1088,
  height: 1445,
  floors: [
    {
      year: 2027, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [514, 358, 169, 66],
      exhibits: [],
    },
    {
      year: 2026, upperEdge: [455, 380, 382, 384, 389, 395, 406, 432, 474, 487], inscription: [513, 668, 166, 66],
      exhibits: [],
    },
    {
      year: 2025, upperEdge: [680, 630, 659, 675, 683, 678, 646, 555, 513, 509], inscription: [513, 937, 164, 62],
      exhibits: [],
    },
    {
      year: 2024, upperEdge: [951, 885, 909, 936, 952, 942, 904, 831, 811, 820], inscription: [514, 1175, 162, 57],
      exhibits: [[284, 1035, 135, 150], [464, 1040, 181, 117], [645, 1011, 85, 137], [929, 966, 110, 96], null, [756, 972, 79, 100], null],
    },
    {
      year: 2023, upperEdge: [1177, 1093, 1136, 1165, 1184, 1180, 1134, 1069, 1052, 975], inscription: [515, 1372, 166, 61],
      exhibits: [[257, 1236, 120, 59], [457, 1249, 111, 85], null, [382, 1260, 39, 73], null, [618, 1271, 169, 89], [803, 1218, 97, 104]],
    },
  ],
} satisfies { width: number, height: number, floors: OffsetFloor[] };
