'use client';

import React, { useEffect } from 'react';
import classNames from 'classnames';
import SandboxedHomePage from './SandboxedHomePage';
import HomeDesignChatPanel from './HomeDesignChatPanel';
import HomeDesignChatProvider from './HomeDesignChatProvider';
import { setHomeDesignActive, useHomeDesignChat } from './HomeDesignChatContext';
import LWHome from './LWHome';
import { useSubscribedLocation } from '@/lib/routeUtil';

const HomePageWithDesignChatInner = ({ spotlight }: { spotlight: React.ReactNode }) => {
  const designChat = useHomeDesignChat();
  const themePublicId = useSubscribedLocation(({ query }) => typeof query.theme === 'string' ? query.theme : undefined);
  const shouldShowSandboxedHome = Boolean(
    themePublicId ||
    designChat.customSrcdoc ||
    designChat.useDefaultDesign
  );

  useEffect(() => {
    setHomeDesignActive(shouldShowSandboxedHome);
    return () => {
      setHomeDesignActive(false);
    };
  }, [shouldShowSandboxedHome]);

  return (
    <>
      {shouldShowSandboxedHome ? <SandboxedHomePage showPanel={false} /> : <LWHome spotlight={spotlight} />}
      {designChat.isOpen && (
        <div className={classNames(
          "fixed inset-y-0 right-0 z-2147483001 w-[clamp(360px,30vw,470px)] max-lg:top-auto max-lg:left-0 max-lg:h-[min(48dvh,460px)] max-lg:w-full",
          !shouldShowSandboxedHome && "top-(--header-height) h-[calc(100dvh_-_var(--header-height))]",
        )}>
          <HomeDesignChatPanel />
        </div>
      )}
    </>
  );
};

const HomePageWithDesignChat = ({ initialIsOpen = false, spotlight }: {
  initialIsOpen?: boolean,
  spotlight: React.ReactNode,
}) => {
  return (
    <HomeDesignChatProvider initialIsOpen={initialIsOpen}>
      <HomePageWithDesignChatInner spotlight={spotlight} />
    </HomeDesignChatProvider>
  );
};

export default HomePageWithDesignChat;
