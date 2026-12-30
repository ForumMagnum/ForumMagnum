import React from 'react';
import { tagGetUrl } from '@/lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import TagsTooltip from "./TagsTooltip";
import UsersName from "../users/UsersName";
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";

export interface DocumentDeletion {
  userId: string | null,
  documentId: string,
  netChange: 'deleted' | 'restored',
  type: 'lens' | 'summary' | null,
  docFields?: Pick<Partial<DbMultiDocument>, 'slug' | 'tabTitle' | 'tabSubtitle'> | null,
  createdAt: Date,
}

const DocumentTitle = ({tag, documentDeletion}: {
  tag: TagHistoryFragment,
  documentDeletion: DocumentDeletion
}) => {
  const { netChange, docFields, type } = documentDeletion;

  if (type === 'lens') {
    const titleText = `${docFields?.tabTitle} (${docFields?.tabSubtitle})`;
    const maybeLink = (netChange === 'restored' && docFields?.slug)
      ? <TagsTooltip tagSlug={docFields?.slug} noPrefetch previewPostCount={0}>
          {/* TODO: link styling? */}
          <Link to={tagGetUrl(tag, { lens: docFields?.slug })}>{titleText}</Link>
        </TagsTooltip>
      : titleText;

    return <>
      lens "
      {maybeLink}
      "
    </>;
  }

  const titleText = docFields?.tabTitle;
  return <>{titleText}</>;
}

export const AllPostsPageTagDocDeletionItem = ({tag, documentDeletion}: {
  tag: TagHistoryFragment,
  documentDeletion: DocumentDeletion,
}) => {
  const actionText = documentDeletion.netChange;

  return <div className="mb-4 ml-2 rounded-l-[2px] rounded-r-none border-t border-r-0 border-b border-l border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] bg-panel-comment-node-even p-3">
    <span className="mr-3 text-[1.16rem] font-semibold text-normal type-content-numerals">
      <UsersName documentId={documentDeletion.userId ?? undefined} />
    </span>
    {" "}
    <MetaInfo>
      <FormatDate tooltip={false} format={"MMM Do YYYY z"} date={documentDeletion.createdAt}/>
      {` (${actionText} `}
      <DocumentTitle tag={tag} documentDeletion={documentDeletion} />
      {`)`}
    </MetaInfo>
  </div>;
}

export default AllPostsPageTagDocDeletionItem;


