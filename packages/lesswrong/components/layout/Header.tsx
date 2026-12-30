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
import SearchBar from "@/components/common/SearchBar";
import UsersMenu from "../users/UsersMenu";
import { LWUsersAccountMenu } from "../users/UsersAccountMenu";
import NotificationsMenuButton from "../notifications/NotificationsMenuButton";
import NavigationDrawer from "@/components/common/TabNavigationMenu/NavigationDrawer";
import { KarmaChangeNotifier } from "../users/karmaChanges/KarmaChangeNotifier";
import HeaderSubtitle from "@/components/common/HeaderSubtitle";
import { Typography } from "@/components/common/Typography";
import ForumIcon from "@/components/common/ForumIcon";
import { isHomeRoute } from '@/lib/routeChecks';
import { IsLlmChatSidebarOpenContext } from './Layout';
import { useIsOnGrayBackground } from '../hooks/useIsOnGrayBackground';
import FundraiserBanner from '../common/FundraiserBanner';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { HIDE_FUNDRAISER_BANNER_COOKIE } from '@/lib/cookies/cookies';
import { useStyles, defineStyles } from '../hooks/useStyles';
import { usePrerenderablePathname } from '../next/usePrerenderablePathname';
import { HideNavigationSidebarContext } from './HideNavigationSidebarContextProvider';
import { useMutationNoCache } from '@/lib/crud/useMutationNoCache';
import { gql } from '@/lib/generated/gql-codegen';
import { HEADER_BUTTON_CLASSES } from './headerButtonStyles';
import dynamic from 'next/dynamic';

const NotificationsMenu = dynamic(() => import("../notifications/NotificationsMenu"), { ssr: false });

/** Height of the fundraiser banner */
export const FUNDRAISER_BANNER_HEIGHT = 34;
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
const contrastTextSelector = [
  ".Header-titleLink",
  ".HeaderSubtitle-subtitle",
  ".SearchBar-searchIcon",
  ".ais-SearchBox-input",
  ".ais-SearchBox-input::placeholder",
  ".KarmaChangeNotifier-starIcon",
  ".ColoredNumber-gainedPoints",
  ".NotificationsMenuButton-badge",
  ".NotificationsMenuButton-buttonClosed",
  ".MessagesMenuButton-buttonClosed",
  ".UsersMenu-userButtonContents",
  ".UsersAccountMenu-userButton",
].map(selector => `& ${selector}`).join(", ");

type HeaderHeightContextValue = {
  showFundraiserBanner: boolean;
};
const HeaderHeightContext = createContext<HeaderHeightContextValue>({showFundraiserBanner: true});

