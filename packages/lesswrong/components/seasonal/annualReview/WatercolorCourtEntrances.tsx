import React, { useId } from 'react';
import classNames from 'classnames';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { Link } from '@/lib/reactRouterWrapper';
import { REVIEW_YEAR } from '@/lib/reviewUtils';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import { courtBandStyle, watercolorCourtsPainting, type PaintedFloor } from './watercolorCourtsPainting';
import { foundationPaperInset, foundationSourceWidth, foundationStairs, watercolorCourtFoundations } from './watercolorCourtFoundations';

export interface ReviewParticipation {
  href: string
  label: string
  onClick: (event: React.MouseEvent<HTMLAnchorElement>) => void
}

interface PaintedRegion {
  top: number
  bottom: number
  outline: string
}

const stairWidths = {
  parapet: [20, 475],
  westGallery: [0, 204],
  eastGallery: [631, 983],
  gardenBridge: [654, 874],
  rearVault: [686, 756],
  eastVault: [841, 973],
  readingRoom: [333, 456],
  eastArchive: [815, 956],
  westArchive: [26, 158],
};

type StairRun = keyof typeof stairWidths;

interface Staircase extends PaintedRegion {
  year: number
  run: StairRun
}

const stairs: Staircase[] = [
  {
    run: 'parapet', year: 2026, top: 523, bottom: 786,
    outline: 'M111 757 Q144 710 189 690 Q218 657 265 645 Q295 612 340 604 Q368 574 394 574 Q432 542 469 525 L469 568 Q426 567 391 598 Q359 614 321 625 Q288 641 264 674 Q216 688 184 716 Q152 739 143 778 L111 785 Z',
  },
  {
    run: 'parapet', year: 2025, top: 751, bottom: 906,
    outline: 'M25 892 Q44 855 60 837 Q83 810 105 790 L111 764 L144 755 L144 780 Q169 784 205 814 L209 813 L209 849 Q177 827 148 816 Q123 811 105 822 Q69 843 45 883 L29 905 Z',
  },
  {
    run: 'westGallery', year: 2024, top: 856, bottom: 1304,
    outline: 'M149 857 L149 903 C102 937 66 1004 67 1052 C69 1095 99 1120 144 1151 C177 1177 202 1221 200 1263 L191 1295 L113 1303 C129 1255 108 1213 75 1174 C38 1135 6 1100 5 1053 C2 1004 39 936 73 897 Q112 869 149 857 Z',
  },
  {
    run: 'eastGallery', year: 2024, top: 948, bottom: 1290,
    outline: 'M889 967 L889 1018 C850 1022 811 1033 785 1051 C756 1074 739 1103 736 1128 L737 1151 C760 1169 783 1199 794 1221 L800 1223 L800 1249 Q759 1264 713 1288 C723 1246 712 1209 687 1179 Q667 1160 636 1151 L642 1131 Q672 1116 698 1104 C705 1074 733 1046 760 1021 C792 991 847 978 889 967 Z M944 969 Q964 961 982 949 L982 983 Q964 989 945 996 Z',
  },
  {
    run: 'westGallery', year: 2023, top: 1268, bottom: 1659,
    outline: 'M191 1269 L194 1299 C133 1306 93 1368 80 1412 C62 1464 96 1499 131 1538 Q174 1582 178 1627 L176 1650 L123 1658 Q134 1616 91 1573 C45 1529 6 1495 21 1420 C29 1373 58 1318 113 1285 Q156 1266 191 1269 Z',
  },
  {
    run: 'gardenBridge', year: 2023, top: 1420, bottom: 1519,
    outline: 'M656 1473 Q670 1453 706 1437 L735 1428 L740 1459 Q692 1468 664 1505 L658 1518 Z M746 1428 Q809 1415 871 1444 L871 1475 Q810 1448 748 1458 Z',
  },
  {
    run: 'westGallery', year: 2022, top: 1634, bottom: 1874,
    outline: 'M177 1636 L178 1658 Q126 1686 105 1735 C84 1786 99 1810 150 1841 L150 1873 Q58 1848 39 1807 C13 1747 62 1699 118 1664 Z',
  },
  {
    run: 'rearVault', year: 2022, top: 1776, bottom: 1861,
    outline: 'M690 1838 L750 1778 L753 1808 L696 1860 L690 1860 Z',
  },
  {
    run: 'eastVault', year: 2021, top: 1802, bottom: 2154,
    outline: 'M866 1804 Q895 1833 909 1853 L915 1810 Q961 1850 967 1924 C974 1987 953 2058 923 2099 L909 2152 L845 2147 L850 2090 C891 2063 918 1995 915 1946 Q912 1894 869 1847 Z',
  },
  {
    run: 'readingRoom', year: 2021, top: 1989, bottom: 2074,
    outline: 'M336 2050 Q348 2036 357 2022 L371 2017 L382 2015 L395 2000 L414 1996 Q429 1992 450 1990 L452 2014 L419 2020 Q407 2032 403 2056 L405 2067 L352 2072 L338 2067 Z',
  },
  {
    run: 'eastArchive', year: 2020, top: 2223, bottom: 2455,
    outline: 'M897 2224 L904 2227 L905 2259 L911 2260 L911 2303 C887 2337 878 2354 884 2386 Q889 2412 911 2437 L858 2454 Q821 2426 822 2390 C818 2329 860 2279 897 2224 Z',
  },
  {
    run: 'eastArchive', year: 2019, top: 2434, bottom: 2702,
    outline: 'M853 2435 L907 2434 Q947 2482 938 2546 C935 2599 905 2640 892 2670 L886 2700 L831 2694 L829 2652 Q864 2612 882 2561 C903 2507 884 2473 853 2450 Z',
  },
  {
    run: 'westArchive', year: 2019, top: 2553, bottom: 2711,
    outline: 'M68 2555 L105 2555 Q93 2587 101 2618 Q111 2650 151 2679 L149 2709 L99 2708 Q82 2683 54 2660 C18 2623 32 2577 68 2555 Z',
  },
  {
    run: 'westArchive', year: 2018, top: 2687, bottom: 2935,
    outline: 'M96 2688 L150 2698 C165 2744 113 2788 108 2821 Q103 2854 151 2884 L152 2927 L86 2934 L85 2905 Q30 2863 41 2817 Q48 2783 77 2753 Q103 2724 96 2688 Z',
  },
];

