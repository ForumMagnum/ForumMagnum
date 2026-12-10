import React from 'react';
import { postGetAbsolutePageUrl } from '../../lib/collections/posts/helpers';
import { makeCloudinaryImageUrl } from '@/components/common/cloudinaryHelpers';
import { sequenceGetAbsolutePageUrl } from '../../lib/collections/sequences/helpers';
import { EmailContextType } from "./emailContext";

export const SequenceNewPostsEmail = ({sequence, posts, emailContext}: {
  sequence: DbSequence,
  posts: DbPost[],
  emailContext: EmailContextType,
}) => {
  const img = sequence.gridImageId || sequence.bannerImageId;
    const imgUrl = img ? makeCloudinaryImageUrl(img, {
      c: "fill",
      dpr: "auto",
      q: "auto",
      f: "auto",
      g: "auto:faces",
    }) : undefined;
  
  return <div className="mb-10 font-sans text-[16px] leading-[22px]">
    {imgUrl && <img src={imgUrl} className="mx-auto mt-0 mb-[25px] block max-h-[250px]" />}
    <p>
      The following posts have been added to <a href={sequenceGetAbsolutePageUrl(sequence, emailContext.resolverContext.forumType)}>{sequence.title}</a>:
    </p>
    <ul>
      {posts.map(post => {
        return <li key={post._id}>
          <a href={postGetAbsolutePageUrl(post, emailContext.resolverContext.forumType)}>{post.title}</a>
        </li>
      })}
    </ul>
  </div>
}

