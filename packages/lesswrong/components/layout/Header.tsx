import { isBlackBarTitle } from '@/components/seasonal/petrovDay/petrov-day-story/petrovConsts';
import { useForumType } from '@/components/hooks/useForumType';
import React, { use, createContext, useContext, useState, useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { Link } from '../../lib/reactRouterWrapper';
import Headroom from '../../lib/react-headroom'
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import TocIcon from '@/lib/vendor/@material-ui/icons/src/Toc';
import { useCurrentUserId, useGetCurrentUser } from '../common/withUser';
import { SidebarsContext } from './SidebarsWrapper';
import withErrorBoundary from '../common/withErrorBoundary';
import classNames from 'classnames';
import { AnalyticsContext, useTracking } from '../../lib/analyticsEvents';
import { forumHeaderTitleSetting, forumShortTitleSetting } from '@/lib/instanceSettings';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import { useLocation } from '../../lib/routeUtil';
import SearchBar, { type SearchBarStyles } from "@/components/common/SearchBar";
import UsersMenu, { type UsersMenuStyles } from "../users/UsersMenu";
import { LWUsersAccountMenu, type UsersAccountMenuStyles } from "../users/UsersAccountMenu";
import NotificationsMenuButton from "../notifications/NotificationsMenuButton";
import { ICON_ONLY_NAVIGATION_BREAKPOINT } from "@/components/common/TabNavigationMenu/NavigationStandalone";
import NavigationDrawer from "@/components/common/TabNavigationMenu/NavigationDrawer";
import { KarmaChangeNotifier, type KarmaChangeNotifierStyles } from "../users/karmaChanges/KarmaChangeNotifier";
import HeaderSubtitle, { type HeaderSubtitleStyles } from "@/components/common/HeaderSubtitle";
import { Typography } from "@/components/common/Typography";
import ForumIcon from "@/components/common/ForumIcon";
import { isHomeRoute } from '@/lib/routeChecks';
import { IsLlmChatSidebarOpenContext } from './Layout';
import { LLM_CHAT_SIDEBAR_WIDTH } from '../languageModels/llmChatSidebarWidth';
import { useIsOnGrayBackground } from '../hooks/useIsOnGrayBackground';
import FundraiserBanner from '../common/FundraiserBanner';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { HIDE_FUNDRAISER_BANNER_COOKIE } from '@/lib/cookies/cookies';
import { useStyles, defineStyles } from '../hooks/useStyles';
import { usePrerenderablePathname } from '../next/usePrerenderablePathname';
import { HideNavigationSidebarContext } from './HideNavigationSidebarContextProvider';
import { useMutationNoCache } from '@/lib/crud/useMutationNoCache';
import { gql } from '@/lib/generated/gql-codegen';
import { breakpoints } from '@/lib/breakpoints';
import { headerButtonStyles } from './headerButtonStyles';
import { getClassName } from '@/lib/jssStyles';
import type { ColoredNumberStyles } from '@/components/users/karmaChanges/ColoredNumber';
import type { EAButtonStyles } from '@/components/ea-forum/EAButton';
import type { NotificationsMenuButtonStyles } from '@/components/notifications/notificationsMenuButtonStyles';
import dynamic from 'next/dynamic';

const NotificationsMenu = dynamic(() => import("../notifications/NotificationsMenu"), { ssr: false });

const headerTitleLinkClass: string = getClassName<typeof styles>("Header", "titleLink");

/** Height of the fundraiser banner */
export const FUNDRAISER_BANNER_HEIGHT = 34;
export const FUNDRAISER_BANNER_HEIGHT_MOBILE = 32;
/** Height of top header (without fundraiser banner). On Book UI sites, this is for desktop only */
export const getHeaderHeight = () => 64;

/**
 * A custom property that's 1 on the body while the header is fixed to the top
 * of the screen and showing, and otherwise unset. That's after it has come
 * back because the page was scrolled up; at the top of the page it's part of
 * the page, and scrolls away with it. Something that's fixed just below the
 * header uses this to move down and up as the header slides in and out.
 */
export const HEADER_PINNED_PROPERTY = "--header-pinned";
/** Height of top header on mobile (without fundraiser banner). On Friendly UI sites, this is the same as the HEADER_HEIGHT */
const getMobileHeaderHeight = () => 56;


const contrastTextSelector = [
  `.${headerTitleLinkClass}`,
  `.${getClassName<HeaderSubtitleStyles>("HeaderSubtitle", "subtitle")}`,
  `.${getClassName<SearchBarStyles>("SearchBar", "searchIcon")}`,
  ".ais-SearchBox-input",
  ".ais-SearchBox-input::placeholder",
  `.${getClassName<KarmaChangeNotifierStyles>("KarmaChangeNotifier", "starIcon")}`,
  `.${getClassName<ColoredNumberStyles>("ColoredNumber", "gainedPoints")}`,
  `.${getClassName<NotificationsMenuButtonStyles>("NotificationsMenuButton", "badge")}`,
  `.${getClassName<NotificationsMenuButtonStyles>("NotificationsMenuButton", "buttonClosed")}`,
  ".MessagesMenuButton-buttonClosed",
  `.${getClassName<UsersMenuStyles>("UsersMenu", "arrowIcon")}`,
  `.${getClassName<UsersMenuStyles>("UsersMenu", "userButtonContents")}`,
  `.${getClassName<UsersAccountMenuStyles>("UsersAccountMenu", "userButton")}`,
].map(selector => `& ${selector}`).join(", ");

const appBarShadow = (theme: ThemeType) =>
  `0 1px 1px ${theme.palette.boxShadowColor(.05)}, 0 1px 1px ${theme.palette.boxShadowColor(.05)}`;

const lightModeAppBarBackground = (theme: ThemeType) => {
  if (theme.isAF) return "#ffffff";
  return theme.palette.inverseGreyAlpha(isBlackBarTitle ? .1 : .65);
}

type HeaderHeightContextValue = {
  showFundraiserBanner: boolean;
};
const HeaderHeightContext = createContext<HeaderHeightContextValue>({showFundraiserBanner: true});

export const styles = defineStyles("Header", (theme: ThemeType) => ({
  appBar: {
    boxShadow: theme.dark ? "none" : appBarShadow(theme),
    color: theme.palette.grey[1000],

    background: theme.dark ? theme.palette.panelBackground.bannerAdTranslucent : lightModeAppBarBackground(theme),
    backdropFilter: theme.dark ? 'blur(4px) brightness(1.1)' : 'blur(4px)',
    "&$blackBackgroundAppBar": {
      boxShadow: appBarShadow(theme),
      background: theme.dark ? 'rgba(255,255,255,0.1)' : lightModeAppBarBackground(theme),
    },
    position: "static",
    width: "100%",
    display: "flex",
    zIndex: 1100,
    boxSizing: "border-box",
    flexShrink: 0,
    flexDirection: "column",
  },
  toolbar: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 16,
    [breakpoints.up('sm')]: {
      paddingLeft: 24,
      paddingRight: 24,
    },
    minHeight: "var(--header-height)",
  },
  appBarDarkBackground: {
    "--header-text-color": theme.palette.text.alwaysWhite,
    "--header-contrast-color": theme.palette.text.alwaysBlack,
    color: "var(--header-text-color)",
    boxShadow: 'none',
    [contrastTextSelector]: {
      color: "var(--header-text-color)",
    },
    [`& .${getClassName<EAButtonStyles>("EAButton", "variantContained")}`]: {
      backgroundColor: "var(--header-text-color)",
      color: "var(--header-contrast-color)",
      "&:hover": {
        backgroundColor: "color-mix(in oklab, var(--header-text-color) 90%, var(--header-contrast-color))",
      },
    },
    [`& .${getClassName<EAButtonStyles>("EAButton", "greyContained")}`]: {
      backgroundColor: "color-mix(in oklab, var(--header-text-color) 15%, var(--header-contrast-color))",
      color: "var(--header-text-color)",
      "&:hover": {
        backgroundColor: `color-mix(in oklab, var(--header-text-color) 10%, ${theme.palette.background.transparent}) !important`,
      },
    },
  },
  blackBackgroundAppBar: {},
  root: {
    // This height (including the breakpoint at xs/600px) is set by Headroom, and this wrapper (which surrounds
    // Headroom and top-pads the page) has to match.
    height: "var(--header-height)",
    "@media print": {
      display: "none"
    }
  },
  title: {
    display: "flex",
    overflow: "hidden",
    flexGrow: 1,
    flexShrink: 1,
    position: "relative",
    top: 3,
    color: theme.palette.text.secondary,
    [breakpoints.down('xs')]: {
      flexShrink: 0,
      marginRight: 8,
    },
  },
  titleLink: {
    color: theme.palette.grey[1000],
    fontSize: 19,
    '&:hover, &:active': {
      textDecoration: 'none',
      opacity: 0.7,
    },
    display: 'flex',
    alignItems: 'center',
    height: '19px',
  },
  menuButton: {
    marginLeft: -8,
    marginRight: 8,
  },
  icon: {
    width: 24,
    height: 24,
  },
  hideLgUp: {
    [breakpoints.up(ICON_ONLY_NAVIGATION_BREAKPOINT)]: {
      display:"none !important"
    }
  },
  hideMdDown: {
    [breakpoints.down(ICON_ONLY_NAVIGATION_BREAKPOINT)]: {
      display:"none !important"
    }
  },
  hideSmDown: {
    [breakpoints.down('sm')]: {
      display: "none !important",
    },
  },
  hideXsDown: {
    [breakpoints.down('xs')]: {
      display: "none !important",
    },
  },
  hideSmUp: {
    [breakpoints.up('sm')]: {
      display: "none !important",
    },
  },
  hideMdUp: {
    [breakpoints.up('md')]: {
      display: "none !important",
    },
  },
  rightHeaderItems: {
    marginRight: -8,
    marginLeft: "auto",
    display: "flex",
    alignItems: "center",
    minWidth: 0,
  },
  // Prevent rearranging of mobile header when search loads after SSR
  searchSSRStandin: {
    minWidth: 48
  },
  headroom: {
    "body:has(& .headroom--pinned)": {
      [HEADER_PINNED_PROPERTY]: "1",
    },
    // Styles for header scrolling, provided by react-headroom
    // https://github.com/KyleAMathews/react-headroom
    "& .headroom": {
      top: "unset",
      left: 0,
      right: 0,
      zIndex: 1300,
    },
    "& .headroom--unfixed": {
      position: "relative",
      transform: "translateY(0)",
    },
    "& .headroom--scrolled": {
      transition: "transform 200ms ease-in-out",
    },
    "& .headroom--unpinned": {
      position: "fixed",
      transform: "translateY(-100%)",
    },
    "& .headroom--pinned": {
      position: "fixed",
      transform: "translateY(0%)",
    },
  },
  reserveSpaceForLlmChatSidebar: {
    [breakpoints.up("lg")]: {
      "& .headroom": {
        width: `calc(100% - ${LLM_CHAT_SIDEBAR_WIDTH}px)`,
      },
    }
  },
  headerHeight: {
    "--header-height": `${getHeaderHeight()}px`,
    [breakpoints.down('xs')]: {
      "--header-height": `${getMobileHeaderHeight()}px`,
    },
  },
  headerHeightWithBanner: {
    "--header-height": `${getHeaderHeight() + FUNDRAISER_BANNER_HEIGHT}px`,
    [breakpoints.down('xs')]: {
      "--header-height": `${getMobileHeaderHeight() + FUNDRAISER_BANNER_HEIGHT_MOBILE}px`,
    },
  },
}));

