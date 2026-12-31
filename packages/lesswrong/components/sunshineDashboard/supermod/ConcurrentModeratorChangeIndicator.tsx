import React from 'react';
import ForumIcon from '@/components/common/ForumIcon';
import LWTooltip from '@/components/common/LWTooltip';
import WarningBanner from '@/components/common/WarningBanner';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { formatRelative } from '@/lib/utils/timeFormat';
import { escapeHtml } from '@/lib/utils/sanitize';
import { useConcurrentModeratorChangesFor, type ConcurrentModeratorChange } from './useConcurrentModeratorChanges';

function describeChanges(changes: ConcurrentModeratorChange[], now: Date): string[] {
  return changes.map(change => `${change.moderatorName} changed this record ${formatRelative(change.lastChangedAt, now, true)}`);
}

const ConcurrentModeratorChangeIndicator = ({ documentId, variant }: {
  documentId: string;
  variant: 'badge' | 'banner';
}) => {
  const now = useCurrentTime();
  const changes = useConcurrentModeratorChangesFor(documentId);
  if (changes.length === 0) return null;
  const descriptions = describeChanges(changes, now);

  if (variant === 'banner') {
    return (
      <WarningBanner
        message={descriptions.map(escapeHtml).join('<br/>')}
        action={
          <Button className="min-w-auto px-2.5 py-0.5 text-[12px] text-warning" variant="outlined" onClick={() => window.location.reload()}>
            Reload
          </Button>
        }
      />
    );
  }

  return (
    <LWTooltip title={descriptions.map(description => <div key={description}>{description}</div>)}>
      <span className="mr-2 inline-flex shrink-0 items-center gap-1 rounded-sm bg-warning-translucent px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-warning">
        <ForumIcon icon="Warning" className="shrink-0 [--icon-size:14px]" />
        {changes.map(change => change.moderatorName).join(', ')}
      </span>
    </LWTooltip>
  );
};

export default ConcurrentModeratorChangeIndicator;
