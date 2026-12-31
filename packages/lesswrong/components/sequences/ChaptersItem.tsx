import React from 'react';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import ChapterTitle from "./ChapterTitle";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import PostsItem from "../posts/PostsItem";

const ChaptersItem = ({chapter}: {
  chapter: ChaptersFragment,
}) => {
  const html = chapter.contents?.html || ""

  return (
    <div>
      <div className="flex justify-between">
        {chapter.title && <ChapterTitle title={chapter.title} large/>}
      </div>
      {html && <ContentStyles contentType="post" className="mt-4 mb-6 ml-2.5">
        <ContentItemBody
          dangerouslySetInnerHTML={{__html: html}}
          description={`chapter ${chapter._id}`}
        />
      </ContentStyles>}
      <div className="px-2">
        <AnalyticsContext chapter={chapter._id} capturePostItemOnMount>
          {chapter.posts.map(post => {
            return <div key={chapter._id + post._id}>
              <PostsItem sequenceId={chapter.sequenceId ?? undefined} post={post} showReadCheckbox/>
            </div>
          })}
        </AnalyticsContext>
      </div>
    </div>
  )
}

export default ChaptersItem
