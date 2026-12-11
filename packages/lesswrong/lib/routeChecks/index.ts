import { matchPath } from '../vendor/react-router/matchPath';
import type { ForumTypeString } from "../instanceSettings";
import { routePatternToReactRouterPath } from './routePatternFormat';
import type { ParamMap } from '../../../../.next/types/routes';

type NextExistingRoute = keyof ParamMap;

function pathnameMatchesAnyOf(pathname: string, routePaths: NextExistingRoute[]) {
  return routePaths.some(routePath => pathnameMatchesRoutePath(pathname, routePath));
}

export function pathnameMatchesRoutePath(pathname: string, routePath: NextExistingRoute) {
  return !!matchPath(pathname, {
    path: routePatternToReactRouterPath(routePath),
    exact: true,
    strict: false,
  });
}

export const isHomeRoute = (pathname: string, forumType: ForumTypeString) => pathnameMatchesRoutePath(pathname, '/') && forumType !== 'AlignmentForum';

export const isSunshineSidebarRoute = (pathname: string) => pathnameMatchesRoutePath(pathname, '/');

export const isStandaloneRoute = (pathname: string) => pathnameMatchesAnyOf(pathname, [
  '/crosspostLogin',
  '/groups-map'
]);

export const isFullscreenRoute = (pathname: string) => pathnameMatchesAnyOf(pathname, [
  "/inbox",
  "/inbox/[conversationId]",
  "/moderatorInbox",
  "/research",
  "/research/projects/[projectId]",
]);

export const isResearchRoute = (pathname: string) => pathnameMatchesAnyOf(pathname, [
  "/research",
  "/research/projects/[projectId]",
]);

const routesWithLeftNavigationColumn = [
  "/",
  "/allPosts",
  "/questions",
  "/quicktakes",
  "/collections/[_id]",
  "/library",
] as const satisfies readonly NextExistingRoute[];

export type LeftNavigationRoutePattern = typeof routesWithLeftNavigationColumn[number];

export const isRouteWithLeftNavigationColumn = (pathname: string) => pathnameMatchesAnyOf(pathname, [...routesWithLeftNavigationColumn]);

// Left-navigation routes whose main column spans to the right edge, without the background picture's column.
const routesWithWideMainColumn = [
  "/library",
] as const satisfies readonly LeftNavigationRoutePattern[];

export const isRouteWithWideMainColumn = (pathname: string) => pathnameMatchesAnyOf(pathname, [...routesWithWideMainColumn]);

export const isPostsSingleRoute = (pathname: string) => {
  const match = matchPath<{ _id: string }>(pathname, {
    path: ['/posts/[_id]', '/posts/[_id]/[slug]'].map(routePatternToReactRouterPath),
    exact: true,
    strict: false,
  });

  return !!match && match.params._id !== 'slug';
}
