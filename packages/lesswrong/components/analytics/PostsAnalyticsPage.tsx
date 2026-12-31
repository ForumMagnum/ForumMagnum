"use client";
import React from "react";
import { useLocation } from "../../lib/routeUtil";
import { useCurrentUser } from "../common/withUser";
import { canUserEditPostMetadata, postGetPageUrl } from "../../lib/collections/posts/helpers";
import { userIsAdminOrMod } from "../../lib/vulcan-users/permissions";
import { Table } from "@/components/widgets/Table"
import { TableBody } from "@/components/widgets/TableBody"
import { TableRow } from "@/components/widgets/TableRow"
import { TableCell } from "@/components/widgets/TableCell"
import { useMultiPostAnalytics } from "../hooks/useAnalytics";
import { Link } from "../../lib/reactRouterWrapper";
import AnalyticsGraph from "./AnalyticsGraph";
import classNames from "classnames";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import SingleColumnSection from "../common/SingleColumnSection";
import CenteredLoginForm from "../users/CenteredLoginForm";
import { Typography } from "../common/Typography";
import LWTooltip from "../common/LWTooltip";
import { maybeDate } from "@/lib/utils/dateUtils";

const PostsPageQuery = gql(`
  query PostsAnalyticsPage($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsPage
      }
    }
  }
`);

function formatBounceRate(denominator?: number, numerator?: number) {
  if (!denominator || numerator === undefined || numerator === null) return null
  return `${((1 - (numerator / denominator)) * 100).toFixed(1)}%`
}

function readableReadingTime (seconds?: number) {
  if (!seconds) return null
  const minutes = Math.floor(seconds / 60)
  const secondsRemainder = Math.round(seconds % 60)
  const secondsPart = `${secondsRemainder} s`
  if (minutes > 0) return `${minutes} m ${secondsRemainder ? secondsPart : ''}`
  return secondsPart
}

const PLACEHOLDER_CLASSES = "h-2.5 max-w-full animate-[profile-image-loader_1.8s_infinite] rounded-sm bg-placeholder-gradient bg-size-[300%_100%]";

const PostsAnalyticsPage = () => {
  const { query } = useLocation();

  const { error, data } = useQuery(PostsPageQuery, {
    variables: { documentId: query.postId },
    skip: !query.postId,
  });
  const post = data?.post?.result;
  const currentUser = useCurrentUser();

  const { data: postAnalytics } = useMultiPostAnalytics({
    postIds: [query.postId],
  });
  const overallStats = postAnalytics?.posts?.[0];
  if (!query.postId) {
    return null;
  }

  if (error) {
    return (
      <SingleColumnSection className="font-sans max-md:pt-6 max-sm:px-2">
        {error.message}
      </SingleColumnSection>
    );
  }

  if (!currentUser) {
    return <CenteredLoginForm
      message={<p className="font-sans max-md:pt-6 max-sm:px-2">You don't have permission to view this page. Would you like to log in?</p>}
    />;
  }

  if (post && !canUserEditPostMetadata(currentUser, post) && !userIsAdminOrMod(currentUser)) {
    return (
      <SingleColumnSection className="font-sans max-md:pt-6 max-sm:px-2">
        You don't have permission to view this page.
      </SingleColumnSection>
    );
  }

  const statPlaceholder = (
    <div className={classNames(PLACEHOLDER_CLASSES, "w-[60px]")} />
  );

  return (
    <>
      <SingleColumnSection className="font-sans max-md:pt-6 max-sm:px-2">
        <Typography variant="display2" className="mb-6 ml-3.5 flex min-h-10 items-center text-[32px] font-bold text-grey-1000 max-md:mt-2">
          {post
            ? <Link to={postGetPageUrl(post)}>{post.title}</Link>
            : <div className={classNames(PLACEHOLDER_CLASSES, "flex w-[500px] items-center")} />
          }
        </Typography>
        <Typography variant="display2" className="mt-2 mr-0 mb-2 ml-3.5 text-[20px] text-grey-1000">
          Overall stats
        </Typography>
        <div className="w-full overflow-hidden pr-9 max-sm:pr-[30px]">
          <Table className="mb-10 ml-3.5">
            <TableBody>
              <TableRow>
                <TableCell>Views</TableCell>
                <TableCell>
                  {overallStats ? overallStats.views : statPlaceholder}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <LWTooltip title="Unique views 30s or longer">Reads</LWTooltip>
                </TableCell>
                <TableCell>
                  {overallStats ? overallStats.reads : statPlaceholder}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Karma</TableCell>
                <TableCell>
                  {overallStats ? overallStats.karma : statPlaceholder}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Comments</TableCell>
                <TableCell>
                  {overallStats ? overallStats.comments : statPlaceholder}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <LWTooltip title="Percentage of unique views less than 30s">
                    Bounce Rate
                  </LWTooltip>
                </TableCell>
                <TableCell>
                  {overallStats
                    ? formatBounceRate(overallStats.uniqueViews, overallStats.reads)
                    : statPlaceholder
                  }
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>
                  <LWTooltip title="Note: includes time spent reading and writing comments">
                    Mean reading time
                  </LWTooltip>
                </TableCell>
                <TableCell>
                  {overallStats
                    ? readableReadingTime(overallStats.meanReadingTime)
                    : statPlaceholder
                  }
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <AnalyticsGraph
          postIds={post ? [post._id] : []}
          disclaimerEarliestDate={maybeDate(post?.postedAt ?? undefined)}
        />
      </SingleColumnSection>
    </>
  );
};

export default PostsAnalyticsPage;
