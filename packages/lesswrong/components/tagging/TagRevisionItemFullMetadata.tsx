import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { isFriendlyUI } from '../../themes/forumTheme';
import FormatDate from "../common/FormatDate";
import UsersName from "../users/UsersName";
import ChangeMetricsDisplay from "./ChangeMetricsDisplay";
import SmallSideVote from "../votes/SmallSideVote";
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("TagRevisionItemFullMetadata", (theme: ThemeType) => ({
  root: {
},
  tagName: {
    // same as RecentDiscussionThread-title
    marginTop: 0,
    marginBottom: 8,
    display: "block",
    fontSize: "1.75rem",
  },
  metadata: {
    color: theme.palette.grey[800],
    marginRight: 8,
    fontSize: "1.1rem",
  },
  metadataText: {
  },
  username: {
    color: theme.palette.text.normal,
  },
  changeMetrics: {
  },
}));

const TagRevisionItemFullMetadata = ({tag, revision}: {
  tag: TagBasicInfo,
  revision: RevisionMetadataWithChangeMetrics,
}) => {
  const classes = useStyles(styles);
  const tagUrl = tagGetUrl(tag);

  return <div className={classes.root}>
    <div className={classNames("type-display2 type-post", classes.tagName)}>
      <Link to={tagUrl}>
        {tag.name}
      </Link>
    </div>
    <div className={classNames("type-content-numerals", classes.metadata)}>
      <span className={classes.metadataText}>
        Edited by
        {" "}
        <span className={classNames("type-content-numerals", classes.username)}>
          <UsersName documentId={revision.userId ?? undefined}/>
        </span>
        {" "}
        <ChangeMetricsDisplay
          changeMetrics={revision.changeMetrics}
          showCharacters={isFriendlyUI()}
          className={classes.changeMetrics}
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


