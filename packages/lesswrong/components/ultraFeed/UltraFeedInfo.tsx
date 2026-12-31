import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import ContentStyles from '../common/ContentStyles';

const PARAGRAPH_CLASSES = "mb-3 text-[1.1rem] leading-[1.6] text-primary";

const UltraFeedInfo = () => {
  return (
    <ContentStyles contentType="ultraFeed">
      <div className="w-full rounded-[4px] border border-grey-300 bg-paper px-8 py-6 max-md:p-4">
        <p className={PARAGRAPH_CLASSES}>
          The <strong>For You</strong> feed is an attempt to present you with the content you would most like to see from across all of LessWrong. The content is personalized based on your viewing/voting/etc history and by default includes:
        </p>
        <ul>
          <li>Recent posts and comments</li>
          <li>Recent content from users you've followed/subscribed to</li>
          <li>Recommended from LessWrong's full archive of posts</li>
          <li>Feature content such as Annual Review winners</li>
          <li>Your bookmarks</li>
          <li>Quick takes</li>
        </ul>
        <p className={PARAGRAPH_CLASSES}>
          You can adjust the proportion of the content from each source in the settings.
          Note that within the feed, each comment is always a direct reply to the one above it.
          Read more in the <Link to="/posts/AJuZj4Zv9iyHHRFwX/lesswrong-feed-new-now-in-beta">announcement post!</Link>
        </p>
        </div>
    </ContentStyles>
  );
};

export default UltraFeedInfo;
