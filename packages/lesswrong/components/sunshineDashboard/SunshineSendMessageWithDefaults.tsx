import React, {useCallback, useState} from 'react';
import { Menu } from '@/components/widgets/Menu';
import { Link } from "../../lib/reactRouterWrapper";
import EditIcon from "@/lib/vendor/@material-ui/icons/src/Edit";
import { useCurrentUser } from '../common/withUser';
import NewConversationButton, { TemplateQueryStrings } from '../messaging/NewConversationButton'
import { ContentItemBody } from "../contents/ContentItemBody";
import LWTooltip from "../common/LWTooltip";
import { MenuItem } from "../common/Menus";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { useCommentBodyClassName } from '@/components/common/ContentStyles';
import classNames from 'classnames';

const ModerationTemplateFragmentMultiQuery = gql(`
  query multiModerationTemplateSunshineSendMessageWithDefaultsQuery($selector: ModerationTemplateSelector, $limit: Int, $enableTotal: Boolean) {
    moderationTemplates(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...ModerationTemplateFragment
      }
      totalCount
    }
  }
`);

const MODERATION_TEMPLATES_URL = "/admin/moderationTemplates"

export const getTitle = (s: string|null) => s ? s.split("\\")[0] : ""

const SunshineSendMessageWithDefaults = ({user, embedConversation}: {
  user: SunshineUsersList|UsersMinimumInfo|null,
  embedConversation?: (conversationId: string, templateQueries: TemplateQueryStrings) => void,
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const currentUser = useCurrentUser()
  const [anchorEl, setAnchorEl] = useState<any>(null);

  const embedConversationAndClose = useCallback((conversationId: string, templateQueries: TemplateQueryStrings) => {
    embedConversation?.(conversationId, templateQueries);
    setAnchorEl(null);
  }, [embedConversation]);
  
  const { data } = useQuery(ModerationTemplateFragmentMultiQuery, {
    variables: {
      selector: { moderationTemplatesList: { collectionName: "Messages" } },
      limit: 50,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const defaultResponses = data?.moderationTemplates?.results;

  if (!(user && currentUser)) return null
  
  return (
    <div className="flex cursor-pointer items-center">
      <span
        className="mt-2 h-8 rounded-[2px] border border-grey-alpha/10 px-2 pt-1.5 pb-2 text-[1rem] break-keep text-grey-500 hover:bg-grey-200"
        onClick={(ev) => setAnchorEl(ev.currentTarget)}
      >
        New Message
      </span>
      <Menu
        onClick={() => setAnchorEl(null)}
        open={!!anchorEl}
        anchorEl={anchorEl}
      >
        <MenuItem value={0}>
          <NewConversationButton user={user} currentUser={currentUser} includeModerators embedConversation={embedConversationAndClose}>
            New Message
          </NewConversationButton>
        </MenuItem>
        {defaultResponses && defaultResponses.map((template, i) =>
          <div key={`template-${template._id}`}>
            <LWTooltip tooltip={false} placement="left" title={
              <div className={classNames(
                "max-w-[500px] bg-panel-default p-3 shadow-[0_0_10px_--alpha(var(--lw-color-grey-alpha)/50%)]",
                commentBodyClassName,
              )}>
                <ContentItemBody dangerouslySetInnerHTML={{__html:template.contents?.html || ""}}/>
              </div>}
            >
              <MenuItem>
                <NewConversationButton user={user} currentUser={currentUser} templateQueries={{templateId: template._id, displayName: user.displayName}} includeModerators embedConversation={embedConversationAndClose}>
                  {template.name}
                </NewConversationButton>
              </MenuItem>
            </LWTooltip>
          </div>)}
          <Link to={MODERATION_TEMPLATES_URL}>
            <MenuItem>
              <EditIcon className="w-5 py-2 pr-2 text-grey-400"/>
              <em>Edit Messages</em>
            </MenuItem>
          </Link>
        </Menu>

    </div>
  )
}

export default SunshineSendMessageWithDefaults;