export type HeaderStyles = typeof styles;

const UsersCurrentUpdateMutation = gql(`
  mutation updateUserLayout($selector: SelectorInput!, $data: UpdateUserDataInput!) {
    updateUser(selector: $selector, data: $data) {
      data {
        ...UsersCurrent
      }
    }
  }
`);

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

/**
 * The ToC drawer (mobile-specific) uses SidebarsContext, but this is updated on load in a
 * component in a different suspense boundary, which by default would cause SSR mismatches.
 * Prevent SSR mismatch by always rendering the non-ToC version first.
 */
function useGetToC() {
  const sidebars = useContext(SidebarsContext);
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  return isHydrated ? sidebars?.toc : null;
}

const Header = ({
  standaloneNavigationPresent,
  stayAtTop=false,
  backgroundColor,
}: {
  standaloneNavigationPresent: boolean,
  stayAtTop?: boolean,
  // CSS var corresponding to the background color you want to apply (see also appBarDarkBackground above)
  backgroundColor?: string,
}) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const headerButtonClasses = useStyles(headerButtonStyles);
  const [navigationOpen, setNavigationOpenState] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationHasOpened, setNotificationHasOpened] = useState(false);
  const [unFixed, setUnFixed] = useState(true);
  const { showFundraiserBanner } = useContext(HeaderHeightContext);
  const getCurrentUser = useGetCurrentUser();
  const currentUserId = useCurrentUserId();
  const isLoggedIn = !!currentUserId;
  const toc = useGetToC();
  const { captureEvent } = useTracking()
  const { notificationsOpened } = useUnreadNotifications();
  const { pathname, hash } = useLocation();
  let headerStyle = { ...(backgroundColor ? { backgroundColor } : {}) };

  const { hideNavigationSidebar, setHideNavigationSidebar } = use(HideNavigationSidebarContext)!;
  const [updateUserNoCache] = useMutationNoCache(UsersCurrentUpdateMutation);
  const toggleStandaloneNavigation = useCallback(() => {
    if (currentUserId) {
      void updateUserNoCache({
        variables: {
          selector: { _id: currentUserId },
          data: {
            hideNavigationSidebar: !hideNavigationSidebar
          }
        }
      })
    }
    setHideNavigationSidebar(!hideNavigationSidebar);
  }, [updateUserNoCache, currentUserId, setHideNavigationSidebar, hideNavigationSidebar]);


  useEffect(() => {
    // When we move to a different page we will be positioned at the top of
    // the page (unless the hash is set) but Headroom doesn't run this callback
    // on navigation so we have to do it manually
    if (!hash) {
      setUnFixed(true);
    }
  }, [pathname, hash]);

  const setNavigationOpen = (open: boolean) => {
    setNavigationOpenState(open);
    captureEvent("navigationBarToggle", {open: open})
  }

  const handleSetNotificationDrawerOpen = useCallback(async (isOpen: boolean): Promise<void> => {
    if (!isLoggedIn) return;
    if (isOpen) {
      setNotificationOpen(true);
      setNotificationHasOpened(true);
      await notificationsOpened();
    } else {
      setNotificationOpen(false);
    }
  }, [isLoggedIn, notificationsOpened]);

  const handleNotificationToggle = () => {
    const currentUser = getCurrentUser()!
    if (!currentUser) return;
    const { lastNotificationsCheck } = currentUser;

    captureEvent("notificationsIconToggle", {
      open: !notificationOpen,
      previousCheck: lastNotificationsCheck,
    });
    void handleSetNotificationDrawerOpen(!notificationOpen);
  }

  const captureSearchToggle = useCallback((isOpen: boolean) => {
    if (isOpen) { captureEvent("searchToggle", {"open": isOpen}) }
  }, [captureEvent]);

  const navigationMenuButton = (
    // The navigation menu button either toggles a free floating sidebar, opens
    // a drawer with site navigation, or a drawer with table of contents. (This
    // is structured a little oddly because the hideSmDown/hideMdUp filters
    // cause a misalignment if they're in the wrong part of the tree.)
    <React.Fragment>
      {toc?.sectionData?.sections
        ? <>
            <div className={classes.hideSmDown}>
              <IconButton
                className={classNames(
                  headerButtonClasses.button, headerButtonClasses.iconPadding, classes.menuButton,
                  {[classes.hideLgUp]: standaloneNavigationPresent && unFixed}
                )}
                color="inherit"
                aria-label="Menu"
                onClick={()=>setNavigationOpen(true)}
              >
                <ForumIcon icon="Menu" className={classes.icon} />
              </IconButton>
            </div>
            <div className={classes.hideMdUp}>
              <IconButton
                className={classNames(
                  headerButtonClasses.button, headerButtonClasses.iconPadding, classes.menuButton,
                  {[classes.hideLgUp]: standaloneNavigationPresent && unFixed}
                )}
                color="inherit"
                aria-label="Menu"
                onClick={()=>setNavigationOpen(true)}
              >
                <TocIcon className={classes.icon} />
              </IconButton>
            </div>
          </>
        : <IconButton
            className={classNames(
              headerButtonClasses.button, headerButtonClasses.iconPadding, classes.menuButton,
              {[classes.hideLgUp]: standaloneNavigationPresent && unFixed}
            )}
            color="inherit"
            aria-label="Menu"
            onClick={()=>setNavigationOpen(true)}
          >
            <ForumIcon icon="Menu" className={classes.icon} />
          </IconButton>
      }
      {standaloneNavigationPresent && unFixed && <IconButton
        className={classNames(
          headerButtonClasses.button, headerButtonClasses.iconPadding, classes.menuButton,
          classes.hideMdDown
        )}
        color="inherit"
        aria-label="Menu"
        onClick={toggleStandaloneNavigation}
      >
        <ForumIcon icon="Menu" className={classes.icon} />
      </IconButton>}
    </React.Fragment>
  )

  // the items on the right-hand side (search, notifications, user menu, login/sign up buttons)
  const rightHeaderItemsNode = <div className={classNames(classes.rightHeaderItems)}>
    <SearchBar onSetIsActive={captureSearchToggle} />

    {!isLoggedIn && <LWUsersAccountMenu />}

    {isLoggedIn && <>
      <div>
        <AnalyticsContext pageSectionContext="usersMenu">
          <UsersMenu />
        </AnalyticsContext>
      </div>
      <KarmaChangeNotifier
        onOpen={() => void handleSetNotificationDrawerOpen(false)}
        notificationOpen={notificationOpen}
      />
      <NotificationsMenuButton
        toggle={handleNotificationToggle}
        open={notificationOpen}
      />
    </>}
  </div>

  // the left side nav menu
  const headerNavigationDrawer = <NavigationDrawer
    open={navigationOpen}
    handleOpen={() => setNavigationOpen(true)}
    handleClose={() => setNavigationOpen(false)}
    toc={toc?.sectionData ?? null}
  />

  // the right side notifications menu
  const headerNotificationsMenu = isLoggedIn && (
    <NotificationsMenu
      open={notificationOpen}
      hasOpened={notificationHasOpened}
      setIsOpen={handleSetNotificationDrawerOpen}
    />
  );

  // Adjust header width when LLM chat sidebar is open and header is fixed
  const llmChatSidebarOpen = useContext(IsLlmChatSidebarOpenContext);

  // Make all the text and icons the same color as the text on the current forum event banner
  const useContrastText = Object.keys(headerStyle).includes('backgroundColor') || Object.keys(headerStyle).includes('background');

  const isGrayBackground = useIsOnGrayBackground();

  return (
    <AnalyticsContext pageSectionContext="header">
      <div className={classes.root}>
        <Headroom
          disableInlineStyles
          downTolerance={1} upTolerance={1}
          height={showFundraiserBanner ? getHeaderHeight() + FUNDRAISER_BANNER_HEIGHT : getHeaderHeight()}
          className={classNames(classes.headroom, {
            [classes.reserveSpaceForLlmChatSidebar]: llmChatSidebarOpen && !unFixed,
          })}
          onUnfix={() => setUnFixed(true)}
          onUnpin={() => setUnFixed(false)}
          disable={stayAtTop}
        >
          {showFundraiserBanner && <FundraiserBanner />}
          <header
            className={classNames(
              classes.appBar,
              useContrastText && classes.appBarDarkBackground,
              !isGrayBackground && classes.blackBackgroundAppBar,
            )}
            style={headerStyle}
          >
            <div className={classes.toolbar}>
              {navigationMenuButton}

              <Typography className={classNames(classes.title, classes.hideXsDown)} variant="title">
                <Link to="/" className={classes.titleLink}>
                  {forumHeaderTitleSetting.get(forumType)}
                </Link>
                <HeaderSubtitle />
              </Typography>
              <Typography className={classNames(classes.title, classes.hideSmUp)} variant="title">
                <Link to="/" className={classes.titleLink}>
                  {forumShortTitleSetting.get(forumType)}
                </Link>
              </Typography>
              {rightHeaderItemsNode}
            </div>
          </header>
          {headerNavigationDrawer}
        </Headroom>
        {headerNotificationsMenu}
      </div>
    </AnalyticsContext>
  )
}

export const HeaderHeightProvider = ({ children }: { children: React.ReactNode }) => {
  const { forumType } = useForumType();
  const classes = useStyles(styles);
  const [cookies] = useCookiesWithConsent([HIDE_FUNDRAISER_BANNER_COOKIE]);
  const hideFundraiserBanner = cookies[HIDE_FUNDRAISER_BANNER_COOKIE] === "true";
  const pathname = usePrerenderablePathname();
  const isFrontPage = isHomeRoute(pathname, forumType);
  const showFundraiserBanner = false; // !hideFundraiserBanner && isFrontPage;
  const value = useMemo<HeaderHeightContextValue>(() => ({ showFundraiserBanner, }), [showFundraiserBanner]);

  return (
    <HeaderHeightContext.Provider value={value}>
      <span className={classNames(classes.headerHeight, {
        [classes.headerHeightWithBanner]: showFundraiserBanner,
      })}>
        {children}
      </span>
    </HeaderHeightContext.Provider>
  );
};

export default registerComponent('Header', Header, {
  areEqual: "auto",
  hocs: [withErrorBoundary]
});
