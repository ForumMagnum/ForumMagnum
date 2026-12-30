import React from 'react';
import classNames from 'classnames';
import ForumIcon from '@/components/common/ForumIcon';
import ContentStyles from '@/components/common/ContentStyles';
import FormatDate from '@/components/common/FormatDate';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { truncate } from '@/lib/editor/ellipsize';
import type { ModerationMapPinItem } from './helpers';

const LABEL_CLASSES = "mb-1 text-[12px] font-semibold tracking-[0.5px] text-grey-600 uppercase";

function getMapPinPreview(item: ModerationMapPinItem): string {
  const description = item.htmlMapMarkerText
    ? htmlToTextDefault(item.htmlMapMarkerText)
    : item.mapMarkerText;
  return truncate(
    [item.formattedAddress, description].filter(Boolean).join(' — ') || 'No location or description provided',
    100,
    'characters',
  );
}

export const ModerationMapPinListItem = ({ item, isFocused, onOpen }: {
  item: ModerationMapPinItem;
  isFocused: boolean;
  onOpen: () => void;
}) => {
  return <div className={classNames(
    "flex min-w-0 cursor-pointer items-center overflow-hidden border-b border-b-grey-alpha/10 px-5 py-3 transition-[background-color] duration-100 hover:bg-grey-50",
    isFocused && "border-l-[3px] border-l-primary-main bg-grey-100 pl-[17px]",
  )} onClick={onOpen}>
    <ForumIcon icon="MapPin" className="mr-3 shrink-0 text-grey-500 [--icon-size:14px]" />
    <div className="mr-2 min-w-6 shrink-0 text-[13px] text-grey-600"><FormatDate date={item.postedAt} /></div>
    <div className="min-w-[100px] flex-1 overflow-hidden">
      <div className="mb-0.5 truncate text-[14px] font-medium text-grey-900">Unreviewed map pin</div>
      <div className="truncate text-[13px] text-grey-600">{getMapPinPreview(item)}</div>
    </div>
    <div className="ml-2 shrink-0 rounded-sm bg-grey-200 px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-grey-700 uppercase">Unreviewed</div>
  </div>;
};

export const ModerationMapPinDetail = ({ item }: { item: ModerationMapPinItem }) => {
  const coordinates = item.latitude !== null && item.longitude !== null
    ? `${item.latitude}, ${item.longitude}`
    : null;

  return <div className="p-6">
    <div className="mb-6 flex items-center gap-2.5">
      <ForumIcon icon="MapPin" className="text-grey-600 [--icon-size:24px]" />
      <div className="font-header text-[28px]">Unreviewed map pin</div>
    </div>
    <div className="mb-6 grid gap-4 border-b border-grey-alpha/20 pb-6">
      <div>
        <div className={LABEL_CLASSES}>Location</div>
        <div className="text-[15px] text-grey-900">{item.formattedAddress ?? 'No formatted address provided'}</div>
      </div>
      {coordinates && <div>
        <div className={LABEL_CLASSES}>Coordinates</div>
        <div className="text-[15px] text-grey-900">{coordinates}</div>
      </div>}
      <div>
        <div className={LABEL_CLASSES}>Submitted</div>
        <div className="text-[15px] text-grey-900"><FormatDate date={item.postedAt} /></div>
      </div>
    </div>
    <div className={LABEL_CLASSES}>Public marker description</div>
    {item.htmlMapMarkerText
      ? <ContentStyles contentType="comment" className="text-[15px]">
        <ContentItemBody dangerouslySetInnerHTML={{ __html: item.htmlMapMarkerText }} />
      </ContentStyles>
      : item.mapMarkerText
        ? <div className="text-[15px] whitespace-pre-wrap">{item.mapMarkerText}</div>
        : <div className="text-grey-600 italic">No marker description provided</div>}
  </div>;
};
