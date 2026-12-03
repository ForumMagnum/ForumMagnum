import type { PaintedFloor } from './watercolorCourtsPainting';

export const foundationSourceWidth = 725;
export const foundationPaperInset = 178;

export const watercolorCourtFoundations = {
  width: foundationSourceWidth - foundationPaperInset,
  height: 2170,
  floors: [
    {
      year: 2017, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [485, 124, 56, 32],
      exhibits: [[261, 207, 116, 46], [438, 174, 45, 62]],
    },
    {
      year: 2016, upperEdge: [285, 264, 248, 246, 245, 245, 242, 242, 246, 266], inscription: [477, 268, 50, 28],
      exhibits: [[143, 340, 66, 100], [435, 330, 135, 113]],
    },
    {
      year: 2015, upperEdge: [428, 419, 412, 412, 418, 417, 412, 410, 412, 415], inscription: [448, 450, 52, 29],
      exhibits: [[144, 496, 125, 106], [411, 522, 104, 68]],
    },
    {
      year: 2014, upperEdge: [596, 582, 572, 574, 579, 581, 580, 582, 568, 571], inscription: [431, 622, 41, 23],
      exhibits: [[196, 664, 102, 54], [477, 640, 46, 67]],
    },
    {
      year: 2013, upperEdge: [735, 725, 714, 710, 708, 709, 709, 702, 694, 697], inscription: [428, 738, 44, 24],
      exhibits: [[123, 776, 42, 61], [485, 776, 65, 109]],
    },
    {
      year: 2012, upperEdge: [870, 866, 853, 848, 847, 848, 841, 837, 835, 835], inscription: [436, 866, 45, 25],
      exhibits: [[172, 917, 111, 70], [430, 920, 60, 65]],
    },
    {
      year: 2011, upperEdge: [982, 975, 968, 967, 968, 965, 962, 958, 956, 951], inscription: [487, 989, 45, 24],
      exhibits: [[113, 1043, 53, 115], [417, 1065, 56, 59]],
    },
    {
      year: 2010, upperEdge: [1127, 1124, 1126, 1126, 1128, 1126, 1125, 1120, 1114, 1105], inscription: [497, 1172, 56, 28],
      exhibits: [[137, 1277, 100, 35], [395, 1262, 75, 85]],
    },
    {
      year: 2009, upperEdge: [1322, 1323, 1328, 1328, 1329, 1330, 1326, 1321, 1317, 1305], inscription: [494, 1340, 60, 29],
      exhibits: [[175, 1404, 46, 68], [395, 1410, 100, 77]],
    },
    {
      year: 2008, upperEdge: [1481, 1472, 1473, 1474, 1477, 1476, 1474, 1470, 1469, 1467], inscription: [451, 1500, 53, 28],
      exhibits: [[158, 1582, 78, 90], [356, 1591, 63, 65]],
    },
    {
      year: 2007, upperEdge: [1660, 1648, 1644, 1646, 1650, 1652, 1653, 1650, 1653, 1656], inscription: [447, 1670, 63, 22],
      exhibits: [[124, 1757, 112, 59], [399, 1752, 71, 79]],
    },
    {
      year: 2006, upperEdge: [1805, 1803, 1802, 1801, 1800, 1800, 1801, 1796, 1794, 1799], inscription: [452, 1834, 52, 25],
      exhibits: [[136, 1895, 54, 80], [343, 1881, 84, 103]],
    },
    {
      year: 'basement', upperEdge: [1953, 1944, 1946, 1950, 1959, 1964, 1964, 1955, 1955, 1960], inscription: null,
      exhibits: [[91, 2075, 69, 50], [170, 2082, 104, 68], [359, 2081, 103, 63], [261, 2072, 63, 67], [451, 2078, 53, 58]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };

export const foundationStairs = [
  {
    year: 2017, run: 'dungeonWest', top: 119, bottom: 239, left: 45, right: 132,
    outline: 'M45 170 L70 149 L112 119 L127 123 L116 142 L99 165 L89 188 L104 202 L131 216 L132 235 L105 239 L75 227 L56 212 L47 197 Z',
  },
  {
    year: 2016, run: 'dungeonEast', top: 195, bottom: 430, left: 414, right: 546,
    outline: 'M414 195 L442 201 L477 209 L507 224 L527 248 L544 282 L546 323 L533 367 L519 402 L516 430 L478 427 L476 391 L496 363 L513 329 L520 302 L516 270 L504 254 L481 243 L446 239 L414 230 Z',
  },
  {
    year: 2015, run: 'dungeonEast', top: 403, bottom: 553, left: 475, right: 546,
    outline: 'M481 406 L515 403 L535 434 L546 473 L545 532 L538 548 L479 553 L475 540 L506 520 L517 500 L515 476 L498 453 L481 431 Z',
  },
  {
    year: 2014, run: 'dungeonEast', top: 537, bottom: 710, left: 468, right: 546,
    outline: 'M480 537 L512 539 L537 556 L546 570 L545 632 L532 654 L508 686 L505 710 L468 708 L470 692 L494 667 L515 642 L522 616 L512 590 L491 580 L476 562 Z',
  },
  {
    year: 2013, run: 'silverBridge', top: 691, bottom: 784, left: 254, right: 365,
    outline: 'M254 691 L278 691 L305 715 L335 738 L356 750 L365 775 L348 784 L328 766 L304 751 L278 727 L258 713 Z',
  },
  {
    year: 2012, run: 'silverBridge', top: 759, bottom: 860, left: 89, right: 340,
    outline: 'M322 759 L340 764 L340 781 L319 793 L278 813 L229 835 L181 849 L131 857 L92 860 L89 843 L129 831 L181 816 L231 797 L283 778 Z',
  },
  {
    year: 2012, run: 'silverWest', top: 827, bottom: 975, left: 0, right: 115,
    outline: 'M100 827 L115 847 L92 866 L68 882 L50 900 L41 920 L56 950 L46 974 L13 975 L23 949 L-2 937 L-12 909 L-1 885 L18 865 L52 841 Z',
  },
  {
    year: 2011, run: 'silverWest', top: 948, bottom: 1120, left: 0, right: 65,
    outline: 'M25 948 L57 952 L65 962 L52 980 L36 993 L20 1020 L20 1040 L37 1060 L52 1075 L61 1096 L52 1116 L16 1120 L18 1096 L1 1074 L-16 1054 L-25 1034 L-17 1001 L5 977 Z',
  },
  {
    year: 2011, run: 'silverWell', top: 937, bottom: 1066, left: 272, right: 362,
    outline: 'M313 937 L339 938 L360 953 L362 973 L341 990 L304 1004 L300 1016 L327 1027 L338 1045 L326 1061 L301 1066 L298 1055 L310 1046 L291 1038 L272 1024 L273 1008 L292 990 L325 975 L336 964 L315 955 Z',
  },
  {
    year: 2010, run: 'goldWest', top: 1093, bottom: 1310, left: 0, right: 62,
    outline: 'M29 1093 L56 1100 L47 1130 L23 1155 L5 1174 L-3 1193 L3 1219 L23 1244 L49 1267 L62 1292 L37 1310 L9 1304 L-3 1283 L-23 1264 L-36 1245 L-40 1221 L-32 1190 L-14 1163 L6 1141 Z',
  },
  {
    year: 2009, run: 'goldWest', top: 1290, bottom: 1450, left: 0, right: 131,
    outline: 'M24 1290 L56 1291 L68 1306 L49 1324 L35 1342 L40 1361 L64 1382 L93 1414 L127 1433 L131 1445 L68 1450 L54 1433 L27 1410 L5 1383 L-6 1358 L-3 1335 L12 1312 Z',
  },
  {
    year: 2008, run: 'goldEast', top: 1460, bottom: 1614, left: 470, right: 546,
    outline: 'M471 1460 L502 1463 L523 1482 L541 1510 L546 1561 L545 1610 L501 1614 L472 1600 L474 1573 L494 1545 L504 1517 L501 1494 L489 1479 L470 1475 Z',
  },
  {
    year: 2007, run: 'goldEast', top: 1590, bottom: 1677, left: 474, right: 545,
    outline: 'M479 1590 L517 1597 L540 1614 L545 1634 L535 1651 L508 1670 L492 1677 L479 1663 L497 1644 L516 1629 L514 1618 L493 1608 L474 1605 Z',
  },
  {
    year: 2006, run: 'goldEast', top: 1680, bottom: 1853, left: 466, right: 546,
    outline: 'M509 1680 L543 1682 L546 1716 L532 1751 L519 1775 L516 1799 L504 1830 L479 1853 L466 1848 L473 1820 L480 1793 L487 1762 L506 1736 L521 1708 L513 1694 Z',
  },
  {
    year: 2006, run: 'originsWest', top: 1792, bottom: 1948, left: 0, right: 35,
    outline: 'M-42 1794 L0 1792 L7 1810 L-5 1837 L-12 1857 L3 1885 L23 1907 L35 1924 L30 1941 L7 1948 L-7 1937 L-25 1911 L-45 1881 L-55 1855 L-53 1829 Z',
  },
  {
    year: 'basement', run: 'stacks', top: 1921, bottom: 2093, left: 400, right: 504,
    outline: 'M402 1923 L428 1921 L452 1941 L469 1960 L497 1982 L504 2008 L503 2039 L502 2089 L476 2093 L461 2082 L462 2056 L469 2035 L463 2016 L450 2000 L427 1977 L411 1964 L400 1945 Z',
  },
] satisfies { year: PaintedFloor['year'], run: string, top: number, bottom: number, left: number, right: number, outline: string }[];
