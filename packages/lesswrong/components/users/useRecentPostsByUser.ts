import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const RecentPostsByUserQuery = gql(`
  query RecentPostsByUser($userId: String!, $limit: Int!) {
    posts(selector: { userPosts: { userId: $userId, sortedBy: "new" } }, limit: $limit) {
      results {
        ...SmallPostLink
      }
    }
  }
`);

export function useRecentPostsByUser({ userId, limit, skip }: {
  userId: string,
  limit: number,
  skip?: boolean,
}) {
  const { data, loading } = useQuery(RecentPostsByUserQuery, {
    variables: { userId, limit },
    skip,
    notifyOnNetworkStatusChange: true,
  });
  return { posts: data?.posts?.results, loading };
}
