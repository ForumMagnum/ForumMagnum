import React from 'react';
import { postGetLink, postGetLinkTarget, postGetAbsolutePageUrl } from '../../lib/collections/posts/helpers';
import { truncatise } from '@/lib/truncatise';
import { SMALL_TRUNCATION_CHAR_COUNT, splitOutStyleElements } from '@/lib/editor/ellipsize';
import { EmailPostAuthors } from './EmailPostAuthors';
import { EmailContentItemBody } from './EmailContentItemBody';
import { EmailFooterRecommendations } from './EmailFooterRecommendations';
import { EmailPostDate } from './EmailPostDate';
// import ContentStyles from '@/components/common/ContentStyles';
import type { PostsRevision } from "@/lib/generated/gql-codegen/graphql";
import { EmailContextType } from './emailContext';
import { PostsRevisionMultiQuery } from './queries';
import { emailUseQuery } from '../vulcan-lib/query';
import { EmailContentStyles } from './EmailContentStyles';

const getPodcastInfoElement = (podcastEpisode: Exclude<PostPodcastEpisode['podcastEpisode'], null>) => {
  const { podcast: { applePodcastLink, spotifyPodcastLink }, episodeLink, externalEpisodeId } = podcastEpisode;
  const episodeUrl = new URL(episodeLink);

  const [buzzsproutPodcastId] = episodeUrl.pathname.split('/').filter(pathSection => !!pathSection);
  const buzzsproutEpisodePath = `${buzzsproutPodcastId}/${externalEpisodeId}`;

  const directEpisodeUrl = new URL(episodeUrl.origin);
  directEpisodeUrl.pathname = buzzsproutEpisodePath;

  const buzzsproutLinkElement = <a href={directEpisodeUrl.toString()}>Buzzsprout</a>
  const spotifyLinkElement = spotifyPodcastLink ? <a href={spotifyPodcastLink}>Spotify</a> : undefined;
  const appleLinkElement = applePodcastLink ? <a href={applePodcastLink}>Apple Podcasts</a> : undefined;

  const externalDirectoryAvailability = !!spotifyLinkElement && !!appleLinkElement;

  return (
    <p>
      Listen to the podcast version of this post on {buzzsproutLinkElement}.
      {externalDirectoryAvailability ? <>  You can also find it on {spotifyLinkElement} and {appleLinkElement}.</> : <></>}
    </p>
  );
};

const getTruncatedHtml = (html: string) => {
  const { styles: styleElements, htmlWithoutStyles } = splitOutStyleElements(html);
  const styles = styleElements.join('');

  const truncatedByParagraphs = truncatise(htmlWithoutStyles, {
    TruncateLength: 2,
    TruncateBy: "paragraphs",
    Suffix: `...`,
  });

  const truncatedByHalfSmallCharCount = truncatise(htmlWithoutStyles, {
    TruncateLength: SMALL_TRUNCATION_CHAR_COUNT * 0.5,
    TruncateBy: "characters",
    Suffix: `...`,
  });

  const truncatedByOneAndHalfSmallCharCount = truncatise(htmlWithoutStyles, {
    TruncateLength: SMALL_TRUNCATION_CHAR_COUNT * 1.5,
    TruncateBy: "characters",
    Suffix: `...`,
  });

  if (
    truncatedByParagraphs.length >= truncatedByHalfSmallCharCount.length &&
    truncatedByParagraphs.length <= truncatedByOneAndHalfSmallCharCount.length
  ) {
    return `${truncatedByParagraphs}${styles}`;
  } else {
    return truncatise(htmlWithoutStyles, {
      TruncateLength: SMALL_TRUNCATION_CHAR_COUNT,
      TruncateBy: "characters",
      Suffix: `...${styles}`,
    });
  }
};

export async function PostsEmail({
  postIds,
  reason,
  hideRecommendations,
  emailContext,
}: {
  postIds: string[];
  reason?: string;
  hideRecommendations?: boolean;
  emailContext: EmailContextType,
}) {
  const { data } = await emailUseQuery(PostsRevisionMultiQuery, {
    variables: {
      selector: { default: { exactPostIds: postIds } },
      limit: 10,
      enableTotal: false,
    },
    emailContext,
  });

  const posts = data?.posts?.results;

  if (!posts || posts.length === 0) {
    return null;
  }

  // Reusable piece to render each post. We take a "truncated" boolean flag:
  const renderPost = ({ post, truncated }: { post: PostsRevision & { podcastEpisode: PostPodcastEpisode['podcastEpisode'] }; truncated: boolean; }) => {
    let eventLocation: string | React.JSX.Element = post.location ?? "";
    if (post.onlineEvent) {
      eventLocation = post.joinEventLink ? (
        <a href={post.joinEventLink} target="_blank" rel="noopener noreferrer">
          {post.joinEventLink}
        </a>
      ) : (
        "Online Event"
      );
    }
    const fullHtml: string = post.contents?.html || "";
    const postContentHtml = truncated ? getTruncatedHtml(fullHtml) : fullHtml;

    return (
      <React.Fragment key={post._id}>
        <div className="mb-[30px] text-center text-primary-main">
          <h1>
            <a href={postGetAbsolutePageUrl(post, emailContext.resolverContext.forumType)} className="font-header font-normal text-max-intensity no-underline">
              {post.title}
            </a>
          </h1>
          <hr className="mt-[50px] mb-[35px] h-0 w-[210px] border-t-0 border-b border-b-[#aaa]" />
          <div className="mb-2">
            <EmailPostAuthors emailContext={emailContext} post={post} />
          </div>
          <div className="mb-2">
            <EmailPostDate post={post} emailContext={emailContext} />
          </div>
          {post.isEvent && <div className="mb-2">{eventLocation}</div>}
          {post.contactInfo && (
            <div className="mb-2">Contact: {post.contactInfo}</div>
          )}
          {post.url && (
            <div className="mb-2">
              This is a linkpost for{" "}
              <a href={postGetLink(post)} target={postGetLinkTarget(post)}>
                {post.url}
              </a>
            </div>
          )}
        </div>

        {post.podcastEpisode && (
          <div className="italic [&_p]:mb-4">
            {getPodcastInfoElement(post.podcastEpisode)}
            <hr />
          </div>
        )}

        {post.contents && (
          <EmailContentStyles contentType="post" emailContext={emailContext}>
            <EmailContentItemBody
              className="post-body"
              dangerouslySetInnerHTML={{
                __html: postContentHtml,
              }}
            />
          </EmailContentStyles>
        )}

        <a href={postGetAbsolutePageUrl(post, emailContext.resolverContext.forumType)}>{truncated ? "Read full post" : "Discuss"}</a>
        <hr className="my-[30px]" />
      </React.Fragment>
    );
  };

  const single = posts.length === 1;
  const postElements = posts.map((post) => renderPost({ post, truncated: !single }));

  return (
    <>
      {postElements}
      {!hideRecommendations && (
        <>
          <EmailFooterRecommendations emailContext={emailContext} />
          <hr className="my-[30px]"/>
        </>
      )}
      {reason && `You are receiving this email because ${reason}.`}
    </>
  );
}
