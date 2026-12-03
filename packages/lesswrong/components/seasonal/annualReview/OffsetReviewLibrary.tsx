import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { useLocation } from '@/lib/routeUtil';
import { Link } from '@/lib/reactRouterWrapper';
import { reviewPostPath } from '@/lib/reviewUtils';
import { readingRoomsPainting } from './readingRoomsPainting';
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from '@/lib/generated/gql-codegen';
import { libraryFloors } from './reviewLibraryExhibits';
import { exhibitShowsKarma, PaintedYearLink, ReviewLibraryExhibitLink } from './ReviewLibraryExhibitLink';
import { ReviewLibraryExplore, ReviewLibraryGameProvider } from './ReviewLibraryExplore';
import { leftEdgeFade, offsetTower, offsetTowerFoundations, type OffsetFloor, type PaintedBounds } from './offsetTowerPaintings';

interface PaintedPanel {
  imagePath: string
  width: number
  height: number
  alt: string
  floors: OffsetFloor[]
}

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

const styles = defineStyles('OffsetReviewLibrary', theme => ({
  painting: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    '& picture, & img': { display: 'block', width: '100%' },
    '& img': { height: 'auto' },
  },
  strip: { maskImage: leftEdgeFade },
  panel: {
    position: 'relative',
    '& a:hover, & a:focus-visible': { '--offset-exhibit-image': 'var(--offset-panel-image)' },
  },
  entrance: { position: 'absolute', left: 0, right: 0 },
  footer: {
    ...theme.typography.postStyle,
    position: 'relative', zIndex: 5, padding: '8px 5% 32px', textAlign: 'center',
    fontSize: 'clamp(14px, 3.1cqw, 16px)', lineHeight: 1.5, fontStyle: 'italic',
    color: theme.palette.text.secondary,
    '& p': { margin: 0 },
    '& p + p': { marginTop: 8 },
    '& a': { color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '0.15em' },
    '& a:hover, & a:focus-visible': { color: theme.palette.text.primary },
  },
}), { allowNonThemeColors: true });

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
  const top = Math.min(...inscriptions.map(([, cy, , h]) => cy - (h / 2)));
  const bottom = Math.max(...inscriptions.map(([, cy, , h]) => cy + (h / 2)));
  const centerX = 100 * x / width;
  const centerY = 50 * (top + bottom) / height;
  const radiusY = 70 * (bottom - top) / height;
  const pier = `radial-gradient(ellipse ${centerX}% ${radiusY}% at ${centerX}% ${centerY}%, rgba(0,0,0,.52) 58%, rgba(0,0,0,.42) 76%, transparent)`;
  return `${pier}, ${leftEdgeFade}`;
}

function registerPanel(panel: PaintedPanel) {
  const avif = `${panel.imagePath}.avif`;
  const webp = `${panel.imagePath}.webp`;
  return {
    ...panel,
    avif,
    webp,
    maskImage: silverPierMask(panel),
    style: {
      aspectRatio: `${panel.width} / ${panel.height}`,
      '--offset-panel-image': `image-set(url("${avif}") type("image/avif"), url("${webp}") type("image/webp"))`,
    },
    regions: panel.floors.map((painting, index) => {
      const floor = libraryFloors.find(floor => floor.year === painting.year);
      if (!floor || floor.exhibits.length !== painting.exhibits.length) {
        throw new Error(`The exhibits for ${painting.year} do not match the offset tower painting.`);
      }
      const lowerEdge = panel.floors[index + 1]?.upperEdge ?? edgePercentages.map(() => panel.height);
      return {painting, floor, entrance: entranceStyle(painting.upperEdge, lowerEdge, panel.height)};
    }),
  };
}

const tower = registerPanel({
  imagePath: '/annual-review/2025/arcade/tower', ...offsetTower,
  alt: 'A watercolor library tower. Follow the winding stair from the scaffolding of 2027 down through the galleries to 2018.',
});
const readingRooms = registerPanel({
  imagePath: '/annual-review/2025/reading-rooms/tower', ...readingRoomsPainting,
  alt: 'Sunlit library terraces descend from the 2027 scaffolding past a reading hall, a courtyard tree, and a gallery of mechanical animals to the 2018 stacks.',
});
const foundations = registerPanel({
  imagePath: '/annual-review/2025/arcade/foundations', ...offsetTowerFoundations,
  alt: 'The stair continues through the early LessWrong archive, from 2017 to 2006. Beneath it are works that influenced Eliezer Yudkowsky.',
});

export default function OffsetReviewLibrary() {
  const classes = useStyles(styles);
  const { query } = useLocation();
  const isReadingRooms = query.reviewArt === 'reading-rooms';
  const panels = [isReadingRooms ? readingRooms : tower, foundations];
  const { data } = useQuery(archiveKarmaQuery, { variables: { postIds: archivePostIds }, ssr: false });
  const archiveKarma = new Map((data?.posts?.results ?? []).map(post => [post._id, post.baseScore]));
  return <ReviewLibraryGameProvider>{panels.map((panel, index) => <div key={panel.imagePath} className={classes.panel} style={panel.style}>
    <div className={classes.painting}>
      <picture className={classes.strip} style={{maskImage: panel.maskImage}}>
        <source media="(min-width: 1200px)" type="image/avif" srcSet={panel.avif} />
        <source media="(min-width: 1200px)" srcSet={panel.webp} />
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
          if (!bounds) return null;
          return <ReviewLibraryExhibitLink key={exhibit.href} exhibit={exhibit}
            style={boundsStyle(bounds, panel)} horizontalPosition={bounds[0] / panel.width} revealedPainting={revealedPaintingStyle(bounds, panel)}
            karma={exhibitShowsKarma(exhibit.category) ? archiveKarma.get(postIdFromHref(exhibit.href)) : undefined} />;
        })}
        <div className={classes.entrance} style={entrance}><ReviewLibraryExplore floor={painting.year} /></div>
      </section>)}
  </div>)}
    {isReadingRooms && <footer id="review-library-footer" className={classes.footer}>
      <p>The first LessWrong Review reviewed posts from 2018.</p>
      <p><Link to={reviewPostPath}>Learn more about the Review</Link>, or explore <ReviewLibraryExplore floor="basement">even deeper</ReviewLibraryExplore>.</p>
    </footer>}
  </ReviewLibraryGameProvider>;
}
