import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import classNames from 'classnames';
import { useCurrentUser } from "../common/withUser";
import { useTracking } from "../../lib/analyticsEvents";
import { requestFeedbackKarmaLevelSetting } from '@/lib/instanceSettings.ts';
import { postGetRejectionReviewUrl, shouldPublishGoToRejectionReview, type EditablePost, type PostSubmitMeta } from '@/lib/collections/posts/helpers.ts';
import type { TypedFormApi } from '@/components/tanstack-form-components/BaseAppForm.tsx';
import LWTooltip from "../common/LWTooltip";
import { useRapidPostingConfirmation } from './useRapidPostingConfirmation';
import { useNavigate } from '@/lib/routeUtil';
import { useRequestPostFeedback } from '@/components/hooks/useSupportChat';

const FORM_BUTTON_CLASSES = "PostSubmit-formButton ml-[5px] pb-1 font-sans text-[16px] font-medium hover:bg-panel-darken05";
const SECONDARY_BUTTON_CLASSES = "PostSubmit-secondaryButton text-dim40";

export type PostSubmitProps = {
  formApi: TypedFormApi<EditablePost, PostSubmitMeta>,
  disabled: boolean;
  submitLabel?: string,
  cancelLabel?: string,
  saveDraftLabel?: string,
  feedbackLabel?: string,
  claudeButton?: React.ReactNode,
  cancelCallback?: (document: EditablePost) => void,
}

export const PostSubmit = ({
  formApi,
  disabled,
  submitLabel = "Submit",
  cancelLabel = "Cancel",
  saveDraftLabel = "Save as draft",
  feedbackLabel = "Request Feedback",
  claudeButton,
  cancelCallback,
}: PostSubmitProps) => {
  const { isLW, forumType } = useForumType();
  const currentUser = useCurrentUser();
  const { captureEvent } = useTracking();
  const navigate = useNavigate();
  const requestPostFeedback = useRequestPostFeedback();
  if (!currentUser) throw Error("must be logged in to post");
  const document = formApi.state.values;
  const { confirmRapidPosting, isCheckingRapidPosting } = useRapidPostingConfirmation();
  const buttonsDisabled = disabled || isCheckingRapidPosting;

  const submitWithConfirmation = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (confirm('Warning!  This will publish your dialogue and make it visible to other users.') && await confirmRapidPosting(formApi.state.values)) {
      formApi.setFieldValue('draft', false);
      await formApi.handleSubmit();
    }
  };

  const submitWithoutConfirmation = async (e: React.MouseEvent) =>  {
    e.preventDefault();
    if (!await confirmRapidPosting(formApi.state.values)) {
      return;
    }
    formApi.setFieldValue('draft', false);
    await formApi.handleSubmit();
  };

  const requireConfirmation = isLW && !!document.debate;

  const goToRejectionReview = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(postGetRejectionReviewUrl(document._id));
  };

  const isRejected = shouldPublishGoToRejectionReview(currentUser, document);
  const onSubmitClick = isRejected
    ? goToRejectionReview
    : (requireConfirmation ? submitWithConfirmation : submitWithoutConfirmation);
  const requestFeedbackKarmaLevel = requestFeedbackKarmaLevelSetting.get(forumType)
  const showFeedbackButton = requestFeedbackKarmaLevel !== null && currentUser.karma >= requestFeedbackKarmaLevel;
  const feedbackTitle = `Request feedback from our editor.  If you don't see a notification pop up next to the Intercom icon in a few seconds, try opening Intercom and check the "Messages" panel to see if there's a new conversation there.`

  return (
    <React.Fragment>
      {!!cancelCallback &&
        <div>
          <Button
            className={classNames(
              SECONDARY_BUTTON_CLASSES,
              "form-cancel PostSubmit-formButton ml-[5px]! pb-1 font-sans text-[16px] font-medium hover:bg-panel-darken05",
            )}
            onClick={(e) => {
              e.preventDefault();
              cancelCallback(document)
            }}
          >
            {cancelLabel}
          </Button>
        </div>
      }
      <div className="PostSubmit-submitButtons ml-auto">
        <Button
          type={isRejected ? "button" : "submit"}
          onClick={onSubmitClick}
          disabled={!isRejected && buttonsDisabled}
          className={classNames(
            FORM_BUTTON_CLASSES,
            "primary-form-submit-button PostSubmit-submitButton text-secondary-main",
          )}
        >
          {isRejected ? "Request Review" : submitLabel}
        </Button>
        {(showFeedbackButton || claudeButton) && (
          <div className="PostSubmit-feedbackRow flex w-full items-center gap-1">
            {showFeedbackButton && (
              <LWTooltip title={feedbackTitle}>
                <Button type="submit"
                  className={classNames(FORM_BUTTON_CLASSES, SECONDARY_BUTTON_CLASSES)}
                  disabled={buttonsDisabled}
                  onClick={async () => {
                    captureEvent("feedbackRequestButtonClicked")
                    if (!!document.title) {
                      await formApi.handleSubmit({
                        successCallback: (createdPost: PostsEditMutationFragment) => {
                          requestPostFeedback(createdPost);
                        },
                        // The redirect here is both undesirable and might interfere with Intercom displaying the message prompt
                        skipRedirect: true,
                      });
                    }
                  }}
                >
                  {feedbackLabel}
                </Button>
              </LWTooltip>
            )}
            {claudeButton}
          </div>
        )}
        <Button type="submit"
          className={classNames(FORM_BUTTON_CLASSES, SECONDARY_BUTTON_CLASSES)}
          onClick={async () => {
            formApi.setFieldValue('draft', true);
            await formApi.handleSubmit();
          }}
          disabled={buttonsDisabled}
        >
          {saveDraftLabel}
        </Button>
      </div>
    </React.Fragment>
  );
}
