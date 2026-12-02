export type PaintedBounds = [centerX: number, centerY: number, width: number, height: number];

export interface OffsetFloor {
  year: number | 'basement'
  upperEdge: number[]
  inscription: PaintedBounds | null
  exhibits: PaintedBounds[]
}

export const offsetArchive = {
  width: 724,
  height: 3273,
  floors: [
    {
      year: 2017, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [528, 46, 63, 34],
      exhibits: [[374, 186, 193, 78], [542, 157, 88, 135]],
    },
    {
      year: 2016, upperEdge: [284, 259, 243, 242, 250, 252, 249, 239, 214, 214], inscription: [528, 293, 63, 35],
      exhibits: [[299, 427, 98, 139], [474, 409, 194, 146]],
    },
    {
      year: 2015, upperEdge: [534, 517, 500, 501, 509, 509, 503, 491, 472, 478], inscription: [528, 550, 64, 35],
      exhibits: [[309, 682, 146, 124], [520, 692, 177, 145]],
    },
    {
      year: 2014, upperEdge: [826, 817, 759, 777, 784, 793, 782, 765, 747, 771], inscription: [68, 866, 49, 31],
      exhibits: [[254, 961, 148, 69], [631, 940, 58, 103]],
    },
    {
      year: 2013, upperEdge: [936, 990, 1013, 1032, 1035, 1029, 1015, 1000, 1000, 1017], inscription: [67, 1074, 48, 32],
      exhibits: [[409, 1154, 81, 134], [595, 1129, 148, 180]],
    },
    {
      year: 2012, upperEdge: [1142, 1208, 1222, 1235, 1237, 1245, 1244, 1233, 1211, 1201], inscription: [68, 1273, 48, 32],
      exhibits: [[369, 1331, 246, 95], [569, 1319, 111, 129]],
    },
    {
      year: 2011, upperEdge: [1337, 1321, 1366, 1388, 1423, 1413, 1429, 1427, 1423, 1421], inscription: [69, 1486, 48, 36],
      exhibits: [[222, 1579, 217, 258], [546, 1657, 147, 109]],
    },
    {
      year: 2010, upperEdge: [1675, 1692, 1724, 1742, 1752, 1758, 1757, 1753, 1734, 1714], inscription: [687, 1864, 52, 34],
      exhibits: [[320, 1957, 109, 71], [436, 1953, 84, 100]],
    },
    {
      year: 2009, upperEdge: [2041, 1985, 1978, 1994, 2012, 2027, 2016, 2021, 2014, 2010], inscription: [687, 2095, 52, 35],
      exhibits: [[272, 2133, 73, 116], [539, 2146, 83, 76]],
    },
    {
      year: 2008, upperEdge: [2233, 2194, 2177, 2198, 2214, 2220, 2220, 2219, 2213, 2204], inscription: [686, 2340, 54, 34],
      exhibits: [[265, 2401, 149, 144], [510, 2414, 73, 113]],
    },
    {
      year: 2007, upperEdge: [2418, 2446, 2477, 2494, 2501, 2502, 2499, 2493, 2481, 2458], inscription: [684, 2568, 53, 33],
      exhibits: [[304, 2656, 184, 84], [478, 2642, 85, 102]],
    },
    {
      year: 2006, upperEdge: [2637, 2682, 2691, 2704, 2704, 2707, 2703, 2699, 2685, 2682], inscription: [684, 2778, 52, 32],
      exhibits: [[219, 2846, 74, 124], [530, 2849, 223, 108]],
    },
    {
      year: 'basement', upperEdge: [2987, 2901, 2913, 2920, 2930, 2935, 2927, 2926, 2918, 2894], inscription: null,
      exhibits: [[186, 3031, 135, 51], [384, 3037, 182, 69], [584, 3050, 150, 64], [333, 3121, 88, 100], [440, 3123, 77, 105]],
    },
  ],
} satisfies { width: number, height: number, floors: OffsetFloor[] };
