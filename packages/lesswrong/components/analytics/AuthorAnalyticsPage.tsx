import React, { useEffect, useState } from "react";
import { useCurrentUser } from "../common/withUser";
import { userIsAdminOrMod } from "../../lib/vulcan-users/permissions";
import { getUserFromResults } from "../users/UsersProfile";
import { useMultiPostAnalytics } from "../hooks/useAnalytics";
import classNames from "classnames";
import qs from "qs";
import isEmpty from "lodash/isEmpty";
import range from "lodash/range";
import AnalyticsGraph from "./AnalyticsGraph";
import { capitalize } from "../../lib/vulcan-lib/utils";
import { useLocation, useNavigate } from "../../lib/routeUtil";
import SingleColumnSection from "../common/SingleColumnSection";
import { Typography } from "../common/Typography";
import LoadMore from "../common/LoadMore";
import ForumIcon from "../common/ForumIcon";
import LWTooltip from "../common/LWTooltip";
import AnalyticsPostItem from "./AnalyticsPostItem";
import AnalyticsPostItemSkeleton from "./AnalyticsPostItemSkeleton";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const UsersMinimumInfoMultiQuery = gql(`
  query multiUserAuthorAnalyticsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UsersMinimumInfo
      }
      totalCount
    }
  }
`);

const ROOT_CLASSES = classNames(
  "w-[800px]! max-w-full! font-sans",
  // Add the top padding back in for mobile
  "max-md:pt-[50px]",
);

const SECTION_CLASSES = "mb-6 bg-grey-0 p-6 font-sans max-sm:px-2 max-sm:py-4";

const SORT_ARROW_CLASSES = "ml-0.5 text-grey-600 [--icon-size:14px] max-sm:ml-0";

