import React, { useState } from 'react';
import classNames from 'classnames';
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import { Link } from '../../lib/reactRouterWrapper';
import UsersName from "../users/UsersName";
import ContentStyles from "../common/ContentStyles";
import SequencesSmallPostLink from "./SequencesSmallPostLink";
import ContentItemTruncated from "../common/ContentItemTruncated";
import LWTooltip from "../common/LWTooltip";
import ChapterTitle from "./ChapterTitle";
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from "@/lib/generated/gql-codegen";
import Loading from '../vulcan-core/Loading';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const GET_SEQUENCE_STATS = gql(`
  query GetSequenceStats($sequenceId: String!) {
    getSequenceStats(sequenceId: $sequenceId) {
      totalWordCount
      totalReadTime
    }
  }
`);

const styles = defineStyles('LargeSequencesItem', (theme: ThemeType) => ({
  title: {
    marginTop: 0,
    marginBottom: 2,
    color: theme.palette.grey[900],
    display: "block",
    textShadow: `0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}, 0 0 25px ${theme.palette.panelBackground.default}`,
    '&:hover': {
      opacity: 1,
      color: theme.palette.grey[600],
    }
  },
}));

export const LargeSequencesItem = ({sequence, showAuthor=false, showChapters=false}: {
  sequence: SequencesPageWithChaptersFragment,
  showAuthor?: boolean,
  showChapters?: boolean,
}) => {
  const classes = useStyles(styles);
  const [expanded, setExpanded] = useState<boolean>(false)

  const { data, loading: statsLoading } = useQuery(GET_SEQUENCE_STATS, {
    variables: { sequenceId: sequence._id },
    fetchPolicy: 'cache-first',
  });

  const totalWordCount = data?.getSequenceStats?.totalWordCount ?? 0;
  const totalReadTime = data?.getSequenceStats?.totalReadTime ?? 0;

  const highlight = sequence.contents?.htmlHighlight || ""

  return <div className="relative my-10 w-full overflow-hidden bg-panel-default" id={sequence._id}>

    <div className="flex max-sm:flex-col">
      <div className="flex max-h-[600px] w-[45%] flex-col justify-center max-sm:w-full max-sm:justify-start">
        <Link className="hover:opacity-100" to={`/s/${sequence._id}`}>
          <div className={classNames(
            "absolute top-0 left-0 h-[125px] w-[45%] opacity-85 max-sm:w-full",
            // Overlay a white-to-transparent gradient over the image
            "after:absolute after:top-0 after:left-0 after:h-full after:w-full after:bg-[linear-gradient(to_top,var(--lw-background-color-panel-default)_0%,var(--lw-background-color-panel-translucent4)_50%,transparent_100%)]",
          )}>
            <img className="h-[125px] w-full object-cover"
              src={`https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_fill,dpr_2.0,g_custom,h_96,q_auto,w_292/v1/${
                sequence.gridImageId || "sequences/vnyzzznenju0hzdv6pqb.jpg"
              }`}
              />
          </div>
        </Link>
        <div className="relative mt-[90px] mb-[30px] max-w-[600px] p-4 max-sm:mt-[60px] max-sm:mb-0">
          <div className="mb-3">
            <Link
              to={`/s/${sequence._id}`}
              className={classNames("type-display0 type-post type-small-caps", classes.title)}
            >
              {sequence.title}
            </Link>
          { showAuthor && sequence.user &&
            <div className="type-body2 type-post text-dim italic">
              by <UsersName user={sequence.user} />
            </div>}
          </div>
          {(highlight.length > 0) && <ContentStyles
            contentType="postHighlight"
            className="mb-3 text-body2"
          >
            <ContentItemTruncated
              maxLengthWords={100}
              graceWords={20}
              rawWordCount={sequence.contents?.wordCount || 0}
              expanded={expanded}
              getTruncatedSuffix={() => null}
              dangerouslySetInnerHTML={{__html: highlight}}
              description={`sequence ${sequence._id}`}
            />
          </ContentStyles>}
          {statsLoading ? <Loading/> : <LWTooltip title={<div> ({totalWordCount.toLocaleString("en-US")} words)</div>}>
            <div className="text-[1rem] text-grey-500 type-content-numerals">{totalReadTime} min read</div>
          </LWTooltip>}
        </div>
      </div>
      <div className="w-[55%] py-5 pr-5 pl-10 max-sm:w-full max-sm:pt-0 max-sm:pl-4">
        {sequence.chapters.flatMap(({posts, title}, index) =>
          <React.Fragment key={index}>
            {title && <ChapterTitle title={title}/>}
            {posts.map(post => (
              <SequencesSmallPostLink
                key={sequence._id + post._id}
                post={post}
                sequenceId={sequence._id}
              />
            ))}
          </React.Fragment>
        )}
      </div>
    </div>
  </div>
}

export default LargeSequencesItem;

