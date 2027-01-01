'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { HomeDesignChatContext } from './HomeDesignChatContext';
import { useSubscribedLocation } from '@/lib/routeUtil';

const HomeDesignChatProvider = ({
  children,
  initialIsOpen = false,
}: {
  children: React.ReactNode,
  initialIsOpen?: boolean,
}) => {
  const [isOpen, setIsOpen] = useState(initialIsOpen);
  const [customSrcdoc, setCustomSrcdoc] = useState<string | null>(null);
  const [customSrcdocRpcEnabled, setCustomSrcdocRpcEnabled] = useState(false);
  const [useDefaultDesign, setUseDefaultDesign] = useState(false);
  const [publicId, setPublicId] = useState<string | null>(null);

  const openCustomizeParam = useSubscribedLocation(({ query }) => typeof query.openCustomize === 'string' ? query.openCustomize : undefined);
  const currentUrlIsOpenCustomize = Boolean(openCustomizeParam);
  useEffect(() => {
    if (currentUrlIsOpenCustomize !== isOpen) {
      setIsOpen(currentUrlIsOpenCustomize);
    }
  }, [currentUrlIsOpenCustomize, isOpen]);

  const value = useMemo(() => ({
    isOpen,
    setIsOpen,
    applyDesign: (html: string | null, rpcEnabled = false) => {
      setCustomSrcdoc(html);
      setCustomSrcdocRpcEnabled(html !== null && rpcEnabled);
      if (html !== null) {
        setUseDefaultDesign(false);
      }
    },
    customSrcdoc,
    customSrcdocRpcEnabled,
    useDefaultDesign,
    setUseDefaultDesign,
    publicId,
    setPublicId,
  }), [isOpen, customSrcdoc, customSrcdocRpcEnabled, useDefaultDesign, publicId]);

  return (
    <HomeDesignChatContext.Provider value={value}>
      {children}
    </HomeDesignChatContext.Provider>
  );
};

export default HomeDesignChatProvider;