const AuthorAnalyticsPage = ({slug}: {
  slug: string
}) => {
  const { query, location } = useLocation();
  const navigate = useNavigate();
  const currentUser = useCurrentUser();

  const { data: userData } = useQuery(UsersMinimumInfoMultiQuery, {
    variables: {
      selector: { usersProfile: { slug } },
      limit: 10,
      enableTotal: false,
    },
    fetchPolicy: "cache-and-network",
    notifyOnNetworkStatusChange: true,
  });

  const results = userData?.users?.results;
  const user = getUserFromResults(results);

  const { sortBy, sortDesc: sortDescRaw } = query;
  const sortDesc = sortDescRaw === "true" ? true : sortDescRaw === "false" ? false : undefined;

  const [restoreScrollPos, setRestoreScrollPos] = useState(-1);

  useEffect(() => {
    if (restoreScrollPos === -1) return;

    window.scrollTo({top: restoreScrollPos})
    setRestoreScrollPos(-1);
  }, [restoreScrollPos])

  const onClickHeader = (headerField: string) => {
    let newSortBy: string | undefined = sortBy;
    let newSortDesc: boolean | undefined = sortDesc;

    if (headerField === sortBy) {
      if (sortDesc === true) {
        newSortDesc = false;
      } else if (sortDesc === false) {
        newSortBy = undefined;
        newSortDesc = undefined;
      }
    } else {
      newSortBy = headerField;
      newSortDesc = true;
    }

    const currentQuery = isEmpty(query)
      ? {}
      : Object.keys(query)
          .filter((key) => key !== "sortBy" && key !== "sortDesc")
          .reduce((obj, key) => {
            obj[key] = query[key];
            return obj;
          }, {} as Record<string, string>);
    const newQuery = {
      ...currentQuery,
      ...(newSortBy !== undefined && { sortBy: newSortBy }),
      ...(newSortDesc !== undefined && { sortDesc: newSortDesc }),
    };
    navigate({ ...location, search: `?${qs.stringify(newQuery)}` });
    setRestoreScrollPos(window.scrollY)
  };

  const initialLimit = 10;
  const itemsPerPage = 20;

  const {
    data,
    loading: analyticsLoading,
    loadMoreProps,
  } = useMultiPostAnalytics({
    userId: user?._id,
    sortBy,
    desc: sortDesc,
    initialLimit,
    itemsPerPage,
  });

  // Give the posts their own state so the list doesn't disappear when
  // clicking "load more" or updating other data
  const [posts, setPosts] = useState(data?.posts ?? []);
  const [totalCount, setTotalCount] = useState(loadMoreProps.totalCount);

  useEffect(() => {
    if (data?.posts) {
      setPosts(data.posts);
    }
  }, [data, posts, loadMoreProps]);

  useEffect(() => {
    setTotalCount((current) => Math.max(current, loadMoreProps.totalCount));
  }, [loadMoreProps.totalCount]);

  // Manually reset the post list if we navigate to a different user's stats
  useEffect(() => {
    setPosts([]);
    setTotalCount(0);
  }, [slug]);
  const isCurrentUser = currentUser?.slug === slug
  if (!currentUser || (!isCurrentUser && !userIsAdminOrMod(currentUser))) {
    return (
      <SingleColumnSection className={ROOT_CLASSES}>
        You don't have permission to view this page.
      </SingleColumnSection>
    );
  }

  const getUserHeading = (uppercase: boolean) => {
    const format = uppercase ? capitalize : (s: string) => s;
    if (isCurrentUser) {
      return format("your");
    }
    return user ? `${user.displayName}'s` : format("user");
  }

  const renderHeaderCell = (headerField: string, label: string) => (
    <div onClick={() => onClickHeader(headerField)} className="flex justify-center">
      <div className="ml-3.5 flex cursor-pointer items-center max-sm:ml-0">
        {label}
        <ForumIcon
          className={classNames(
            SORT_ARROW_CLASSES,
            sortDesc ? "scale-y-100" : "-scale-y-100",
            // Set opacity: 0 rather than display: none to avoid layout shift. On mobile,
            // accept some layout shift in return for having more space
            sortBy !== headerField && "opacity-0 max-sm:hidden",
          )}
          icon="NarrowArrowDown"
        />
      </div>
    </div>
  );

  const placeholderCount = posts.length
    ? Math.min(itemsPerPage, totalCount - posts.length)
    : initialLimit;

  /*
    ea-forum-look-here This needs to be converted into a route generateMetadata
    const title = `Stats for ${user?.displayName ?? slug}`;
    <HeadTags title={title} />
  */
  return (
    <>
      <SingleColumnSection className={ROOT_CLASSES}>
        <div className="mx-9 my-6 max-sm:ml-3.5">
          <Typography variant="headline" className="font-sans text-[32px] font-bold text-grey-1000">
            {getUserHeading(true)} post stats
          </Typography>
        </div>
        <div className={SECTION_CLASSES}>
          <AnalyticsGraph userId={user?._id} />
        </div>
        <div className={classNames(SECTION_CLASSES, "max-sm:mr-3.5")}>
          <div className="ml-3.5 text-[18px] font-semibold text-grey-1000">All {getUserHeading(false)} posts</div>
          <div className="ml-3.5 grid grid-cols-[60%_10%_10%_10%_10%] items-center py-3 pr-1 pl-0 text-[13px] font-medium text-grey-600 max-md:grid-cols-[50%_12.5%_12.5%_12.5%_12.5%] max-sm:grid-cols-[45%_13.75%_13.75%_13.75%_13.75%] max-sm:text-[11px]">
            <div onClick={() => onClickHeader("postedAt")} className="flex justify-start">
              <div className="flex cursor-pointer items-center">
                Date
                <ForumIcon
                  className={classNames(
                    SORT_ARROW_CLASSES,
                    sortDesc ? "scale-y-100" : "-scale-y-100",
                    sortBy !== "postedAt" && "opacity-0 max-sm:hidden",
                  )}
                  icon="NarrowArrowDown"
                />
              </div>
            </div>
            {renderHeaderCell("views", "Views")}
            <LWTooltip title="Unique views 30s or longer" placement="top">{renderHeaderCell("reads", "Reads")}</LWTooltip>
            {renderHeaderCell("baseScore", "Karma")}
            {renderHeaderCell("commentCount", "Comments")}
          </div>
          {posts.map((post) => (
            <AnalyticsPostItem
              key={post._id}
              post={post}
              className="ml-3.5"
            />
          ))}
          {analyticsLoading &&
            range(0, placeholderCount).map((i) => (
              <AnalyticsPostItemSkeleton key={i} className="ml-3.5" />
            ))
          }
          <LoadMore className="mt-2.5 ml-7" {...loadMoreProps} hideLoading />
        </div>
      </SingleColumnSection>
    </>
  );
};

export default AuthorAnalyticsPage;
