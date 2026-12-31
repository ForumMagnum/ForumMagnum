import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { isFriendlyUI } from '../../themes/forumTheme';
import FormatDate from "../common/FormatDate";
import UsersName from "../users/UsersName";
import ChangeMetricsDisplay from "./ChangeMetricsDisplay";
import SmallSideVote from "../votes/SmallSideVote";

const TagRevisionItemFullMetadata = ({tag, revision}: {
  tag: TagBasicInfo,
  revision: RevisionMetadataWithChangeMetrics,
}) => {
  const tagUrl = tagGetUrl(tag);

  return <div>
    <div className={classNames(
      "type-display2 mb-2 block type-post text-[1.75rem]",
      // same as RecentDiscussionThread-title
      "mt-0",
    )}>
      <Link to={tagUrl}>
        {tag.name}
      </Link>
    </div>
    <div className="mr-2 text-[1.1rem] text-grey-800 type-content-numerals">
      <span>
        Edited by
        {" "}
        <span className="text-normal type-content-numerals">
          <UsersName documentId={revision.userId ?? undefined}/>
        </span>
        {" "}
        <ChangeMetricsDisplay
          changeMetrics={revision.changeMetrics}
          showCharacters={isFriendlyUI()}
        />
        {!isFriendlyUI() &&
          <>
            {" "}
            <FormatDate
              tooltip={false}
              format={"MMM Do YYYY z"}
              date={revision.editedAt}
            />
            {" "}
          </>
        }
        {" "}
      </span>
      <SmallSideVote
        document={revision}
        collectionName="Revisions"
      />
      {" "}
      {revision.commitMessage}
    </div>
  </div>;
}

export default TagRevisionItemFullMetadata;