export const styles = defineStyles("Header", (theme: ThemeType) => ({
  appBarDarkBackground: {
    "--header-text-color": theme.palette.text.alwaysWhite,
    "--header-contrast-color": theme.palette.text.alwaysBlack,
    color: "var(--header-text-color)",
    boxShadow: 'none',
    [contrastTextSelector]: {
      color: "var(--header-text-color)",
    },
    '& .EAButton-variantContained': {
      backgroundColor: "var(--header-text-color)",
      color: "var(--header-contrast-color)",
      "&:hover": {
        backgroundColor: "color-mix(in oklab, var(--header-text-color) 90%, var(--header-contrast-color))",
      },
    },
    '& .EAButton-greyContained': {
      backgroundColor: "color-mix(in oklab, var(--header-text-color) 15%, var(--header-contrast-color))",
      color: "var(--header-text-color)",
      "&:hover": {
        backgroundColor: `color-mix(in oklab, var(--header-text-color) 10%, ${theme.palette.background.transparent}) !important`,
      },
    },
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
}));

const TITLE_CLASSES = "relative top-[3px] flex shrink grow overflow-hidden text-secondary max-sm:mr-2 max-sm:shrink-0";
const TITLE_LINK_CLASSES = "Header-titleLink flex h-[19px] items-center text-[19px] text-grey-1000 hover:no-underline hover:opacity-70 active:no-underline active:opacity-70";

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
  const { forumType, isAF } = useForumType();
  const classes = useStyles(styles);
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

  const menuButtonClasses = classNames(
    HEADER_BUTTON_CLASSES,
    "mr-2 -ml-2 px-3 py-1.5",
    standaloneNavigationPresent && unFixed && "min-[1424px]:hidden!",
  );
  const navigationMenuButton = (
    // The navigation menu button either toggles a free floating sidebar, opens
    // a drawer with site navigation, or a drawer with table of contents. (This
    // is structured a little oddly because the elements that hide them on
    // some screens cause a misalignment if they're in the wrong part of the tree.)
    <React.Fragment>
      {toc?.sectionData?.sections
        ? <>
            <div className="max-md:hidden!">
              <IconButton
                className={menuButtonClasses}
                color="inherit"
                aria-label="Menu"
                onClick={()=>setNavigationOpen(true)}
              >
                <ForumIcon icon="Menu" className="[--icon-size:24px]" />
              </IconButton>
            </div>
            <div className="md:hidden!">
              <IconButton
                className={menuButtonClasses}
                color="inherit"
                aria-label="Menu"
                onClick={()=>setNavigationOpen(true)}
              >
                <TocIcon className="size-6" />
              </IconButton>
            </div>
          </>
        : <IconButton
            className={menuButtonClasses}
            color="inherit"
            aria-label="Menu"
            onClick={()=>setNavigationOpen(true)}
          >
            <ForumIcon icon="Menu" className="[--icon-size:24px]" />
          </IconButton>
      }
      {standaloneNavigationPresent && unFixed && <IconButton
        className={classNames(HEADER_BUTTON_CLASSES, "mr-2 -ml-2 px-3 py-1.5 max-[1424px]:hidden!")}
        color="inherit"
        aria-label="Menu"
        onClick={toggleStandaloneNavigation}
      >
        <ForumIcon icon="Menu" className="[--icon-size:24px]" />
      </IconButton>}
    </React.Fragment>
  )

  // the items on the right-hand side (search, notifications, user menu, login/sign up buttons)
  const rightHeaderItemsNode = <div className="-mr-2 ml-auto flex min-w-0 items-center">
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
      <div className={classNames(
        "Header-root",
        // This height (including the breakpoint at xs/600px) is set by Headroom, and this wrapper (which surrounds
        // Headroom and top-pads the page) has to match.
        "h-(--header-height) print:hidden",
      )}>
        <Headroom
          disableInlineStyles
          downTolerance={1} upTolerance={1}
          height={showFundraiserBanner ? getHeaderHeight() + FUNDRAISER_BANNER_HEIGHT : getHeaderHeight()}
          className={classNames(
            classes.headroom,
            llmChatSidebarOpen && !unFixed && "lg:[&_.headroom]:w-[calc(100%_-_500px)]",
          )}
          onUnfix={() => setUnFixed(true)}
          onUnpin={() => setUnFixed(false)}
          disable={stayAtTop}
        >
          {showFundraiserBanner && <FundraiserBanner />}
          <header
            className={classNames(
              "tw-static z-1100 box-border flex w-full shrink-0 flex-col text-grey-1000 backdrop-blur-[4px] dark:backdrop-filter-[blur(4px)_brightness(1.1)]",
              isGrayBackground ? "shadow-[0_1px_1px_--alpha(var(--lw-color-grey-alpha)/5%),0_1px_1px_--alpha(var(--lw-color-grey-alpha)/5%)] dark:shadow-none" : "shadow-[0_1px_1px_--alpha(var(--lw-color-grey-alpha)/5%),0_1px_1px_--alpha(var(--lw-color-grey-alpha)/5%)]!",
              !isAF && isGrayBackground && "bg-inverse-grey-alpha/65 dark:bg-panel-banner-ad-translucent",
              isAF && isGrayBackground && "bg-[light-dark(#ffffff,var(--lw-background-color-panel-banner-ad-translucent))]",
              !isGrayBackground && (isAF ? "bg-[light-dark(#ffffff,rgba(255,255,255,0.1))]" : "bg-[light-dark(--alpha(var(--lw-color-inverse-grey-alpha)/65%),rgba(255,255,255,0.1))]"),
              useContrastText && classes.appBarDarkBackground,
            )}
            style={headerStyle}
          >
            <div className="relative flex min-h-(--header-height) items-center px-4 sm:px-6">
              {navigationMenuButton}

              <Typography className={classNames(TITLE_CLASSES, "max-sm:hidden!")} variant="title">
                <Link to="/" className={TITLE_LINK_CLASSES}>
                  {forumHeaderTitleSetting.get(forumType)}
                </Link>
                <HeaderSubtitle />
              </Typography>
              <Typography className={classNames(TITLE_CLASSES, "sm:hidden!")} variant="title">
                <Link to="/" className={TITLE_LINK_CLASSES}>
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
  const [cookies] = useCookiesWithConsent([HIDE_FUNDRAISER_BANNER_COOKIE]);
  const hideFundraiserBanner = cookies[HIDE_FUNDRAISER_BANNER_COOKIE] === "true";
  const pathname = usePrerenderablePathname();
  const isFrontPage = isHomeRoute(pathname, forumType);
  const showFundraiserBanner = false; // !hideFundraiserBanner && isFrontPage;
  const value = useMemo<HeaderHeightContextValue>(() => ({ showFundraiserBanner, }), [showFundraiserBanner]);

  return (
    <HeaderHeightContext.Provider value={value}>
      <span className={classNames(
        "Header-headerHeight",
        showFundraiserBanner ? "[--header-height:98px] max-sm:[--header-height:88px]" : "[--header-height:64px] max-sm:[--header-height:56px]",
      )}>
        {children}
      </span>
    </HeaderHeightContext.Provider>
  );
};

export default registerComponent('Header', Header, {
  areEqual: "auto",
  hocs: [withErrorBoundary]
});
