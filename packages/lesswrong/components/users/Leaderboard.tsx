"use client";

import React, { useState } from "react";
import { NetworkStatus } from "@apollo/client";
import { useQuery } from '@/lib/crud/useQuery';
import { defineStyles, useStyles } from "../hooks/useStyles";
import classNames from "classnames";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import LoadMore from "@/components/common/LoadMore";
import Loading from "@/components/vulcan-core/Loading";
import UsersName from "@/components/users/UsersName";
import UsersNameDisplay from "@/components/users/UsersNameDisplay";
import { gql } from "@/lib/generated/gql-codegen";
import { useQueryWithLoadMore } from "../hooks/useQueryWithLoadMore";

const TopKarmaUsersQuery = gql(`
  query TopKarmaUsers($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UsersMinimumInfo
      }
      totalCount
    }
  }
`);

const styles = defineStyles("Leaderboard", (theme: ThemeType) => ({
  // Simplified table styles
  table: {
    width: "100%",
    maxWidth: 600,
    margin: "0 auto",
    borderCollapse: "collapse",
    border: `1px solid ${theme.palette.grey[300]}`,
    "& th": {
      fontFamily: "var(--lw-font-sans)",
      padding: "12px",
      textAlign: "left",
      height: 44,
      boxSizing: 'border-box',
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
    },
    "& td": {
      padding: 12,
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
    },
    "& th:nth-child(1), & td:nth-child(1)": {
      width: "10%",
    },
    "& th:nth-child(2), & td:nth-child(2)": {
      width: "60%",
    },
    "& th:nth-child(3), & td:nth-child(3)": {
      width: "30%",
    },
  },
}));

const HEADER_ROW_CLASSES = "mt-6 mb-4 flex items-center justify-between";

type NetKarmaChangesResult = {
  NetKarmaChangesForAuthorsOverPeriod: { userId: string; netKarma: number }[];
};

type AirtableLeaderboardResult = {
  name: string;
  leaderboardAmount?: number;
};

// Query for the donor (Airtable) leaderboard
const DONOR_LEADERBOARD_QUERY = gql(`
  query AirtableLeaderboards {
    AirtableLeaderboards {
      name
      leaderboardAmount
    }
  }
`);

const LeaderboardTable = ({ headers, children }: { headers: string[], children: React.ReactNode }) => {
  const classes = useStyles(styles);
  return (
    <table className={classes.table}>
      <thead>
        <tr>
          {headers.map(header => (
            <th key={header}>{header}</th>
          ))}
        </tr>
      </thead>
      <tbody className="type-body2">{children}</tbody>
    </table>
  );
};

type KarmaEntry = {
  userId: string;
  netKarma: number;
};

