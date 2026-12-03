import type { PaintedFloor } from './watercolorCourtsPainting';

export const foundationSourceWidth = 725;
export const foundationPaperInset = 178;

export const watercolorCourtFoundations = {
  width: foundationSourceWidth - foundationPaperInset,
  height: 2145,
  floors: [
    {
      year: 2017, upperEdge: [69, 58, 55, 54, 54, 54, 54, 56, 54, 56], inscription: [479, 98, 51, 30],
      exhibits: [[206, 175, 130, 46], [422, 147, 45, 66]],
    },
    {
      year: 2016, upperEdge: [235, 231, 223, 220, 220, 220, 220, 221, 221, 237], inscription: [477, 243, 50, 28],
      exhibits: [[143, 315, 66, 100], [435, 305, 135, 113]],
    },
    {
      year: 2015, upperEdge: [403, 394, 387, 387, 393, 392, 387, 385, 387, 390], inscription: [448, 425, 52, 29],
      exhibits: [[144, 471, 125, 106], [411, 497, 104, 68]],
    },
    {
      year: 2014, upperEdge: [571, 557, 547, 549, 554, 556, 555, 557, 543, 546], inscription: [431, 597, 41, 23],
      exhibits: [[196, 639, 102, 54], [477, 615, 46, 67]],
    },
    {
      year: 2013, upperEdge: [710, 700, 689, 685, 683, 684, 684, 677, 669, 672], inscription: [428, 713, 44, 24],
      exhibits: [[123, 751, 42, 61], [485, 751, 65, 109]],
    },
    {
      year: 2012, upperEdge: [845, 841, 828, 823, 822, 823, 816, 812, 810, 810], inscription: [436, 841, 45, 25],
      exhibits: [[172, 892, 111, 70], [430, 895, 60, 65]],
    },
    {
      year: 2011, upperEdge: [957, 950, 943, 942, 943, 940, 937, 933, 931, 926], inscription: [487, 964, 45, 24],
      exhibits: [[113, 1018, 53, 115], [417, 1040, 56, 59]],
    },
    {
      year: 2010, upperEdge: [1102, 1099, 1101, 1101, 1103, 1101, 1100, 1095, 1089, 1080], inscription: [497, 1147, 56, 28],
      exhibits: [[137, 1252, 100, 35], [395, 1237, 75, 85]],
    },
    {
      year: 2009, upperEdge: [1297, 1298, 1303, 1303, 1304, 1305, 1301, 1296, 1292, 1280], inscription: [494, 1315, 60, 29],
      exhibits: [[175, 1379, 46, 68], [395, 1385, 100, 77]],
    },
    {
      year: 2008, upperEdge: [1456, 1447, 1448, 1449, 1452, 1451, 1449, 1445, 1444, 1442], inscription: [451, 1475, 53, 28],
      exhibits: [[158, 1557, 78, 90], [356, 1566, 63, 65]],
    },
    {
      year: 2007, upperEdge: [1635, 1623, 1619, 1621, 1625, 1627, 1628, 1625, 1628, 1631], inscription: [447, 1645, 63, 22],
      exhibits: [[124, 1732, 112, 59], [399, 1727, 71, 79]],
    },
    {
      year: 2006, upperEdge: [1780, 1778, 1777, 1776, 1775, 1775, 1776, 1771, 1769, 1774], inscription: [452, 1809, 52, 25],
      exhibits: [[136, 1870, 54, 80], [343, 1856, 84, 103]],
    },
    {
      year: 'basement', upperEdge: [1928, 1919, 1921, 1925, 1934, 1939, 1939, 1930, 1930, 1935], inscription: null,
      exhibits: [[91, 2050, 69, 50], [170, 2057, 104, 68], [359, 2056, 103, 63], [261, 2047, 63, 67], [451, 2053, 53, 58]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };

export const foundationStairs = [
  {
    year: 2017, run: 'dungeonWest', top: 50, bottom: 208, left: 3, right: 81,
    outline: 'M4 88 L14 75 L42 56 L78 50 L81 57 L64 71 L48 83 L37 94 L28 110 L26 126 L35 144 L48 155 L66 169 L68 195 L54 208 L42 200 L42 183 L21 164 L7 147 L3 127 L3 107 Z',
  },
  {
    year: 2016, run: 'dungeonEast', top: 170, bottom: 405, left: 414, right: 546,
    outline: 'M414 170 L442 176 L477 184 L507 199 L527 223 L544 257 L546 298 L533 342 L519 377 L516 405 L478 402 L476 366 L496 338 L513 304 L520 277 L516 245 L504 229 L481 218 L446 214 L414 205 Z',
  },
  {
    year: 2015, run: 'dungeonEast', top: 378, bottom: 528, left: 475, right: 546,
    outline: 'M481 381 L515 378 L535 409 L546 448 L545 507 L538 523 L479 528 L475 515 L506 495 L517 475 L515 451 L498 428 L481 406 Z',
  },
  {
    year: 2014, run: 'dungeonEast', top: 512, bottom: 685, left: 468, right: 546,
    outline: 'M480 512 L512 514 L537 531 L546 545 L545 607 L532 629 L508 661 L505 685 L468 683 L470 667 L494 642 L515 617 L522 591 L512 565 L491 555 L476 537 Z',
  },
  {
    year: 2013, run: 'silverBridge', top: 666, bottom: 759, left: 254, right: 365,
    outline: 'M254 666 L278 666 L305 690 L335 713 L356 725 L365 750 L348 759 L328 741 L304 726 L278 702 L258 688 Z',
  },
  {
    year: 2012, run: 'silverBridge', top: 734, bottom: 835, left: 89, right: 340,
    outline: 'M322 734 L340 739 L340 756 L319 768 L278 788 L229 810 L181 824 L131 832 L92 835 L89 818 L129 806 L181 791 L231 772 L283 753 Z',
  },
  {
    year: 2012, run: 'silverWest', top: 802, bottom: 950, left: 0, right: 115,
    outline: 'M100 802 L115 822 L92 841 L68 857 L50 875 L41 895 L56 925 L46 949 L13 950 L23 924 L-2 912 L-12 884 L-1 860 L18 840 L52 816 Z',
  },
  {
    year: 2011, run: 'silverWest', top: 923, bottom: 1095, left: 0, right: 65,
    outline: 'M25 923 L57 927 L65 937 L52 955 L36 968 L20 995 L20 1015 L37 1035 L52 1050 L61 1071 L52 1091 L16 1095 L18 1071 L1 1049 L-16 1029 L-25 1009 L-17 976 L5 952 Z',
  },
  {
    year: 2011, run: 'silverWell', top: 912, bottom: 1041, left: 272, right: 362,
    outline: 'M313 912 L339 913 L360 928 L362 948 L341 965 L304 979 L300 991 L327 1002 L338 1020 L326 1036 L301 1041 L298 1030 L310 1021 L291 1013 L272 999 L273 983 L292 965 L325 950 L336 939 L315 930 Z',
  },
  {
    year: 2010, run: 'goldWest', top: 1068, bottom: 1285, left: 0, right: 62,
    outline: 'M29 1068 L56 1075 L47 1105 L23 1130 L5 1149 L-3 1168 L3 1194 L23 1219 L49 1242 L62 1267 L37 1285 L9 1279 L-3 1258 L-23 1239 L-36 1220 L-40 1196 L-32 1165 L-14 1138 L6 1116 Z',
  },
  {
    year: 2009, run: 'goldWest', top: 1265, bottom: 1425, left: 0, right: 131,
    outline: 'M24 1265 L56 1266 L68 1281 L49 1299 L35 1317 L40 1336 L64 1357 L93 1389 L127 1408 L131 1420 L68 1425 L54 1408 L27 1385 L5 1358 L-6 1333 L-3 1310 L12 1287 Z',
  },
  {
    year: 2008, run: 'goldEast', top: 1435, bottom: 1589, left: 470, right: 546,
    outline: 'M471 1435 L502 1438 L523 1457 L541 1485 L546 1536 L545 1585 L501 1589 L472 1575 L474 1548 L494 1520 L504 1492 L501 1469 L489 1454 L470 1450 Z',
  },
  {
    year: 2007, run: 'goldEast', top: 1565, bottom: 1652, left: 474, right: 545,
    outline: 'M479 1565 L517 1572 L540 1589 L545 1609 L535 1626 L508 1645 L492 1652 L479 1638 L497 1619 L516 1604 L514 1593 L493 1583 L474 1580 Z',
  },
  {
    year: 2006, run: 'goldEast', top: 1655, bottom: 1828, left: 466, right: 546,
    outline: 'M509 1655 L543 1657 L546 1691 L532 1726 L519 1750 L516 1774 L504 1805 L479 1828 L466 1823 L473 1795 L480 1768 L487 1737 L506 1711 L521 1683 L513 1669 Z',
  },
  {
    year: 2006, run: 'originsWest', top: 1767, bottom: 1923, left: 0, right: 35,
    outline: 'M-42 1769 L0 1767 L7 1785 L-5 1812 L-12 1832 L3 1860 L23 1882 L35 1899 L30 1916 L7 1923 L-7 1912 L-25 1886 L-45 1856 L-55 1830 L-53 1804 Z',
  },
  {
    year: 'basement', run: 'stacks', top: 1896, bottom: 2068, left: 400, right: 504,
    outline: 'M402 1898 L428 1896 L452 1916 L469 1935 L497 1957 L504 1983 L503 2014 L502 2064 L476 2068 L461 2057 L462 2031 L469 2010 L463 1991 L450 1975 L427 1952 L411 1939 L400 1920 Z',
  },
] satisfies { year: PaintedFloor['year'], run: string, top: number, bottom: number, left: number, right: number, outline: string }[];
