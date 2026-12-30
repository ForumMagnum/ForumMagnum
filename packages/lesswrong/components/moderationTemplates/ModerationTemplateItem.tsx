import React, { useState } from 'react';
import classNames from 'classnames';
import { useLocation } from '../../lib/routeUtil';
import DeferRender from '../common/DeferRender';
import { ModerationTemplatesForm } from './ModerationTemplateForm';
import { ContentItemBody } from "../contents/ContentItemBody";
import MetaInfo from "../common/MetaInfo";
import BasicFormStyles from "../form-components/BasicFormStyles";
import Row from "../common/Row";

export const ModerationTemplateItem = ({template}: {
  template: ModerationTemplateFragment
}) => {
  const [edit, setEdit] = useState<boolean>(false)

  const {hash} = useLocation()
  
  return <DeferRender ssr={false}><div className={classNames(
    "my-4 bg-panel-default p-4 type-body2",
    hash === `#${template._id}` ? "border-2 border-grey-alpha/50" : "border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))]",
    template.deleted && "text-grey-500",
  )}>
    <Row>
      <h3>{template.name}{template.deleted && <> [Deleted]</>}</h3>
      <a onClick={() => setEdit(!edit)}><MetaInfo>Edit</MetaInfo></a>
    </Row>
    {edit 
      ? <BasicFormStyles>
          <ModerationTemplatesForm
            initialData={template}
            onSuccess={() => setEdit(false)}
            onCancel={() => setEdit(false)}
          />
        </BasicFormStyles>
      : <div>
          <ContentItemBody
            dangerouslySetInnerHTML={{__html: template.contents?.html ?? ''}}
          />
          <p>
            <MetaInfo>Position { template.order }</MetaInfo>
          </p>
        </div>
    }
  </div></DeferRender>
}

export default ModerationTemplateItem;