const tables: PaintedRegion = {
  top: 743, bottom: 924,
  outline: [
    'M229 843 L238 838 L241 824 L251 823 L255 833 L271 831 L282 821 L307 824 L301 836 L321 838 L331 845 L326 856 L323 881 L317 884 L317 858 L248 851 L247 876 L242 874 L241 850 L232 849 Z',
    'M346 882 L357 876 L370 879 L382 870 L398 873 L398 879 L421 886 L425 892 L417 895 L415 922 L410 921 L410 896 L354 887 L353 911 L348 909 Z',
    'M404 827 L421 822 L424 813 L443 811 L450 806 L462 805 L467 813 L481 812 L488 809 L499 812 L502 817 L511 813 L525 815 L518 826 L547 829 L553 834 L546 839 L546 861 L541 863 L539 841 L523 845 L522 870 L515 870 L513 846 L417 835 L416 856 L411 856 L410 835 L404 833 Z',
    'M434 777 L449 773 L452 762 L465 760 L473 768 L487 765 L488 756 L500 754 L505 762 L520 761 L524 765 L535 767 L534 778 L514 787 L512 810 L505 809 L505 789 L461 783 L460 800 L455 799 L456 782 L440 781 L439 797 L435 795 Z',
    'M500 757 L507 750 L524 752 L536 746 L552 747 L556 750 L569 746 L577 748 L586 744 L592 748 L588 757 L582 759 L581 775 L577 776 L577 760 L552 766 L550 783 L545 785 L545 767 L529 770 Z',
    'M539 795 L547 790 L557 791 L563 785 L573 788 L583 784 L585 798 L601 797 L610 790 L620 791 L621 799 L634 801 L632 809 L628 810 L628 827 L624 828 L623 812 L599 817 L597 838 L593 837 L592 816 L546 804 L545 824 L541 821 L541 804 L537 802 Z',
    'M696 786 L708 780 L711 770 L727 767 L731 778 L747 777 L754 771 L765 774 L768 781 L781 776 L793 783 L793 790 L782 795 L779 810 L774 814 L774 796 L750 802 L748 820 L742 818 L742 802 L704 794 L703 811 L698 813 Z',
    'M518 871 L530 863 L548 862 L550 851 L568 848 L572 855 L583 844 L595 842 L601 846 L611 837 L623 840 L627 831 L638 831 L642 841 L653 839 L659 846 L644 854 L641 871 L635 873 L637 855 L561 883 L558 900 L553 902 L553 883 L524 886 L522 909 L517 909 Z',
  ].join(' '),
};

