import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { libraryFloors } from './reviewLibraryArt';
import { exhibitShowsKarma, PaintedYearLink, ReviewLibraryExhibitLink } from './ReviewLibraryFloor';
import { ReviewLibraryExplore } from './ReviewLibraryExplore';
import { offsetArchive, type OffsetFloor, type PaintedBounds } from './offsetReviewArchive';

const paintedFloors: OffsetFloor[] = [
  {
    year: 2027, upperEdge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inscription: [580, 84, 61, 24],
    exhibits: [],
  },
  {
    year: 2026, upperEdge: [162, 156, 147, 136, 125, 113, 112, 108, 99, 88], inscription: [630, 132, 65, 26],
    exhibits: [],
  },
  {
    year: 2025, upperEdge: [349, 334, 317, 300, 281, 258, 274, 256, 255, 226], inscription: [590, 285, 102, 37],
    exhibits: [],
  },
  {
    year: 2024, upperEdge: [533, 488, 466, 498, 534, 517, 489, 463, 430, 393], inscription: [494, 510, 84, 35],
    exhibits: [[155, 596, 90, 61], [270, 595, 88, 58], [377, 590, 47, 68], [466, 615, 74, 50], [275, 691, 213, 107], [464, 697, 61, 68], [629, 599, 55, 100]],
  },
  {
    year: 2023, upperEdge: [821, 773, 751, 780, 787, 769, 765, 741, 710, 680], inscription: [548, 778, 71, 29],
    exhibits: [[145, 837, 69, 37], [291, 834, 90, 75], [423, 828, 43, 66], [180, 911, 44, 65], [271, 929, 70, 47], [423, 930, 85, 52], [583, 859, 91, 53]],
  },
  {
    year: 2022, upperEdge: [933, 925, 964, 979, 992, 982, 963, 929, 910, 879], inscription: [523, 985, 69, 29],
    exhibits: [[153, 1055, 73, 50], [269, 1055, 48, 73], [405, 1072, 93, 52], [164, 1143, 99, 64], [288, 1150, 37, 65], [435, 1160, 89, 62], [594, 1064, 33, 43]],
  },
  {
    year: 2021, upperEdge: [1270, 1244, 1210, 1197, 1202, 1216, 1191, 1158, 1141, 1109], inscription: [525, 1218, 70, 27],
    exhibits: [[159, 1290, 70, 42], [287, 1264, 42, 54], [433, 1280, 74, 50], [172, 1365, 46, 58], [290, 1368, 85, 72], [401, 1365, 48, 66], [547, 1315, 128, 78]],
  },
  {
    year: 2020, upperEdge: [1454, 1438, 1415, 1411, 1418, 1420, 1394, 1373, 1350, 1333], inscription: [525, 1427, 71, 29],
    exhibits: [[151, 1500, 63, 63], [274, 1503, 96, 43], [450, 1493, 126, 63], [185, 1576, 55, 65], [310, 1577, 76, 75], [456, 1583, 110, 58], [621, 1508, 48, 66]],
  },
  {
    year: 2019, upperEdge: [1666, 1628, 1641, 1625, 1630, 1635, 1619, 1606, 1577, 1552], inscription: [535, 1642, 68, 29],
    exhibits: [[148, 1706, 63, 62], [293, 1703, 96, 62], [457, 1710, 116, 64], [176, 1797, 94, 42], [305, 1810, 85, 58], [470, 1808, 87, 80], [623, 1731, 32, 43]],
  },
  {
    year: 2018, upperEdge: [1904, 1852, 1868, 1853, 1860, 1859, 1864, 1847, 1802, 1779], inscription: [530, 1882, 71, 28],
    exhibits: [[160, 1944, 101, 45], [313, 1920, 86, 61], [470, 1940, 124, 41], [166, 2024, 78, 79], [306, 2032, 93, 86], [445, 2012, 144, 67], [608, 1935, 32, 90]],
  },
];

interface PaintedPanel {
  path: string
  width: number
  height: number
  alt: string
  floors: OffsetFloor[]
}

const panels: PaintedPanel[] = [
  {
    path: '/annual-review/2025/offset-tower', width: 724, height: 2096, floors: paintedFloors,
    alt: 'A watercolor library tower. Follow the winding stair from the scaffolding of 2027 down through the galleries to 2018.',
  },
  {
    path: '/annual-review/2025/offset-tower-foundations', ...offsetArchive,
    alt: 'The stair continues through the early LessWrong archive, from 2017 to 2006. Beneath it are works that influenced Eliezer Yudkowsky.',
  },
];

const archiveKarmaQuery = gql(`
  query OffsetReviewLibraryArchiveKarma($postIds: [String!]) {
    posts(selector: { default: { exactPostIds: $postIds } }, limit: 50) {
      results { _id baseScore }
    }
  }
`);