const Leaderboard = () => {
  const [timeframe, setTimeframe] = useState<"allTime" | "30days">("allTime");

  // Query #1: Top Karma Users
  //  - We'll load 50 by default now.
  const topKarmaUsersInitialLimit = 50;

  const { data, loadMoreProps } = useQueryWithLoadMore(TopKarmaUsersQuery, {
    variables: {
      selector: { usersTopKarma: {} },
      limit: topKarmaUsersInitialLimit,
      enableTotal: true,
    },
    itemsPerPage: topKarmaUsersInitialLimit,
  });

  const topKarmaUsers = data?.users?.results ?? undefined;

  // Query #2: Karma changes in last 30 days (also load 50 by default)
  const { data: last30DaysData, fetchMore, networkStatus } =
    useQuery<NetKarmaChangesResult>(
      gql(`
        query getNetKarmaChangesForAuthorsOverPeriod($days: Int!, $limit: Int!) {
          NetKarmaChangesForAuthorsOverPeriod(days: $days, limit: $limit) {
            userId
            netKarma
          }
        }
      `),
      {
        variables: {
          days: 30,
          limit: 50,
        },
      }
    );

  // Query #3: Donor leaderboard (from Airtable) -- load 50 donors to match the user karma query's default.
  const { data: donorData, loading: donorLoading, error: donorError } =
    useQuery<{ AirtableLeaderboards: AirtableLeaderboardResult[] }>(
      DONOR_LEADERBOARD_QUERY
    );

  // We'll separate donors into those with a known numeric donation, and those over 5k with no exact data
  const donors = donorData?.AirtableLeaderboards || [];
  const donorsWithAmounts = donors.filter(
    (entry) => typeof entry.leaderboardAmount === "number"
  );
  const donorsOver5kUnknown = donors.filter(
    (entry) => typeof entry.leaderboardAmount !== "number"
  );

  const last30DaysResults =
    last30DaysData?.NetKarmaChangesForAuthorsOverPeriod ?? [];

  // Add type guard functions
  const isAllTimeEntry = (entry: UsersMinimumInfo | KarmaEntry): entry is UsersMinimumInfo => {
    return '_id' in entry;
  };

  return (
    <ErrorBoundary>
      <div className="mx-auto my-0 flex max-w-[1200px] flex-col px-2 py-[50px] max-sm:p-4 [&_a]:text-primary-main">
        <h1 className="text-left">Leaderboard</h1>
        <p className="-mt-4 mb-4 type-body1 text-grey-600">
          Here are our top users and donors to <a href="https://lightconeinfrastructure.com">Lightcone Infrastructure</a>, the organization maintaining LessWrong. Contribute to the site, or <a href="https://lightconeinfrastructure.com/donate">donate</a> to show up here! 
        </p>

        <div className="flex justify-between gap-1 max-lg:flex-col">
          {/* Karma Leaderboard Column */}
          <div className="flex-1">
            <div className={HEADER_ROW_CLASSES}>
              <h2 className="text-left">
                {timeframe === "allTime" ? "Top Karma Users (All Time)" : "Top Karma Gains (30 Days)"}
              </h2>
              <div className="mr-4 flex">
                {["allTime", "30days"].map((period) => (
                  <div
                    key={period}
                    className={classNames(
                      "flex cursor-pointer items-center rounded-[4px] border border-grey-300 px-4 py-2 hover:bg-grey-100",
                      timeframe === period && "font-bold",
                    )}
                    onClick={() => setTimeframe(period as "allTime" | "30days")}
                  >
                    {period === "allTime" ? "All Time" : "30 Days"}
                  </div>
                ))}
              </div>
            </div>

            <LeaderboardTable headers={["#", "User", "Karma"]}>
              {(timeframe === "allTime" ? topKarmaUsers : last30DaysResults)?.map((entry, i) => (
                <tr key={isAllTimeEntry(entry) ? entry._id : entry.userId}>
                  <td>{i + 1}</td>
                  <td>
                    {isAllTimeEntry(entry) 
                      ? <UsersNameDisplay user={entry} />
                      : <UsersName documentId={entry.userId} />
                    }
                  </td>
                  <td>
                    {(isAllTimeEntry(entry) ? entry.karma : entry.netKarma).toLocaleString()}
                  </td>
                </tr>
              ))}
            </LeaderboardTable>
            
            <LoadMore {...(timeframe === "allTime" ? loadMoreProps : {
              loading: networkStatus === NetworkStatus.fetchMore,
              loadMore: () => {
                void fetchMore({
                  variables: { limit: last30DaysResults.length + 50 },
                  updateQuery: (prev, { fetchMoreResult }) => fetchMoreResult ?? prev,
                });
              }
            })} />
          </div>

          {/* Donor Leaderboard Column */}
          <div className="flex-1">
            <div className={HEADER_ROW_CLASSES}>
              <h2 className="text-left">Donor Leaderboard</h2>
            </div>
            {donorLoading ? (
              <Loading />
            ) : donorError ? (
              <p>Error loading donor leaderboard.</p>
            ) : (
              <>
                {donorsWithAmounts.length > 0 && (
                  <LeaderboardTable headers={["#", "Name", "Amount"]}>
                    {donorsWithAmounts.map((entry, i) => (
                      <tr key={`${entry.name}-${i}`}>
                        <td>{i + 1}</td>
                        <td>{entry.name}</td>
                        <td>{entry.leaderboardAmount?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </LeaderboardTable>
                )}

                {donorsOver5kUnknown.length > 0 && (
                  <LeaderboardTable headers={["Others who have given at least $5k"]}>
                      {donorsOver5kUnknown.map((entry, i) => (
                        <tr key={`${entry.name}-over5k-${i}`}>
                          <td>{entry.name}</td>
                        </tr>
                      ))}
                  </LeaderboardTable>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default Leaderboard;
