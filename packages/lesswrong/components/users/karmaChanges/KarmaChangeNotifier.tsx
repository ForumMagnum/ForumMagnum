import React, { useEffect, useRef, useState, useTransition } from 'react';
import { Paper }from '@/components/widgets/Paper';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import { Badge } from "@/components/widgets/Badge";
import { useTracking, AnalyticsContext } from '../../../lib/analyticsEvents';
import classNames from 'classnames';
import { useSuspenseQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import LWClickAwayListener from "../../common/LWClickAwayListener";
import ForumIcon from "../../common/ForumIcon";
import { SuspenseWrapper } from '../../common/SuspenseWrapper';
import ErrorBoundary from '../../common/ErrorBoundary';
import { ColoredNumber } from './ColoredNumber';
import { useCurrentUser } from '@/components/common/withUser';
import KarmaChangesDisplay from './KarmaChangesDisplay';
import LWPopper from '../../common/LWPopper';
import DeferRender from '@/components/common/DeferRender';
import { useLocation } from '@/lib/routeUtil';
import { canonicalizePath } from '@/lib/generated/routeManifest';
import { useMutationNoCache } from '@/lib/crud/useMutationNoCache';
import { isIfAnyoneBuildsItFrontPage } from '@/components/seasonal/styles';
import { usePageVisibility } from '@/components/hooks/usePageVisibility';
import { HEADER_BUTTON_CLASSES } from '../../layout/headerButtonStyles';

const STAR_ICON_CLASSES = classNames(
  "KarmaChangeNotifier-starIcon text-header",
  isIfAnyoneBuildsItFrontPage("text-grey-1000"),
);

export const UserKarmaChangesQuery = gql(`
  query KarmaChangeNotifier($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UserKarmaChanges
      }
    }
  }
`);

const KarmaChangesCheckedMutation = gql(`
  mutation karmaChangesCheckedKarmaChangeNotifier($startDate: Date, $endDate: Date) {
    karmaChangesChecked(startDate: $startDate, endDate: $endDate)
  }
`);

// Daily and weekly batches are only fetched when the notifier mounts, and the
// header (and therefore the notifier) stays mounted across client-side
// navigations, so a long-lived tab can keep showing a batch that has since been
// superseded. Returns whether a newer batch should be available by now.
function isPastNextBatch(karmaChanges: { nextBatchDate: string | null } | null | undefined): boolean {
  if (!karmaChanges?.nextBatchDate) return false;
  return new Date() >= new Date(karmaChanges.nextBatchDate);
}

const KarmaChangeNotifierLoaded = ({className, onOpen, notificationOpen}: {
  className?: string,
  onOpen?: () => void,
  notificationOpen?: boolean,
}) => {
  const currentUser = useCurrentUser()!;
  const [karmaChangesChecked] = useMutationNoCache(KarmaChangesCheckedMutation);
  const [cleared,setCleared] = useState(false);
  const [open, setOpen] = useState(false);
  const anchorEl = useRef<HTMLDivElement|null>(null)
  const { captureEvent } = useTracking()
  const [karmaChangeLastOpened, setKarmaChangeLastOpened] = useState(currentUser?.karmaChangeLastOpened || new Date());

  const { data, refetch } = useSuspenseQuery(UserKarmaChangesQuery, {
    variables: { documentId: currentUser._id },
  });
  const [_refetchPending, startTransition] = useTransition();
  const document = data?.user?.result;
  const karmaChanges = document?.karmaChanges;

  const refetchKarmaChanges = () => {
    // Refetch inside a transition so that the notifier keeps showing the
    // current batch rather than suspending while the new one loads
    startTransition(() => {
      void refetch();
    });
  }

  usePageVisibility((isVisible) => {
    if (isVisible && !open && isPastNextBatch(karmaChanges)) {
      refetchKarmaChanges();
    }
  });

  // When a new batch arrives (eg in realtime mode after a refetch), it hasn't
  // been cleared yet
  const endDate = karmaChanges?.endDate;
  useEffect(() => {
    setCleared(false);
  }, [endDate]);

  // Close karma panel (without marking as read) when notifications panel opens
  useEffect(() => {
    if (notificationOpen) {
      setOpen(false);
    }
  }, [notificationOpen]);

  const handleOpen = () => {
    setOpen(true);
    setKarmaChangeLastOpened(new Date());
    onOpen?.();
    if (karmaChanges?.updateFrequency === "realtime" || isPastNextBatch(karmaChanges)) {
      refetchKarmaChanges();
    }
  }

  const handleClose = () => {
    setOpen(false);
    if (!currentUser) return;
    if (karmaChanges) {
      void karmaChangesChecked({
        variables: {
          startDate: karmaChanges.startDate,
          endDate: karmaChanges.endDate,
        },
      });

      if (karmaChanges.updateFrequency === "realtime") {
        setCleared(true);
      }
    }
  }

  const handleToggle = () => {
    if (open) {
      handleClose()
    } else {
      handleOpen()
    }
    captureEvent("karmaNotifierToggle", {open: !open, karmaChangeLastOpened, karmaChanges})
  }

  if (!karmaChanges) {
    return <KarmaChangeNotifierPlaceholder/>
  }

  const { karmaChangeNotifierSettings: settings } = currentUser
  if (settings && settings.updateFrequency === "disabled")
    return null;

  const { posts, comments, tagRevisions, totalChange } = karmaChanges
  //Check if user opened the karmaChangeNotifications for the current interval
  const newKarmaChangesSinceLastVisit = new Date(karmaChangeLastOpened || 0) < new Date(endDate || 0)
  const starIsHollow = ((!comments?.length && !posts?.length && !tagRevisions?.length) || cleared || !newKarmaChangesSinceLastVisit)
  return <AnalyticsContext pageSection="karmaChangeNotifer">
    <div className={classNames("flex items-center", className)}>
      <div ref={anchorEl}>
        <IconButton onClick={handleToggle} className={classNames(HEADER_BUTTON_CLASSES, "px-3 py-1.5")}>
          {starIsHollow
            ? <ForumIcon icon="KarmaOutline" className={STAR_ICON_CLASSES}/>
            : <Badge badgeContent={
                <span className="text-[0.9rem]">
                  {(!!totalChange) && <ColoredNumber n={totalChange}/>}
                </span>}
              >
                <ForumIcon icon="Karma" className={STAR_ICON_CLASSES}/>
              </Badge>
          }
        </IconButton>
      </div>
      <LWPopper
        open={open}
        anchorEl={anchorEl.current}
        placement="bottom-end"
        className="z-karma-change-notifier"
      >
        <LWClickAwayListener onClickAway={handleClose}>
          <Paper>
            <KarmaChangesDisplay karmaChanges={karmaChanges} handleClose={handleClose} />
          </Paper>
        </LWClickAwayListener>
      </LWPopper>
    </div>
  </AnalyticsContext>
}

const KarmaChangeNotifierPlaceholder = ({className}: {
  className?: string
}) => {
  return <div className={classNames("flex items-center", className)}>
    <IconButton className={classNames(HEADER_BUTTON_CLASSES, "px-3 py-1.5")}>
      <ForumIcon icon="KarmaOutline" className={STAR_ICON_CLASSES}/>
    </IconButton>
  </div>
}

export const KarmaChangeNotifier = ({className, onOpen, notificationOpen}: {
  className?: string,
  onOpen?: () => void,
  notificationOpen?: boolean,
}) => {
  // We no-ssr the KarmaChangeNotifier in the case where we aren't hitting a route we recognize
  // to prevent SSRs caused by 404s from executing the karma change queries if the client doesn't
  // execute javascript (i.e. is a bot, or if we do something that causes clients to hit api routes
  // that no longer exist, such as when we're doing cutovers to/from our NextJS branch with some
  // notification-related routes)
  const { pathname } = useLocation();
  const canonicalPathname = canonicalizePath(pathname);
  const shouldSSR = !!canonicalPathname;

  return (
    <ErrorBoundary>
    <SuspenseWrapper
      name="KarmaChangeNotifier"
      fallback={<KarmaChangeNotifierPlaceholder className={className}/>}
    >
      <DeferRender ssr={shouldSSR} fallback={<KarmaChangeNotifierPlaceholder className={className}/>}>
        <KarmaChangeNotifierLoaded className={className} onOpen={onOpen} notificationOpen={notificationOpen}/>
      </DeferRender>
    </SuspenseWrapper>
    </ErrorBoundary>
  )
}

