import type { PaintedFloor } from './watercolorCourtsPainting';

export const foundationSourceWidth = 725;
export const foundationPaperInset = 178;

export const watercolorCourtFoundations = {
  width: foundationSourceWidth - foundationPaperInset,
  height: 2290,
  floors: [
    {
      year: 2017, upperEdge: [290, 259, 240, 223, 203, 194, 178, 172, 165, 170], inscription: [485, 244, 56, 32],
      exhibits: [[261, 327, 116, 46], [438, 294, 45, 62]],
    },
    {
      year: 2016, upperEdge: [405, 384, 368, 366, 365, 365, 362, 362, 366, 386], inscription: [477, 388, 50, 28],
      exhibits: [[143, 460, 66, 100], [435, 450, 135, 113]],
    },
    {
      year: 2015, upperEdge: [548, 539, 532, 532, 538, 537, 532, 530, 532, 535], inscription: [448, 570, 52, 29],
      exhibits: [[144, 616, 125, 106], [411, 642, 104, 68]],
    },
    {
      year: 2014, upperEdge: [716, 702, 692, 694, 699, 701, 700, 702, 688, 691], inscription: [431, 742, 41, 23],
      exhibits: [[196, 784, 102, 54], [477, 760, 46, 67]],
    },
    {
      year: 2013, upperEdge: [855, 845, 834, 830, 828, 829, 829, 822, 814, 817], inscription: [428, 858, 44, 24],
      exhibits: [[123, 896, 42, 61], [485, 896, 65, 109]],
    },
    {
      year: 2012, upperEdge: [990, 986, 973, 968, 967, 968, 961, 957, 955, 955], inscription: [436, 986, 45, 25],
      exhibits: [[172, 1037, 111, 70], [430, 1040, 60, 65]],
    },
    {
      year: 2011, upperEdge: [1102, 1095, 1088, 1087, 1088, 1085, 1082, 1078, 1076, 1071], inscription: [487, 1109, 45, 24],
      exhibits: [[113, 1163, 53, 115], [417, 1185, 56, 59]],
    },
    {
      year: 2010, upperEdge: [1247, 1244, 1246, 1246, 1248, 1246, 1245, 1240, 1234, 1225], inscription: [497, 1292, 56, 28],
      exhibits: [[137, 1397, 100, 35], [395, 1382, 75, 85]],
    },
    {
      year: 2009, upperEdge: [1442, 1443, 1448, 1448, 1449, 1450, 1446, 1441, 1437, 1425], inscription: [494, 1460, 60, 29],
      exhibits: [[175, 1524, 46, 68], [395, 1530, 100, 77]],
    },
    {
      year: 2008, upperEdge: [1601, 1592, 1593, 1594, 1597, 1596, 1594, 1590, 1589, 1587], inscription: [451, 1620, 53, 28],
      exhibits: [[158, 1702, 78, 90], [356, 1711, 63, 65]],
    },
    {
      year: 2007, upperEdge: [1780, 1768, 1764, 1766, 1770, 1772, 1773, 1770, 1773, 1776], inscription: [447, 1790, 63, 22],
      exhibits: [[124, 1877, 112, 59], [399, 1872, 71, 79]],
    },
    {
      year: 2006, upperEdge: [1925, 1923, 1922, 1921, 1920, 1920, 1921, 1916, 1914, 1919], inscription: [452, 1954, 52, 25],
      exhibits: [[136, 2015, 54, 80], [343, 2001, 84, 103]],
    },
    {
      year: 'basement', upperEdge: [2073, 2064, 2066, 2070, 2079, 2084, 2084, 2075, 2075, 2080], inscription: null,
      exhibits: [[91, 2195, 69, 50], [170, 2202, 104, 68], [359, 2201, 103, 63], [261, 2192, 63, 67], [451, 2198, 53, 58]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };

export const foundationStairs = [
  {
    year: 2017, run: 'dungeonWest', top: 239, bottom: 359, left: 45, right: 132,
    outline: 'M45 290 L70 269 L112 239 L127 243 L116 262 L99 285 L89 308 L104 322 L131 336 L132 355 L105 359 L75 347 L56 332 L47 317 Z',
  },
  {
    year: 2016, run: 'dungeonEast', top: 315, bottom: 550, left: 414, right: 546,
    outline: 'M414 315 L442 321 L477 329 L507 344 L527 368 L544 402 L546 443 L533 487 L519 522 L516 550 L478 547 L476 511 L496 483 L513 449 L520 422 L516 390 L504 374 L481 363 L446 359 L414 350 Z',
  },
  {
    year: 2015, run: 'dungeonEast', top: 523, bottom: 673, left: 475, right: 546,
    outline: 'M481 526 L515 523 L535 554 L546 593 L545 652 L538 668 L479 673 L475 660 L506 640 L517 620 L515 596 L498 573 L481 551 Z',
  },
  {
    year: 2014, run: 'dungeonEast', top: 657, bottom: 830, left: 468, right: 546,
    outline: 'M480 657 L512 659 L537 676 L546 690 L545 752 L532 774 L508 806 L505 830 L468 828 L470 812 L494 787 L515 762 L522 736 L512 710 L491 700 L476 682 Z',
  },
  {
    year: 2013, run: 'silverBridge', top: 811, bottom: 904, left: 254, right: 365,
    outline: 'M254 811 L278 811 L305 835 L335 858 L356 870 L365 895 L348 904 L328 886 L304 871 L278 847 L258 833 Z',
  },
  {
    year: 2012, run: 'silverBridge', top: 879, bottom: 980, left: 89, right: 340,
    outline: 'M322 879 L340 884 L340 901 L319 913 L278 933 L229 955 L181 969 L131 977 L92 980 L89 963 L129 951 L181 936 L231 917 L283 898 Z',
  },
  {
    year: 2012, run: 'silverWest', top: 947, bottom: 1095, left: 0, right: 115,
    outline: 'M100 947 L115 967 L92 986 L68 1002 L50 1020 L41 1040 L56 1070 L46 1094 L13 1095 L23 1069 L-2 1057 L-12 1029 L-1 1005 L18 985 L52 961 Z',
  },
  {
    year: 2011, run: 'silverWest', top: 1068, bottom: 1240, left: 0, right: 65,
    outline: 'M25 1068 L57 1072 L65 1082 L52 1100 L36 1113 L20 1140 L20 1160 L37 1180 L52 1195 L61 1216 L52 1236 L16 1240 L18 1216 L1 1194 L-16 1174 L-25 1154 L-17 1121 L5 1097 Z',
  },
  {
    year: 2011, run: 'silverWell', top: 1057, bottom: 1186, left: 272, right: 362,
    outline: 'M313 1057 L339 1058 L360 1073 L362 1093 L341 1110 L304 1124 L300 1136 L327 1147 L338 1165 L326 1181 L301 1186 L298 1175 L310 1166 L291 1158 L272 1144 L273 1128 L292 1110 L325 1095 L336 1084 L315 1075 Z',
  },
  {
    year: 2010, run: 'goldWest', top: 1213, bottom: 1430, left: 0, right: 62,
    outline: 'M29 1213 L56 1220 L47 1250 L23 1275 L5 1294 L-3 1313 L3 1339 L23 1364 L49 1387 L62 1412 L37 1430 L9 1424 L-3 1403 L-23 1384 L-36 1365 L-40 1341 L-32 1310 L-14 1283 L6 1261 Z',
  },
  {
    year: 2009, run: 'goldWest', top: 1410, bottom: 1570, left: 0, right: 131,
    outline: 'M24 1410 L56 1411 L68 1426 L49 1444 L35 1462 L40 1481 L64 1502 L93 1534 L127 1553 L131 1565 L68 1570 L54 1553 L27 1530 L5 1503 L-6 1478 L-3 1455 L12 1432 Z',
  },
  {
    year: 2008, run: 'goldEast', top: 1580, bottom: 1734, left: 470, right: 546,
    outline: 'M471 1580 L502 1583 L523 1602 L541 1630 L546 1681 L545 1730 L501 1734 L472 1720 L474 1693 L494 1665 L504 1637 L501 1614 L489 1599 L470 1595 Z',
  },
  {
    year: 2007, run: 'goldEast', top: 1710, bottom: 1797, left: 474, right: 545,
    outline: 'M479 1710 L517 1717 L540 1734 L545 1754 L535 1771 L508 1790 L492 1797 L479 1783 L497 1764 L516 1749 L514 1738 L493 1728 L474 1725 Z',
  },
  {
    year: 2006, run: 'goldEast', top: 1800, bottom: 1973, left: 466, right: 546,
    outline: 'M509 1800 L543 1802 L546 1836 L532 1871 L519 1895 L516 1919 L504 1950 L479 1973 L466 1968 L473 1940 L480 1913 L487 1882 L506 1856 L521 1828 L513 1814 Z',
  },
  {
    year: 2006, run: 'originsWest', top: 1912, bottom: 2068, left: 0, right: 35,
    outline: 'M-42 1914 L0 1912 L7 1930 L-5 1957 L-12 1977 L3 2005 L23 2027 L35 2044 L30 2061 L7 2068 L-7 2057 L-25 2031 L-45 2001 L-55 1975 L-53 1949 Z',
  },
  {
    year: 'basement', run: 'stacks', top: 2041, bottom: 2213, left: 400, right: 504,
    outline: 'M402 2043 L428 2041 L452 2061 L469 2080 L497 2102 L504 2128 L503 2159 L502 2209 L476 2213 L461 2202 L462 2176 L469 2155 L463 2136 L450 2120 L427 2097 L411 2084 L400 2065 Z',
  },
] satisfies { year: PaintedFloor['year'], run: string, top: number, bottom: number, left: number, right: number, outline: string }[];
