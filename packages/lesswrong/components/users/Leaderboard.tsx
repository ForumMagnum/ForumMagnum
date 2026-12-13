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
import { breakpoints } from "@/lib/breakpoints";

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
  pageContainer: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "24px 8px",
    display: "flex",
    flexDirection: "column",
    [breakpoints.down("xs")]: {
      padding: 16,
    },
    fontFamily: theme.palette.fonts.sansSerifStack,
    "& a": {
      color: theme.palette.primary.main,
    }
  },
  // Combined typography styles for headers
  header: {
    fontFamily: theme.palette.fonts.sansSerifStack,
    textAlign: "left",
    margin: 0,
  },
  subTitle: {
    ...theme.typography.body1,
    color: theme.palette.grey[600],
    marginBottom: 16,
    marginTop: 8,
  },
  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 12,
    minHeight: 36,
    flexWrap: "wrap",
    gap: 12,
  },
  toggleGroup: {
    display: "flex",
    gap: 4,
    flexShrink: 0,
  },
  toggleButton: {
    ...theme.typography.body2,
    whiteSpace: "nowrap",
    color: theme.palette.text.normal,
    background: "transparent",
    padding: "8px 12px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    border: `1px solid ${theme.palette.grey[300]}`,
    borderRadius: 4,
    "&:hover": {
      backgroundColor: theme.palette.grey[100],
    },
  },
  activeToggle: {
    backgroundColor: theme.palette.panelBackground.default,
    borderColor: theme.palette.grey[500],
    fontWeight: 600,
  },
  columnsContainer: {
    display: "flex",
    gap: 24,
    justifyContent: "space-between",
    [breakpoints.down("md")]: {
      flexDirection: "column",
    },
  },
  column: {
    flex: 1,
    minWidth: 0,
    [breakpoints.down("md")]: {
      width: "100%",
      maxWidth: 600,
      margin: "0 auto",
    },
  },
  // Simplified table styles
  table: {
    width: "100%",
    maxWidth: 600,
    margin: "0 auto",
    borderCollapse: "collapse",
    backgroundColor: theme.palette.panelBackground.default,
    fontVariantNumeric: "tabular-nums",
    overflowWrap: "anywhere",
    border: `1px solid ${theme.palette.grey[300]}`,
    "& th": {
      fontFamily: theme.palette.fonts.sansSerifStack,
      padding: "12px",
      textAlign: "left",
      height: 44,
      boxSizing: 'border-box',
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
    },
    "& td": {
      ...theme.typography.body2,
      padding: 12,
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
    },
    "& th:nth-child(1), & td:nth-child(1)": {
      width: "10%",
      whiteSpace: "nowrap",
    },
    "& th:nth-child(2), & td:nth-child(2)": {
      width: "60%",
    },
    "& th:nth-child(3), & td:nth-child(3)": {
      width: "30%",
      whiteSpace: "nowrap",
      textAlign: "right",
    },
  },
}));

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
      {children}
    </table>
  );
};

type KarmaEntry = {
  userId: string;
  netKarma: number;
};

const Leaderboard = () => {
  const classes = useStyles(styles);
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
      <div className={classes.pageContainer}>
        <h1 className={classes.header}>Leaderboard</h1>
        <p className={classes.subTitle}>
          Here are our top users and donors to <a href="https://lightconeinfrastructure.com">Lightcone Infrastructure</a>, the organization maintaining LessWrong. Contribute to the site, or <a href="https://lightconeinfrastructure.com/donate">donate</a> to show up here! 
        </p>

        <div className={classes.columnsContainer}>
          {/* Karma Leaderboard Column */}
          <div className={classes.column}>
            <div className={classes.headerRow}>
              <h2 className={classes.header}>
                {timeframe === "allTime" ? "Top Karma Users" : "Top Karma Gains"}
              </h2>
              <div className={classes.toggleGroup}>
                {["allTime", "30days"].map((period) => (
                  <button
                    type="button"
                    aria-pressed={timeframe === period}
                    key={period}
                    className={classNames(classes.toggleButton, {
                      [classes.activeToggle]: timeframe === period,
                    })}
                    onClick={() => setTimeframe(period as "allTime" | "30days")}
                  >
                    {period === "allTime" ? "All Time" : "30 Days"}
                  </button>
                ))}
              </div>
            </div>

            <LeaderboardTable headers={["#", "User", "Karma"]}>
              <tbody>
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
              </tbody>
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
          <div className={classes.column}>
            <div className={classes.headerRow}>
              <h2 className={classes.header}>Donor Leaderboard</h2>
            </div>
            {donorLoading ? (
              <Loading />
            ) : donorError ? (
              <p>Error loading donor leaderboard.</p>
            ) : (
              <>
                {donorsWithAmounts.length > 0 && (
                  <LeaderboardTable headers={["#", "Name", "Amount"]}>
                    <tbody>
                      {donorsWithAmounts.map((entry, i) => (
                        <tr key={`${entry.name}-${i}`}>
                          <td>{i + 1}</td>
                          <td>{entry.name}</td>
                          <td>{entry.leaderboardAmount?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </LeaderboardTable>
                )}

                {donorsOver5kUnknown.length > 0 && (
                  <LeaderboardTable headers={["Others who have given at least $5k"]}>
                    <tbody>
                        {donorsOver5kUnknown.map((entry, i) => (
                          <tr key={`${entry.name}-over5k-${i}`}>
                            <td>{entry.name}</td>
                          </tr>
                        ))}
                    </tbody>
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
