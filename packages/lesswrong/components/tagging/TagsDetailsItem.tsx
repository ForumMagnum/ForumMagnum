import React, { useState } from 'react';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { Link, QueryLink } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser';
import { EditTagForm } from './EditTagPage';
import { useLocation } from '../../lib/routeUtil';
import classNames from 'classnames'
import LinkCard from "../common/LinkCard";
import TagPreviewDescription from "./TagPreviewDescription";
import TagSmallPostLink from "./TagSmallPostLink";
import Loading from "../vulcan-core/Loading";
import TagFlagItem from "./TagFlagItem";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const TagRelFragmentMultiQuery = gql(`
  query multiTagRelTagsDetailsItemQuery($selector: TagRelSelector, $limit: Int, $enableTotal: Boolean) {
    tagRels(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...TagRelFragment
      }
      totalCount
    }
  }
`);

const TagEditFragmentQuery = gql(`
  query TagsDetailsItem($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagEditFragment
      }
    }
  }
`);

const TagsDetailsItem = ({tag, showFlags = false, flagId, collapse = false}: {
  tag: TagFragment | TagWithFlagsFragment,
  showFlags?: boolean,
  flagId?: string,
  collapse?: boolean
}) => {
  const currentUser = useCurrentUser();
  const [editing, setEditing] = useState(false)
  const { query } = useLocation();

  const { data } = useQuery(TagEditFragmentQuery, {
    variables: { documentId: tag._id },
    skip: !editing,
  });
  const editableTag = data?.tag?.result;

  const { data: dataTagRels, loading } = useQuery(TagRelFragmentMultiQuery, {
    variables: {
      selector: { postsWithTag: { tagId: tag._id } },
      limit: 3,
      enableTotal: false,
    },
    skip: !(tag._id) || showFlags,
    notifyOnNetworkStatusChange: true,
  });

  const tagRels = dataTagRels?.tagRels?.results;

  const editTagForm = (
    editableTag
      ? <EditTagForm
        tag={editableTag}
        successCallback={() => setEditing(false)}
        cancelCallback={() => setEditing(false)}
      />
      : <Loading />
  );

  const linkCard = (
    <LinkCard to={tagGetUrl(tag, currentUser ? { flagId, edit: true } : undefined)}>
      {collapse
        ? (
        <div className="max-w-[270px] truncate text-[1.2rem]">
          <strong>{tag.name}</strong>
        </div>
      )
      : <TagPreviewDescription tag={tag} />}
    </LinkCard>
  );

  return <div className="flex flex-wrap justify-between border-b border-grey-alpha/10 bg-panel-default type-content-numerals">
    <div className={classNames(
      "max-w-[580px] pt-3 align-top max-sm:w-full max-sm:max-w-none",
      collapse ? "flex items-center gap-2 p-3" : "px-5 pb-2.5",
    )}>
      {editing ? editTagForm : linkCard}
      {currentUser && !collapse &&
        <div>
          <a onClick={() => setEditing(true)} className="mt-2.5 text-[1rem] text-grey-500">
            Edit
          </a>
        </div>
      }
    </div>
    {!showFlags && <div className={collapse ? "w-[630px] p-2" : "w-[410px] px-5 pt-5 pb-2.5 max-md:w-full max-md:pt-0"}>
      <div>
        <Link to={tagGetUrl(tag)} className="mb-2.5 block text-[1rem] text-grey-500">
          {tag.postCount} posts tagged <em>{tag.name}</em>
        </Link>
        {!tagRels && loading && <Loading />}
        {tagRels && tagRels.map(tagRel =>
          (tagRel.post && <TagSmallPostLink key={tagRel._id} post={tagRel.post} hideMeta wrap />)
        )}
      </div>
    </div>}
    {showFlags && <div className={collapse ? "w-[630px] p-2" : "w-[380px] px-5 pt-5 pb-2.5 max-md:pt-0"}>
      {(tag as TagWithFlagsFragment)?.tagFlags?.filter(tagFlag => !tagFlag.deleted).map(tagFlag => <span key={tagFlag._id}>
        <QueryLink query={query.focus === tagFlag?._id ? {} : { focus: tagFlag?._id }}>
          <TagFlagItem
            documentId={tagFlag._id}
            style={query.focus === tagFlag?._id ? "black" : "grey"}
          />
        </QueryLink>
      </span>)}
    </div>}
  </div>
}

export default TagsDetailsItem;


