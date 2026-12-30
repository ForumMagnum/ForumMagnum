import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import Input from "@/lib/vendor/@material-ui/core/src/Input";
import { placeholderSetting } from '@/lib/instanceSettings';
import type { EditablePost } from '../../lib/collections/posts/helpers';
import type { TypedFieldApi } from '@/components/tanstack-form-components/BaseAppForm';
import { Typography } from "../common/Typography";

interface EditLinkpostUrlProps {
  field: TypedFieldApi<string | null | undefined>;
  post: EditablePost;
}

export const EditLinkpostUrl = ({ field, post }: EditLinkpostUrlProps) => {
  const { forumType } = useForumType();

  const { postCategory } = post;
  if (postCategory !== "linkpost") return null;

  const value = field.state.value;

  const onChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => field.handleChange(event.target.value);

  return (
    <div className="mx-0 mt-0 mb-4 box-border w-full bg-grey-100 p-3 text-[14px]">
      <Typography variant="body2" className="text-grey-1000">
        This is a linkpost for
      </Typography>
      <Input
        className="mt-2 rounded-none bg-page-active-area-background px-2 pt-2 pb-[5px] text-[14px] text-grey-1000"
        value={value || ""}
        onChange={onChange}
        placeholder={placeholderSetting.get(forumType)}
        disableUnderline
        fullWidth
      />
    </div>
  );
};

