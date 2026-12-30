import React, {useState} from 'react';
import TagHistory from '@/lib/vendor/@material-ui/icons/src/History';
import type { ChangeMetrics } from '../../server/collections/revisions/collection';
import { tagGetUrl, tagGetDiscussionUrl, tagGetHistoryUrl } from '../../lib/collections/tags/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { ExpandedDate } from '../common/FormatDate';
import moment from 'moment';
import AllPostsPageTagDocDeletionItem, { DocumentDeletion } from './AllPostsPageTagDocDeletionItem';
import ChangeMetricsDisplay from "./ChangeMetricsDisplay";
import PostsItemComments from "../posts/PostsItemComments";
import AllPostsPageTagRevisionItem from "./AllPostsPageTagRevisionItem";
import { CommentByIdSuspense } from "../comments/CommentById";
import LWTooltip from "../common/LWTooltip";
import PostsItem2MetaInfo from "../posts/PostsItem2MetaInfo";
import UsersName from "../users/UsersName";
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import Loading from '../vulcan-core/Loading';
import AnimatedExpansion from '../common/AnimatedExpansion';
import classNames from 'classnames';

const SUBHEADING_CLASSES = "mb-2 ml-2 inline-block text-[1.17rem] text-grey-800";

const SingleLineTagUpdates = ({tag, revisionIds, commentCount, commentIds, users, changeMetrics, documentDeletions, lastRevisedAt, collapsedClassName}: {
  tag: TagHistoryFragment,
  revisionIds: string[],
  commentCount?: number,
  commentIds?: string[],
  users?: UsersMinimumInfo[],
  changeMetrics: ChangeMetrics,
  documentDeletions?: DocumentDeletion[] | null,
  lastRevisedAt?: Date
  collapsedClassName?: string,
}) => {
  const [expanded,setExpanded] = useState(false);
  documentDeletions ??= [];

  const content = <div className={classNames(
    "mb-1 rounded-sm border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] bg-panel-default",
    !expanded && collapsedClassName,
  )}>
    <div className="flex cursor-pointer items-center px-2" onClick={_ev => setExpanded(!expanded)}>

      <div className="flex grow cursor-pointer items-center p-1 text-[17px] type-small-caps" >
        <Link to={tagGetUrl(tag)}>{tag.name}</Link>
      </div>

      {/* Show lastRevised date with tooltip*/}
      {lastRevisedAt
        ? <LWTooltip placement="right" title={<ExpandedDate date={lastRevisedAt}/>} >
            <PostsItem2MetaInfo className="w-[38px] cursor-pointer text-[1rem] font-[300] text-slightly-intense2 max-sm:w-auto"> {moment(new Date(lastRevisedAt)).fromNow()} </PostsItem2MetaInfo>
          </LWTooltip>
        : null
      }
      
      {users && users?.length > 0 && <div className="mr-4 max-w-[310px] truncate text-right max-sm:max-w-40">
        <PostsItem2MetaInfo>
          <UsersName user={users[0]}/>
          {users.length > 1 && users.slice(1).map(user =>
            <span key={user._id}>, <UsersName user={user}/></span>
          )}
        </PostsItem2MetaInfo>
      </div>}

      {(changeMetrics.added>0 || changeMetrics.removed>0) && <div className="cursor-pointer">
        <ChangeMetricsDisplay changeMetrics={changeMetrics}/>
      </div>}
      {!!commentCount && commentCount>0 && <Link to={tagGetDiscussionUrl(tag)} className="-mt-[5px] mr-0 mb-0 ml-[11px]">
        <PostsItemComments
          small={true}
          commentCount={commentCount}
          unreadComments={false}
          newPromotedComments={false}
        />
      </Link>}
    </div>
    
    {expanded && <div className="mt-2">
      {revisionIds.length>0 && 
        <Link
          to={tagGetHistoryUrl(tag)}
          className="-mt-2 mr-0 mb-2 ml-2 flex items-center text-[1rem] text-dim40"
        >
          <TagHistory className="h-5"  />
          <span>History</span>
        </Link>}
      
      {revisionIds.length>0 && <Link to={`revisions/w/${tag.slug}`} className={SUBHEADING_CLASSES}>
        Edits
      </Link>}
      {revisionIds.map(revId => <div key={revId}>
        <AllPostsPageTagRevisionItem
          tag={tag}
          documentId={tag._id}
          revisionId={revId}
        />
      </div>)}

      {documentDeletions.length > 0 && <div className={SUBHEADING_CLASSES}>
        Deletions/Restorations
      </div>}
      {documentDeletions.length > 0 && documentDeletions.map(documentDeletion => <div key={documentDeletion.documentId}>
        <AllPostsPageTagDocDeletionItem
          tag={tag}
          documentDeletion={documentDeletion}
        />
      </div>)}
      
      {commentIds && commentIds.length>0 && <Link to={tagGetDiscussionUrl(tag)} className={SUBHEADING_CLASSES}>
        Comment Threads
      </Link>}
      {commentIds && commentIds.length>0 && <SuspenseWrapper
        name="SingleLineTagUpdates_comments"
        fallback={<Loading/>}
      >
        {commentIds.map(commentId =>
          <CommentByIdSuspense
            key={commentId}
            commentId={commentId}
            nestingLevel={2}
            isChild={true}
            treeOptions={{
              tag,
            }}
            loadChildren={true}
          />
        )}
      </SuspenseWrapper>}
    </div>}
  </div>;

  return <AnimatedExpansion expanded={expanded}>{content}</AnimatedExpansion>;
}

export default SingleLineTagUpdates
