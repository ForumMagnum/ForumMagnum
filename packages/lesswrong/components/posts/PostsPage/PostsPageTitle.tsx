import React from 'react'
import { Link } from '../../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../../lib/collections/posts/helpers';
import { isFriendlyUI } from '../../../themes/forumTheme';
import classNames from 'classnames';
import { Typography } from "../../common/Typography";
import ForumIcon from "../../common/ForumIcon";
import LWTooltip from "../../common/LWTooltip";

export const POSTS_PAGE_TITLE_CLASSES = "mt-0 mb-0 ml-0 text-[3.75rem] leading-[1.1] text-balance text-primary type-content-numerals max-md:text-[3.5rem] max-sm:text-[2.5rem]";

const PostsPageTitle = ({post, className}: {
  post: PostsDetails|PostsList,
  className?: string
}) => {
  const sourcePostRelations = ('sourcePostRelations' in post) ? post.sourcePostRelations : null;
  const parentPost = sourcePostRelations?.filter(rel => !!rel.sourcePost)?.[0]?.sourcePost;
  const showLinkIcon = post.url && isFriendlyUI();
  const showDialogueIcon = post.collabEditorDialogue && isFriendlyUI();

  const words = post.title.trim().split(/\s+/);
  const mostOfTitle = words.slice(0, -1).join(" ");
  const lastWordOfTitle = words[words.length - 1];

  return (
    <div>
      {post.question && !parentPost && <Typography variant="title">
        <Link to="/questions" className="block text-grey-600">
          [ Question ]
        </Link>
      </Typography>}
      {post.question && parentPost && <Typography variant="title">
        <Link to={postGetPageUrl(parentPost)} className="block text-grey-600">
          [ Parent Question — {parentPost.title} ]
        </Link>
      </Typography>}
      <Typography variant="display3" className={classNames(POSTS_PAGE_TITLE_CLASSES, "font-header", className)}>
        <Link to={postGetPageUrl(post)} className="hover:opacity-100">
          {post.draft && <span className="text-grey-500">[Draft] </span>}
          {mostOfTitle}{mostOfTitle && " "}
          <span className="inline-block">
            {lastWordOfTitle}
            {showLinkIcon &&
              <LWTooltip title="Link post">
                <ForumIcon className="ml-3.5 text-[0.8em] text-grey-500" icon="BoldLink" />
              </LWTooltip>
            }
            {showDialogueIcon &&
              <LWTooltip title="Dialogue">
                <ForumIcon className="ml-3.5 translate-y-[5px] text-[1em] text-grey-500" icon="ChatBubbleLeftRight" />
              </LWTooltip>
            }
          </span>
        </Link>
      </Typography>
    </div>
  )
}

export default PostsPageTitle;

