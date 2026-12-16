import { viewerProfile } from "@/server/reading/viewerDirectory";
import { getContextFromReqAndRes } from "@/server/vulcan-lib/apollo-server/context";
import { markdownClasses, markdownResponse, renderReactToMarkdown } from "@/server/markdownApi/markdownResponse";
import { MarkdownDate } from "@/server/markdownComponents/MarkdownDate";
import { MarkdownNode } from "@/server/markdownComponents/MarkdownNode";
import { MarkdownPostsList } from "@/server/markdownComponents/MarkdownPostsList";
import { MarkdownUserLink } from "@/server/markdownComponents/MarkdownUserLink";
import { NextRequest } from "next/server";
import { viewerPosts } from "@/server/reading/viewerPosts";
import { viewerProfileComments } from "@/server/reading/viewerComments";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { getPostsListLimit } from "../../postsListUtils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!slug) {
    return new Response("No user slug provided", { status: 400 });
  }

  const resolverContext = await getContextFromReqAndRes({ req });
  const postsLimit = Math.min(getPostsListLimit(req), 20);
  const user = await viewerProfile(slug, resolverContext);
  if (!user) {
    const markdown = await renderReactToMarkdown(
      <div>
        <div className={markdownClasses.title}>User Not Found</div>
        <div>No user found with slug: {slug}</div>
      </div>,
      resolverContext.forumType
    );
    return new Response(markdown, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const bioMarkdown = user.bio?.trim() ?? "";
  const [topPosts, recentPosts, recentComments] = await Promise.all([
    viewerPosts({userPosts: {userId: user._id, sortedBy: "top", excludeEvents: true}}, 3, resolverContext),
    viewerPosts({userPosts: {userId: user._id, sortedBy: "new", excludeEvents: true}}, postsLimit, resolverContext),
    viewerProfileComments(user._id, resolverContext),
  ]);

  return await markdownResponse(
    <div>
      <div className={markdownClasses.title}>User: {user.displayName}</div>
      <div>
        Profile URL (HTML): <a href={`/users/${user.slug}`}>{`/users/${user.slug}`}</a>
      </div>
      <div>
        Profile URL (Markdown): <a href={`/api/user/${user.slug}`}>{`/api/user/${user.slug}`}</a>
      </div>
      <ul>
        {user.karma != null && <li>Karma: {user.karma}</li>}
        {user.afKarma != null ? <li>Alignment Forum karma: {user.afKarma}</li> : null}
        <li>Posts: {user.postCount ?? 0}</li>
        <li>Comments: {user.commentCount ?? 0}</li>
        {user.createdAt ? <li>Member since: <MarkdownDate date={user.createdAt} /></li> : null}
      </ul>
      <h2>Bio</h2>
      {bioMarkdown ? (
        <MarkdownNode markdown={bioMarkdown} />
      ) : (
        <div><em>No bio.</em></div>
      )}
      {topPosts.length > 0 ? (
        <>
          <h2>Top Posts</h2>
          <MarkdownPostsList posts={topPosts} includeExcerpt={false} />
        </>
      ) : null}
      {recentPosts.length > 0 ? (
        <>
          <h2>Recent Posts</h2>
          <MarkdownPostsList posts={recentPosts} includeExcerpt={false} />
        </>
      ) : null}
      {recentComments.length > 0 ? (
        <>
          <h2>Recent Comments</h2>
          <div>
            {recentComments.map((comment) => {
              const {post, tag, tagCommentType} = comment;
              const postId = post?._id;
              const permalink = commentGetPageUrlFromIds({
                postId, postSlug: post?.slug, tagSlug: tag?.slug, tagCommentType, commentId: comment._id,
              });
              return (
                <div key={comment._id}>
                  <h3>
                    {comment.retracted && "[Retracted] "}Comment
                    {comment.user ? <> by <MarkdownUserLink user={comment.user} /></> : ""}
                    {" "}on{" "}
                    {post
                      ? <a href={`/api/post/${post._id}`}>{post.title}</a>
                      : tag && <a href={`/api/tag/${tag.slug}`}>{tag.name}</a>}
                  </h3>
                  <ul>
                    <li><MarkdownDate date={comment.postedAt} /></li>
                    {comment.karma !== null && <li>Karma: {comment.karma}</li>}
                    {comment.voteCount !== undefined && comment.voteCount !== null ? <li>Total votes: {comment.voteCount}</li> : null}
                    {postId ? (
                      <li>
                        Comment URL (Markdown):{" "}
                        <a href={`/api/post/${postId}/comments/${comment._id}`}>{`/api/post/${postId}/comments/${comment._id}`}</a>
                      </li>
                    ) : null}
                    <li>
                      Comment URL (HTML):{" "}
                      <a href={permalink}>{permalink}</a>
                    </li>
                  </ul>
                  <MarkdownNode markdown={comment.body ?? "_[No comment body available]_"} indentLevel={1} />
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </div>,
    resolverContext.forumType
  );
}
