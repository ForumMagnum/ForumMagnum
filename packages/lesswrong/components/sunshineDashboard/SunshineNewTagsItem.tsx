import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { userGetProfileUrl } from '../../lib/collections/users/helpers';
import { Link } from '../../lib/reactRouterWrapper'
import { useCurrentUser } from '../common/withUser';
import { useHover } from '../common/withHover'
import DoneIcon from '@/lib/vendor/@material-ui/icons/src/Done';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import withErrorBoundary from '../common/withErrorBoundary'
import SidebarActionMenu from "./SidebarActionMenu";
import TagSmallPostLink from "../tagging/TagSmallPostLink";
import SidebarAction from "./SidebarAction";
import { ContentItemBody } from "../contents/ContentItemBody";
import SunshineListItem from "./SunshineListItem";
import SidebarHoverOver from "./SidebarHoverOver";
import SidebarInfo from "./SidebarInfo";
import Loading from "../vulcan-core/Loading";
import ContentStyles from "../common/ContentStyles";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { gql } from "@/lib/generated/gql-codegen";

const TagRelFragmentMultiQuery = gql(`
  query multiTagRelSunshineNewTagsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {
    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagRelFragment
      }
      totalCount
    }
  }
`);

const SunshineTagFragmentUpdateMutation = gql(`
  mutation updateTagSunshineNewTagsItem($selector: SelectorInput!, $data: UpdateTagDataInput!) {
    updateTag(selector: $selector, data: $data) {
      data {
        ...SunshineTagFragment
      }
    }
  }
`);

const SunshineNewTagsItem = ({tag}: {
  tag: SunshineTagFragment,
}) => {
  const currentUser = useCurrentUser();
  const {eventHandlers, hover, anchorEl} = useHover();
  
  const [updateTag] = useMutation(SunshineTagFragmentUpdateMutation);

  const handleApprove = () => {
    if (!currentUser) return null
    void updateTag({
      variables: {
        selector: { _id: tag._id },
        data: {
          reviewedByUserId: currentUser._id,
          needsReview: false
        }
      }
    })
  }

  const handleDelete = () => {
    if (!currentUser) return null
    void updateTag({
      variables: {
        selector: { _id: tag._id },
        data: {
          reviewedByUserId: currentUser._id,
          needsReview: false,
          deleted: true
        }
      }
    })
  }
  const { data, loading } = useQuery(TagRelFragmentMultiQuery, {
    variables: {
      selector: { postsWithTag: { tagId: tag._id } },
      limit: 20,
      enableTotal: false,
    },
    skip: !(tag._id),
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.tagRels?.results;
  
  return (
    <span {...eventHandlers}>
      <SunshineListItem hover={hover}>
        <SidebarHoverOver hover={hover} anchorEl={anchorEl}>
          <ContentStyles contentType="comment" className="my-0">
            <Link to={tagGetUrl(tag)}>
              <b>{tag.name}</b>
            </Link>
            <ContentItemBody dangerouslySetInnerHTML={{__html: tag.description?.html || ""}} description={`tag ${tag._id}`}/>
          </ContentStyles>
          <div className="mt-3 mb-2 type-small-text text-grey-600">
            {tag.postCount} posts
          </div>
          {results && results.map(tagRel=><div key={tagRel._id} className="mb-1 type-body2 type-post text-grey-700">
            {tagRel.post && <TagSmallPostLink post={tagRel.post}/>}
          </div>)}
          {!results && loading && <Loading/>}
        </SidebarHoverOver>
        <Link to={tagGetUrl(tag)}>
          {tag.name}
        </Link>
        <div>
          <SidebarInfo>
            {tag.postCount}
          </SidebarInfo>
          <SidebarInfo>
            <Link to={userGetProfileUrl(tag.user)}>
              {tag.user && tag.user.displayName}
            </Link>
          </SidebarInfo>
        </div>
        { hover && <SidebarActionMenu>
          {/* to fully approve a user, they most have created a post or comment. Users that have only voted can only be snoozed */}
          <SidebarAction title="Approve" onClick={handleApprove}>
            <DoneIcon />
          </SidebarAction>
          <SidebarAction title="Delete" onClick={handleDelete}>
            <ClearIcon />
          </SidebarAction>
        </SidebarActionMenu>}
      </SunshineListItem>
    </span>
  )
}

export default registerComponent('SunshineNewTagsItem', SunshineNewTagsItem, {
  hocs: [withErrorBoundary]
});