const stairFeather = 10;

function stairWashes(
  flights: (PaintedRegion & {run: string, left: number, right: number})[],
  width: number,
  sourceInset = 0,
) {
  const sourceWidth = width + sourceInset;
  return Array.from(new Set(flights.map(stair => stair.run)), run => {
    const sections = flights.filter(stair => stair.run === run);
    const padding = 3 * stairFeather;
    const top = Math.min(...sections.map(stair => stair.top)) - padding;
    const bottom = Math.max(...sections.map(stair => stair.bottom)) + padding;
    const left = Math.max(0, Math.min(...sections.map(stair => stair.left)) - padding);
    const right = Math.min(width, Math.max(...sections.map(stair => stair.right)) + padding);
    const span = right - left;
    const paths = sections.map(stair => `<path d="${stair.outline}"/>`).join('');
    const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${right - left} ${bottom - top}" preserveAspectRatio="none">
      <defs><filter id="feather" filterUnits="userSpaceOnUse" x="${left}" y="${top}" width="${right - left}" height="${bottom - top}">
        <feGaussianBlur stdDeviation="${stairFeather}"/>
      </filter></defs>
      <g fill="white" stroke="white" stroke-width="8" stroke-linejoin="round" filter="url(#feather)">${paths}</g>
    </svg>`;
    const style = {
      left: `${100 * left / width}%`, width: `${100 * (right - left) / width}%`,
      '--paint-width': `${100 * sourceWidth / span}%`,
      '--paint-x': `${100 * (left + sourceInset) / (sourceWidth - span)}%`,
      '--edge-width': `${100 * width / span}%`,
      '--edge-x': `${100 * left / (width - span)}%`,
      '--stair-mask': `url("data:image/svg+xml,${encodeURIComponent(mask)}")`,
    };
    return {run, top, bottom, style};
  });
}

const towerStairs = stairs.map(stair => {
  const [left, right] = stairWidths[stair.run];
  return {...stair, left, right};
});
const towerWashes = stairWashes(towerStairs, watercolorCourtsPainting.width);
const restingWashes = stairWashes(towerStairs.filter(stair => stair.year >= 2023), watercolorCourtsPainting.width);
const foundationWashes = stairWashes(foundationStairs, foundationSourceWidth - foundationPaperInset, foundationPaperInset);

const styles = defineStyles('WatercolorCourtEntrances', theme => ({
  region: {
    position: 'absolute', left: 0, right: 0,
    '&[data-stair-entrance="eastGallery"]': { zIndex: 4 },
    '&:has(:focus-visible)::after': {
      content: '""', position: 'absolute', inset: 0, pointerEvents: 'none', backgroundColor: theme.palette.link.color, opacity: .3,
    },
  },
  stairWash: {
    position: 'absolute', pointerEvents: 'none',
    backgroundImage: 'var(--review-library-painting-image)', backgroundRepeat: 'no-repeat',
    backgroundSize: 'var(--paint-width) var(--paint-height)', backgroundPosition: 'var(--paint-x) var(--paint-position)',
    maskImage: 'var(--stair-mask), var(--court-edge-fade), var(--review-library-bottom-fade)',
    maskSize: '100% 100%, var(--edge-width) 100%, 100% var(--paint-height)',
    maskPosition: 'center, var(--edge-x) center, center var(--paint-position)', maskComposite: 'intersect', maskRepeat: 'no-repeat',
    opacity: .54, filter: 'saturate(1.22)', transition: 'opacity 480ms ease-in-out',
    ...Object.fromEntries([...towerWashes, ...foundationWashes].flatMap(({run}) => [':hover', ':focus-visible'].map(state => [
      `[data-court-panel]:has([data-stair-entrance="${run}"] a${state}) &[data-stair-wash="${run}"]`,
      { opacity: 1 },
    ]))),
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  },
  table: {
    '&::before': {
      content: '""', position: 'absolute', inset: 0, pointerEvents: 'none',
      backgroundImage: 'var(--review-library-painting-image)', backgroundSize: '100% var(--paint-height)',
      backgroundPosition: 'center var(--paint-position)', backgroundRepeat: 'no-repeat', filter: 'saturate(1.25)',
      maskImage: 'var(--court-edge-fade), var(--court-bottom-fade)',
      maskSize: '100% 100%, 100% var(--paint-height)', maskPosition: 'center, center var(--paint-position)',
      maskComposite: 'intersect', maskRepeat: 'no-repeat',
    },
    '& a': { position: 'absolute', inset: 0, display: 'block', cursor: 'pointer' },
  },
  clip: { position: 'absolute', width: 0, height: 0, pointerEvents: 'none' },
}));

export function CourtStairWashes({panelHeight, resting, foundations}: {panelHeight: number, resting: boolean, foundations?: boolean}) {
  const classes = useStyles(styles);
  const washes = foundations ? foundationWashes : resting ? restingWashes : towerWashes;
  return <>{washes.map(({run, top, bottom, style}) =>
    <div key={run} data-stair-wash={run} className={classes.stairWash}
      style={{...style, ...courtBandStyle(top, bottom, panelHeight)}} />)}</>;
}

function CourtRegion({region, panelHeight, panelWidth = watercolorCourtsPainting.width, className, stairRun, children}: {
  stairRun?: string
  panelWidth?: number
  region: PaintedRegion
  panelHeight: number
  className: string
  children: React.ReactNode
}) {
  const classes = useStyles(styles);
  const clipId = useId();
  const {top, bottom, outline} = region;
  const height = bottom - top;
  const style = {...courtBandStyle(top, bottom, panelHeight), clipPath: `url("#${clipId}")`};
  return <>
    <svg className={classes.clip} aria-hidden="true"><defs>
      <clipPath id={clipId} clipPathUnits="objectBoundingBox">
        <path transform={`scale(${1 / panelWidth} ${1 / height}) translate(0 ${-top})`} d={outline} />
      </clipPath>
    </defs></svg>
    <div className={className} style={style} data-stair-entrance={stairRun}>{children}</div>
  </>;
}

export default function WatercolorCourtEntrances({year, panelHeight, participation, foundations}: {
  year: PaintedFloor['year']
  panelHeight: number
  participation: ReviewParticipation
  foundations: boolean
}) {
  const classes = useStyles(styles);
  const panelStairs = foundations ? foundationStairs : stairs;
  return <>
    {year === REVIEW_YEAR && <CourtRegion region={tables} panelHeight={panelHeight} className={classNames(classes.region, classes.table)}>
      <Link to={participation.href} aria-label={participation.label} onClick={participation.onClick} />
    </CourtRegion>}
    {panelStairs.filter(stair => stair.year === year).map(stair =>
      <CourtRegion key={stair.top} region={stair} panelHeight={panelHeight}
        panelWidth={foundations ? watercolorCourtFoundations.width : watercolorCourtsPainting.width}
        className={classes.region} stairRun={stair.run}>
        <ReviewLibraryExplore floor={stair.year} />
      </CourtRegion>)}
  </>;
}
