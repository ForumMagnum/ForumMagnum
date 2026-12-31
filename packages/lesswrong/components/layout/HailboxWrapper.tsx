import React from 'react';
import classNames from 'classnames';
import { Hailbox, type HailboxProps } from 'hailbox';
import { useForumType } from '@/components/hooks/useForumType';
import { registerComponent } from '@/lib/vulcan-lib/components';
import { forumTitleSetting, hailboxUrlSetting } from '@/lib/instanceSettings';
import { useCurrentUser } from '@/components/common/withUser';
import { getUserEmail } from '@/lib/collections/users/helpers';
import { useLocation } from '@/lib/routeUtil';
import withErrorBoundary from '@/components/common/withErrorBoundary';
import { useCookiePreferences } from '@/components/hooks/useCookiesWithConsent';
import { isStandaloneRoute } from '@/lib/routeChecks';
import { useAbstractThemeOptions, useThemeColor } from '@/components/themes/useTheme';
import { defaultZIndexes } from '@/themes/zIndexes';

const hailboxColorSchemes: Record<UserThemeSetting, NonNullable<HailboxProps['colorScheme']>> = {
  default: "light",
  dark: "dark",
  auto: "auto",
};

const HailboxWrapper = () => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { pathname } = useLocation();
  const { cookiePreferences } = useCookiePreferences();
  const themeOptions = useAbstractThemeOptions();
  const accentColor = useThemeColor(theme => theme.palette.primary.main);

  const hailboxUrl = hailboxUrlSetting.get(forumType);
  if (!hailboxUrl) {
    throw new Error("HailboxWrapper rendered without a hailboxUrl setting");
  }

  if (isStandaloneRoute(pathname) || !cookiePreferences.includes('functional')) {
    return null;
  }
  if (!currentUser || currentUser.hideIntercom) {
    return null;
  }

  return <div id="hailbox-outer-frame" className={classNames(
    "[&_.hailbox-launcher]:hover:shadow-[0_6px_8px_--alpha(var(--lw-color-grey-alpha)/20%)]",
    // Match the Intercom launcher this replaces, and LanguageModelLauncherButton beside it
    "max-md:hidden [&_.hailbox-launcher]:bottom-[max(20px,calc(var(--narration-corner-height,0px)_+_12px))] [&_.hailbox-launcher]:bg-[light-dark(#f5f5f5,#424242)]! [&_.hailbox-launcher]:text-always-black [&_.hailbox-launcher]:shadow-[0_1px_6px_0_--alpha(var(--lw-color-grey-alpha)/6%),0_2px_32px_0_--alpha(var(--lw-color-grey-alpha)/16%)]",
  )}>
    <Hailbox
      apiUrl={hailboxUrl}
      title={`Chat with the ${forumTitleSetting.get(forumType)} team`}
      user={{ name: currentUser.displayName, email: getUserEmail(currentUser) }}
      color={accentColor}
      colorScheme={hailboxColorSchemes[themeOptions.name]}
      zIndex={defaultZIndexes.intercomButton}
    />
  </div>
}

export default registerComponent('HailboxWrapper', HailboxWrapper, {
  hocs: [withErrorBoundary]
});
