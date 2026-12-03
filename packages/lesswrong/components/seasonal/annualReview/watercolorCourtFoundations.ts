import type { PaintedFloor } from './watercolorCourtsPainting';

export const foundationSourceWidth = 725;
export const foundationPaperInset = 178;

export const watercolorCourtFoundations = {
  width: foundationSourceWidth - foundationPaperInset,
  height: 2233,
  floors: [
    {
      year: 2017, upperEdge: [157, 146, 143, 142, 142, 142, 142, 144, 142, 144], inscription: [479, 186, 51, 30],
      exhibits: [[206, 263, 130, 46], [422, 235, 45, 66]],
    },
    {
      year: 2016, upperEdge: [323, 319, 311, 308, 308, 308, 308, 309, 309, 325], inscription: [477, 331, 50, 28],
      exhibits: [[143, 403, 66, 100], [435, 393, 135, 113]],
    },
    {
      year: 2015, upperEdge: [491, 482, 475, 475, 481, 480, 475, 473, 475, 478], inscription: [448, 513, 52, 29],
      exhibits: [[144, 559, 125, 106], [411, 585, 104, 68]],
    },
    {
      year: 2014, upperEdge: [659, 645, 635, 637, 642, 644, 643, 645, 631, 634], inscription: [431, 685, 41, 23],
      exhibits: [[196, 727, 102, 54], [477, 703, 46, 67]],
    },
    {
      year: 2013, upperEdge: [798, 788, 777, 773, 771, 772, 772, 765, 757, 760], inscription: [428, 801, 44, 24],
      exhibits: [[123, 839, 42, 61], [485, 839, 65, 109]],
    },
    {
      year: 2012, upperEdge: [933, 929, 916, 911, 910, 911, 904, 900, 898, 898], inscription: [436, 929, 45, 25],
      exhibits: [[172, 980, 111, 70], [430, 983, 60, 65]],
    },
    {
      year: 2011, upperEdge: [1045, 1038, 1031, 1030, 1031, 1028, 1025, 1021, 1019, 1014], inscription: [487, 1052, 45, 24],
      exhibits: [[113, 1106, 53, 115], [417, 1128, 56, 59]],
    },
    {
      year: 2010, upperEdge: [1190, 1187, 1189, 1189, 1191, 1189, 1188, 1183, 1177, 1168], inscription: [497, 1235, 56, 28],
      exhibits: [[137, 1340, 100, 35], [395, 1325, 75, 85]],
    },
    {
      year: 2009, upperEdge: [1385, 1386, 1391, 1391, 1392, 1393, 1389, 1384, 1380, 1368], inscription: [494, 1403, 60, 29],
      exhibits: [[175, 1467, 46, 68], [395, 1473, 100, 77]],
    },
    {
      year: 2008, upperEdge: [1544, 1535, 1536, 1537, 1540, 1539, 1537, 1533, 1532, 1530], inscription: [451, 1563, 53, 28],
      exhibits: [[158, 1645, 78, 90], [356, 1654, 63, 65]],
    },
    {
      year: 2007, upperEdge: [1723, 1711, 1707, 1709, 1713, 1715, 1716, 1713, 1716, 1719], inscription: [447, 1733, 63, 22],
      exhibits: [[124, 1820, 112, 59], [399, 1815, 71, 79]],
    },
    {
      year: 2006, upperEdge: [1868, 1866, 1865, 1864, 1863, 1863, 1864, 1859, 1857, 1862], inscription: [452, 1897, 52, 25],
      exhibits: [[136, 1958, 54, 80], [343, 1944, 84, 103]],
    },
    {
      year: 'basement', upperEdge: [2016, 2007, 2009, 2013, 2022, 2027, 2027, 2018, 2018, 2023], inscription: null,
      exhibits: [[91, 2138, 69, 50], [170, 2145, 104, 68], [359, 2144, 103, 63], [261, 2135, 63, 67], [451, 2141, 53, 58]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };

export const foundationStairs = [
  {
    year: 2017, run: 'dungeonWest', top: 176, bottom: 298, left: 8, right: 80,
    outline: 'M40 176 L72 176 L65 186 L53 197 L46 214 L42 227 L47 241 L56 255 L68 272 L76 285 L80 298 L62 296 L58 285 L48 271 L37 258 L24 244 L11 225 L8 209 L18 194 L29 182 Z',
  },
  {
    year: 2016, run: 'dungeonEast', top: 258, bottom: 493, left: 414, right: 546,
    outline: 'M414 258 L442 264 L477 272 L507 287 L527 311 L544 345 L546 386 L533 430 L519 465 L516 493 L478 490 L476 454 L496 426 L513 392 L520 365 L516 333 L504 317 L481 306 L446 302 L414 293 Z',
  },
  {
    year: 2015, run: 'dungeonEast', top: 466, bottom: 616, left: 475, right: 546,
    outline: 'M481 469 L515 466 L535 497 L546 536 L545 595 L538 611 L479 616 L475 603 L506 583 L517 563 L515 539 L498 516 L481 494 Z',
  },
  {
    year: 2014, run: 'dungeonEast', top: 600, bottom: 773, left: 468, right: 546,
    outline: 'M480 600 L512 602 L537 619 L546 633 L545 695 L532 717 L508 749 L505 773 L468 771 L470 755 L494 730 L515 705 L522 679 L512 653 L491 643 L476 625 Z',
  },
  {
    year: 2013, run: 'silverBridge', top: 754, bottom: 847, left: 254, right: 365,
    outline: 'M254 754 L278 754 L305 778 L335 801 L356 813 L365 838 L348 847 L328 829 L304 814 L278 790 L258 776 Z',
  },
  {
    year: 2012, run: 'silverBridge', top: 822, bottom: 923, left: 89, right: 340,
    outline: 'M322 822 L340 827 L340 844 L319 856 L278 876 L229 898 L181 912 L131 920 L92 923 L89 906 L129 894 L181 879 L231 860 L283 841 Z',
  },
  {
    year: 2012, run: 'silverWest', top: 890, bottom: 1038, left: 0, right: 115,
    outline: 'M100 890 L115 910 L92 929 L68 945 L50 963 L41 983 L56 1013 L46 1037 L13 1038 L23 1012 L-2 1000 L-12 972 L-1 948 L18 928 L52 904 Z',
  },
  {
    year: 2011, run: 'silverWest', top: 1011, bottom: 1183, left: 0, right: 65,
    outline: 'M25 1011 L57 1015 L65 1025 L52 1043 L36 1056 L20 1083 L20 1103 L37 1123 L52 1138 L61 1159 L52 1179 L16 1183 L18 1159 L1 1137 L-16 1117 L-25 1097 L-17 1064 L5 1040 Z',
  },
  {
    year: 2011, run: 'silverWell', top: 1000, bottom: 1129, left: 272, right: 362,
    outline: 'M313 1000 L339 1001 L360 1016 L362 1036 L341 1053 L304 1067 L300 1079 L327 1090 L338 1108 L326 1124 L301 1129 L298 1118 L310 1109 L291 1101 L272 1087 L273 1071 L292 1053 L325 1038 L336 1027 L315 1018 Z',
  },
  {
    year: 2010, run: 'goldWest', top: 1156, bottom: 1373, left: 0, right: 62,
    outline: 'M29 1156 L56 1163 L47 1193 L23 1218 L5 1237 L-3 1256 L3 1282 L23 1307 L49 1330 L62 1355 L37 1373 L9 1367 L-3 1346 L-23 1327 L-36 1308 L-40 1284 L-32 1253 L-14 1226 L6 1204 Z',
  },
  {
    year: 2009, run: 'goldWest', top: 1353, bottom: 1513, left: 0, right: 131,
    outline: 'M24 1353 L56 1354 L68 1369 L49 1387 L35 1405 L40 1424 L64 1445 L93 1477 L127 1496 L131 1508 L68 1513 L54 1496 L27 1473 L5 1446 L-6 1421 L-3 1398 L12 1375 Z',
  },
  {
    year: 2008, run: 'goldEast', top: 1523, bottom: 1677, left: 470, right: 546,
    outline: 'M471 1523 L502 1526 L523 1545 L541 1573 L546 1624 L545 1673 L501 1677 L472 1663 L474 1636 L494 1608 L504 1580 L501 1557 L489 1542 L470 1538 Z',
  },
  {
    year: 2007, run: 'goldEast', top: 1653, bottom: 1740, left: 474, right: 545,
    outline: 'M479 1653 L517 1660 L540 1677 L545 1697 L535 1714 L508 1733 L492 1740 L479 1726 L497 1707 L516 1692 L514 1681 L493 1671 L474 1668 Z',
  },
  {
    year: 2006, run: 'goldEast', top: 1743, bottom: 1916, left: 466, right: 546,
    outline: 'M509 1743 L543 1745 L546 1779 L532 1814 L519 1838 L516 1862 L504 1893 L479 1916 L466 1911 L473 1883 L480 1856 L487 1825 L506 1799 L521 1771 L513 1757 Z',
  },
  {
    year: 2006, run: 'originsWest', top: 1855, bottom: 2011, left: 0, right: 35,
    outline: 'M-42 1857 L0 1855 L7 1873 L-5 1900 L-12 1920 L3 1948 L23 1970 L35 1987 L30 2004 L7 2011 L-7 2000 L-25 1974 L-45 1944 L-55 1918 L-53 1892 Z',
  },
  {
    year: 'basement', run: 'stacks', top: 1984, bottom: 2156, left: 400, right: 504,
    outline: 'M402 1986 L428 1984 L452 2004 L469 2023 L497 2045 L504 2071 L503 2102 L502 2152 L476 2156 L461 2145 L462 2119 L469 2098 L463 2079 L450 2063 L427 2040 L411 2027 L400 2008 Z',
  },
] satisfies { year: PaintedFloor['year'], run: string, top: number, bottom: number, left: number, right: number, outline: string }[];