function postIdFromHref(href: string): string {
  const match = /^\/posts\/([^/?#]+)/.exec(href);
  if (!match) throw new Error(`The archive exhibit ${href} is not a LessWrong post.`);
  return match[1];
}

const archivePostIds = libraryFloors.flatMap(floor => floor.exhibits)
  .filter(exhibit => exhibitShowsKarma(exhibit.category))
  .map(exhibit => postIdFromHref(exhibit.href));

const styles = defineStyles('OffsetReviewLibrary', () => ({
  panel: {
    position: 'relative',
    '& a:hover, & a:focus-visible': { '--offset-exhibit-image': 'var(--offset-panel-image)' },
  },
  entrance: { position: 'absolute', left: 0, right: 0 },
}));

function boundsStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  return { left: `${100 * x / width}%`, top: `${100 * y / height}%`,
    width: `${100 * w / width}%`, height: `${100 * h / height}%` };
}

const revealMargin = .3;

function revealedPaintingStyle([x, y, w, h]: PaintedBounds, {width, height}: PaintedPanel): React.CSSProperties {
  const revealWidth = w * (1 + (2 * revealMargin));
  const revealHeight = h * (1 + (2 * revealMargin));
  return {
    left: `${-100 * (x - (revealWidth / 2)) / revealWidth}%`, top: `${-100 * (y - (revealHeight / 2)) / revealHeight}%`,
    width: `${100 * width / revealWidth}%`, height: `${100 * height / revealHeight}%`,
    backgroundImage: 'var(--offset-exhibit-image, none)',
  };
}

const edgePercentages = [0, 80, 160, 240, 320, 400, 480, 560, 640, 724].map(x => 100 * x / 724);

function entranceStyle(upper: number[], lower: number[], height: number): React.CSSProperties {
  const top = Math.min(...upper);
  const span = Math.max(...lower) - top;
  function edgePoint(y: number, index: number) {
    return `${edgePercentages[index]}% ${100 * (y - top) / span}%`;
  }
  const perimeter = [...upper.map(edgePoint), ...lower.map(edgePoint).reverse()];
  return { top: `${100 * top / height}%`, height: `${100 * span / height}%`, clipPath: `polygon(${perimeter.join(', ')})` };
}

function silverPierMask({width, height, floors}: PaintedPanel): string | undefined {
  const inscriptions = floors.flatMap(({year, inscription}) =>
    typeof year === 'number' && year >= 2011 && year <= 2014 && inscription ? [inscription] : []);
  if (!inscriptions.length) return;
  const x = inscriptions.reduce((sum, [cx]) => sum + cx, 0) / inscriptions.length;
  const top = Math.min(...inscriptions.map(([, cy, , h]) => cy - h / 2));
  const bottom = Math.max(...inscriptions.map(([, cy, , h]) => cy + h / 2));
  const centerX = 100 * x / width;
  const centerY = 50 * (top + bottom) / height;
  const radiusY = 70 * (bottom - top) / height;
  const pier = `radial-gradient(ellipse ${centerX}% ${radiusY}% at ${centerX}% ${centerY}%, rgba(0,0,0,.52) 58%, rgba(0,0,0,.42) 76%, transparent)`;
  return pier + ', var(--offset-library-edge)';
}

const registeredPanels = panels.map(panel => ({
  ...panel,
  maskImage: silverPierMask(panel),
  style: {
    aspectRatio: `${panel.width} / ${panel.height}`,
    '--offset-panel-image': `image-set(url("${panel.path}.avif") type("image/avif"), url("${panel.path}.webp") type("image/webp"))`,
  },
  regions: panel.floors.map((painting, index) => {
    const floor = libraryFloors.find(floor => floor.year === painting.year);
    if (!floor || floor.exhibits.length !== painting.exhibits.length) {
      throw new Error(`The exhibits for ${painting.year} do not match the offset tower painting.`);
    }
    const lowerEdge = panel.floors[index + 1]?.upperEdge ?? edgePercentages.map(() => panel.height);
    return {painting, floor, entrance: entranceStyle(painting.upperEdge, lowerEdge, panel.height)};
  }),
}));

export default function OffsetReviewLibrary({paintingClassName, stripClassName}: {paintingClassName: string, stripClassName: string}) {
  const classes = useStyles(styles);
  const { data } = useQuery(archiveKarmaQuery, { variables: { postIds: archivePostIds }, ssr: false });
  const archiveKarma = new Map((data?.posts?.results ?? []).map(post => [post._id, post.baseScore]));
  return <>{registeredPanels.map((panel, index) => <div key={panel.path} className={classes.panel} style={panel.style}>
    <div className={paintingClassName}>
      <picture className={stripClassName} style={{maskImage: panel.maskImage}}>
        <source media="(min-width: 1200px)" type="image/avif" srcSet={panel.path + '.avif'} />
        <source media="(min-width: 1200px)" srcSet={panel.path + '.webp'} />
        <img width={panel.width} height={panel.height} decoding="async" loading={index === 0 ? 'eager' : 'lazy'}
          src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={panel.alt} />
      </picture>
    </div>
    {panel.regions.map(({painting, floor, entrance}) =>
      <section key={painting.year} aria-label={painting.year === 'basement' ? 'Eliezer Yudkowsky’s early influences' : `The ${painting.year} library`}>
        {typeof painting.year === 'number' && painting.inscription &&
          <PaintedYearLink year={painting.year} style={boundsStyle(painting.inscription, panel)} />}
        {floor.exhibits.map((exhibit, index) => {
          const bounds = painting.exhibits[index];
          return <ReviewLibraryExhibitLink key={exhibit.href} exhibit={exhibit}
            style={boundsStyle(bounds, panel)} horizontalPosition={bounds[0] / panel.width} revealedPainting={revealedPaintingStyle(bounds, panel)}
            karma={exhibitShowsKarma(exhibit.category) ? archiveKarma.get(postIdFromHref(exhibit.href)) : undefined} />;
        })}
        <div className={classes.entrance} style={entrance}><ReviewLibraryExplore year={painting.year} /></div>
      </section>)}
  </div>)}</>;
}
