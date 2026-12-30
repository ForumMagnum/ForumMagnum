"use client";

import React, { useState } from "react";
import classNames from "classnames";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import { useQuery } from "@/lib/crud/useQuery";
import { useCurrentUser } from "@/components/common/withUser";
import SingleColumnSection from "@/components/common/SingleColumnSection";
import SectionTitle from "@/components/common/SectionTitle";
import Loading from "@/components/vulcan-core/Loading";
import ContentStyles from "@/components/common/ContentStyles";
import { ContentItemBody } from "@/components/contents/ContentItemBody";
import Checkbox from "@/lib/vendor/@material-ui/core/src/Checkbox";
import { Link } from "@/lib/reactRouterWrapper";
import { useLocation } from "@/lib/routeUtil";
import { postGetPageUrl } from "@/lib/collections/posts/helpers";
import { commentGetPageUrlFromIds } from "@/lib/collections/comments/helpers";
import { conversationGetPageUrl } from "@/lib/collections/conversations/helpers";
import uniqBy from "lodash/uniqBy";
import { APPEAL_REASONS, type AppealReason, type CommonMisunderstanding } from "@/lib/collections/rejectionAppeals/appealReasons";

const RejectionReviewQuery = gql(`
  query RejectionAppealPageQuery($postId: String, $commentId: String) {
    rejectionReview(postId: $postId, commentId: $commentId) {
      post {
        _id
        slug
        title
        rejectedReason
      }
      comment {
        _id
        rejectedReason
        post {
          _id
          slug
          title
        }
      }
      appeal {
        ...RejectionAppealsUserInfo
      }
      reasonIds
      unavailableReason
    }
  }
`);

const CreateRejectionAppealMutation = gql(`
  mutation createRejectionAppealRejectionAppealPage($data: CreateRejectionAppealDataInput!) {
    createRejectionAppeal(data: $data) {
      data {
        ...RejectionAppealsUserInfo
      }
    }
  }
`);

const BUTTON_CLASSES = "inline-block cursor-pointer rounded-[4px] border-none px-5 py-[9px] text-[14px] font-medium transition-[opacity,background-color] duration-100";
const PRIMARY_BUTTON_CLASSES = "ml-auto bg-primary-main text-always-white hover:opacity-90 disabled:cursor-default disabled:opacity-50";
const END_STATE_HEADING_CLASSES = "mt-0 mb-2.5 text-[18px] font-semibold";
const SUMMARY_LABEL_CLASSES = "mt-2.5 mb-0.5 text-[13px] text-dim";

type ContentType = "post" | "comment";
type AppealStatus = "open" | "approved" | "denied";

const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  open: "Under review",
  approved: "Content approved",
  denied: "Rejection upheld",
};

interface AppealedItem {
  contentType: ContentType;
  contentTitle: string;
  contentUrl: string;
  rejectedReason: string | null;
}

const AppealedContentHeader = ({ item }: { item: AppealedItem }) => {
  return <>
    <div className="mb-3.5">
      <div className="mb-0.5 text-[13px] text-dim">Your content:</div>
      {item.contentTitle && <Link className="font-serif text-[22px] leading-[1.3] text-normal hover:text-primary-main" to={item.contentUrl}>{item.contentTitle}</Link>}
    </div>
    {item.rejectedReason && <div className="rounded-[4px] border border-grey-alpha/10 bg-grey-alpha/4 px-4 py-3.5">
      <div className="mb-1 text-[13px] text-dim">Our message to you:</div>
      <ContentStyles contentType="comment" className="[&_ol]:pl-5 [&_p]:last:mb-0 [&_ul]:pl-5">
        <ContentItemBody dangerouslySetInnerHTML={{ __html: item.rejectedReason }} />
      </ContentStyles>
    </div>}
  </>;
};

const IntroSection = ({ contentType }: { contentType: ContentType }) => {
  return <div>
    <p className="mt-0 mb-4 text-[17px] leading-[1.55]">
      Thank you for attempting to contribute to LessWrong. We're sorry your {contentType} was rejected. We know
      that's frustrating, especially when you've put real work into something.
    </p>
    <p className="mt-0 mb-4 leading-[1.6]">
      As moderators of LessWrong, we face difficult tradeoffs in encouraging new submissions, maintaining quality
      standards, and preserving LessWrong's unique and special norms for research and discussion. We very much want
      to approve good new content!
    </p>
    <p className="mt-0 mb-4 leading-[1.6]">
      A rejection of your content is not necessarily a harsh criticism of your work. LessWrong is a very particular
      place with specific communication norms. Also a number of our rules for first submissions are about reducing
      the time required for moderators to vet content so we can process new submissions quickly rather than about
      the content necessarily being bad.
    </p>
    <p className="mt-0 mb-4 leading-[1.6]">
      Overall, users who have been regular readers on the site for a while are much more likely to have their content
      approved compared to those only discovering LessWrong recently and seeking to post immediately. It takes time to
      understand LessWrong and often the best response to a rejection is to spend more time reading on the site.
    </p>
    <p className="my-0 leading-[1.6] text-dim">
      A rejection isn't a ban, and we usually allow for several attempts to submit content before disallowing
      additional tries. If you'd rather not request a review, you're welcome to take the feedback on board and submit something
      new later.
    </p>
  </div>;
};

const Step = ({ number, title, children }: { number: number, title: string, children: React.ReactNode }) => {
  return <div className="mt-7 border-t border-grey-alpha/10 pt-7">
    <div className="mb-3.5 flex items-center gap-3.5">
      <span className="flex h-8 flex-[0_0_32px] items-center justify-center rounded-[16px] bg-primary-translucent font-semibold text-primary-dark" aria-hidden="true">{number}</span>
      <h2 className="m-0 text-[19px] leading-[1.3] font-semibold">{title}</h2>
    </div>
    <div className="ml-[46px] max-sm:ml-0">{children}</div>
  </div>;
};

function getReadingLinkSeparator(index: number, count: number): string {
  if (index === 0) return "";
  if (index === count - 1) return count > 2 ? ", and " : " and ";
  return ", ";
}

const RereadMessageStep = ({ number, item, reasons }: { number: number, item: AppealedItem, reasons: AppealReason[] }) => {
  const readingLinks = [
    { title: "New User's Guide", url: "/posts/LbbrnRvc9QwjJeics/new-user-s-guide-to-lesswrong" },
    ...uniqBy(reasons.flatMap(reason => reason.policyLink ? [reason.policyLink] : []), policyLink => policyLink.url),
  ];
  return <Step number={number} title="Reread our message">
    <p className="mt-0 mb-4 leading-[1.6]">
      Our rejections are often nuanced. Please confirm your understanding of the rejection reason before requesting a
      review. Before requesting a review, please read the{" "}
      {readingLinks.map((readingLink, index) => <React.Fragment key={readingLink.url}>
        {getReadingLinkSeparator(index, readingLinks.length)}
        <Link className="text-link-color" to={readingLink.url}>{readingLink.title}</Link>
      </React.Fragment>)}.
    </p>
    <AppealedContentHeader item={item} />
  </Step>;
};

const MisunderstandingsStep = ({ number, misunderstandings, acknowledged, onToggle }: {
  number: number,
  misunderstandings: CommonMisunderstanding[],
  acknowledged: boolean,
  onToggle: () => void,
}) => {
  return <Step number={number} title="Check the common misunderstandings">
    <p className="mt-0 mb-4 leading-[1.6]">
      The following are common misunderstandings that cause users to request reviews of valid rejections. Please
      read these over carefully and confirm that these are <em>not</em> the basis of your request.
    </p>
    <div className="mb-4 flex flex-col gap-2.5">
      {misunderstandings.map(misunderstanding => <div key={misunderstanding.summary} className="rounded-[6px] border border-grey-alpha/10 px-4 py-3.5 leading-[1.6]">
        <strong>{misunderstanding.summary}</strong> {misunderstanding.detail}
      </div>)}
    </div>
    <label className="flex cursor-pointer items-start gap-1.5 leading-[1.5] font-semibold">
      <Checkbox className="mx-1 mt-px p-0" checked={acknowledged} onChange={onToggle} disableRipple />
      <span>I've read these, and they aren't the basis of my request.</span>
    </label>
  </Step>;
};

const ClarificationNote = () => {
  return <p className="mt-5 mb-0 text-[13px] leading-[1.6] text-dim">
    We apologize that we generally cannot reply to requests for further clarification about why a rejection was made
    due to the volume of submissions and review requests. We attempt to make the rejection reasons comprehensive. Feel
    free to leave a specific question or two and we <em>might</em> get back to you. As above, reading more of LessWrong
    content is the best way to understand site requirements.
  </p>;
};

const ViewConversationButton = ({ conversationId }: { conversationId: string }) => {
  return <Link
    className={classNames(BUTTON_CLASSES, PRIMARY_BUTTON_CLASSES, "type-comment")}
    to={conversationGetPageUrl({ _id: conversationId })}
  >
    View conversation
  </Link>;
};

const SubmittedState = ({ item, reasons, explanation, conversationId }: {
  item: AppealedItem,
  reasons: AppealReason[],
  explanation: string,
  conversationId: string | null,
}) => {
  return <div className="px-0 pt-4 pb-1 text-center">
    <h2 className={END_STATE_HEADING_CLASSES}>Your review request has been submitted</h2>
    <p className="mt-0 mb-5 leading-[1.6]">
      Your request has been filed. Moderators make a best effort attempt to review messages quickly. If the decision
      is reconsidered, we will notify you.
    </p>
    {conversationId && <ViewConversationButton conversationId={conversationId} />}
    <div className="mt-7 rounded-[4px] border border-grey-alpha/10 bg-grey-alpha/4 px-4 py-3.5 text-left">
      <div className="mb-2.5 font-semibold">What you sent</div>
      <div>{item.contentType === "post" ? `Post: ${item.contentTitle}` : item.contentTitle}</div>
      {reasons.length > 0 && <>
        <div className={SUMMARY_LABEL_CLASSES}>Reason</div>
        <div>{reasons.map(reason => reason.label).join(", ")}</div>
      </>}
      <div className={SUMMARY_LABEL_CLASSES}>Your explanation</div>
      <div className="leading-[1.5] whitespace-pre-wrap">{explanation}</div>
    </div>
  </div>;
};

const AlreadyAppealedState = ({ appeal }: { appeal: RejectionAppealsUserInfo }) => {
  return <div className="px-0 pt-4 pb-1 text-center">
    <h2 className={END_STATE_HEADING_CLASSES}>You've already requested a review of this rejection</h2>
    <p className="mt-0 mb-5 leading-[1.6]">
      {appeal.status && <>Status: {APPEAL_STATUS_LABELS[appeal.status]}</>}
      {appeal.status === "open" && <>
        <br />
        Moderators make a best effort attempt to review messages quickly. If the decision is reconsidered, we will
        notify you.
      </>}
    </p>
    {appeal.conversationId && <ViewConversationButton conversationId={appeal.conversationId} />}
  </div>;
};

const NotAppealableState = ({ reason }: { reason?: string | null }) => {
  return <div className="px-0 pt-4 pb-1 text-center">
    <p className="mt-0 mb-5 leading-[1.6]">
      {reason ?? "We couldn't find a rejected post or comment to review from this link. Please reply in your conversation with us."}
    </p>
  </div>;
};

const RejectionAppealPage = () => {
  const currentUser = useCurrentUser();
  const { query } = useLocation();
  const [acknowledgedMisunderstandings, setAcknowledgedMisunderstandings] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [error, setError] = useState<string | null>(null);

  const postId = query.postId || null;
  const commentId = query.commentId || null;

  const { data, loading, error: queryError } = useQuery(RejectionReviewQuery, {
    variables: { postId, commentId },
    errorPolicy: "all",
    skip: !currentUser || (!postId && !commentId),
  });
  const [createAppeal, { loading: submitting, data: submission }] = useMutation(CreateRejectionAppealMutation);

  if (!currentUser) {
    return <SingleColumnSection>Please log in to request a rejection review.</SingleColumnSection>;
  }
  if (loading && !data) {
    return <Loading />;
  }

  const review = data?.rejectionReview;
  const document = review?.post ?? review?.comment;
  const post = review?.post ?? review?.comment?.post;
  const item: AppealedItem | null = document ? {
    contentType: postId ? "post" : "comment",
    contentTitle: postId ? (post?.title ?? "") : (post ? `Comment on ${post.title}` : "Comment"),
    contentUrl: postId
      ? (post ? postGetPageUrl(post) : "")
      : commentGetPageUrlFromIds({ postId: post?._id, postSlug: post?.slug, commentId }),
    rejectedReason: document.rejectedReason,
  } : null;
  const reasons = APPEAL_REASONS.filter(reason => review?.reasonIds.includes(reason.id));
  const submittedAppeal = submission?.createRejectionAppeal?.data;
  const misunderstandings = uniqBy(reasons.flatMap(reason => reason.commonMisunderstandings), misunderstanding => misunderstanding.summary);
  const canSubmit = !!explanation.trim() && !submitting;

  const submit = async () => {
    if (!item) return;
    setError(null);
    try {
      await createAppeal({
        variables: { data: {
          postId,
          commentId,
          acknowledgedMisunderstandings: misunderstandings.length > 0 && acknowledgedMisunderstandings,
          explanation,
        } },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong submitting your request. Please try again.");
    }
  };

  const renderCardContents = () => {
    if (submittedAppeal && item) {
      return <SubmittedState
        item={item}
        reasons={reasons}
        explanation={explanation}
        conversationId={submittedAppeal.conversationId}
      />;
    }
    if (!item) {
      return <NotAppealableState reason={queryError?.message} />;
    }
    if (review?.appeal) {
      return <AlreadyAppealedState appeal={review.appeal} />;
    }
    if (review?.unavailableReason) {
      return <NotAppealableState reason={review.unavailableReason} />;
    }
    const hasMisunderstandings = misunderstandings.length > 0;
    return <>
      <IntroSection contentType={item.contentType} />
      <RereadMessageStep number={1} item={item} reasons={reasons} />
      {hasMisunderstandings && <MisunderstandingsStep
        number={2}
        misunderstandings={misunderstandings}
        acknowledged={acknowledgedMisunderstandings}
        onToggle={() => setAcknowledgedMisunderstandings(!acknowledgedMisunderstandings)}
      />}
      <Step number={hasMisunderstandings ? 3 : 2} title="Explain why you think it was a mistake">
        <label htmlFor="rejection-review-explanation" className="mt-0 mb-3 block">
          In your own words, tell us why you think the rejection was a mistake.
        </label>
        <textarea
          id="rejection-review-explanation"
          className="box-border block min-h-[200px] w-full resize-y rounded-[4px] border border-grey-alpha/20 bg-panel-default px-3 py-2.5 type-body2 leading-[1.5] text-normal outline-none focus:border-primary-main focus:shadow-[0_0_0_2px_var(--lw-background-color-primary-translucent)]"
          value={explanation}
          onChange={e => setExplanation(e.target.value)}
        />
        {error && <div className="mt-3 text-error-main">{error}</div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <span className="flex-[1_1_240px] text-[14px] leading-[1.5] text-dim">
            Moderators make a best effort attempt to review messages quickly. If the decision is reconsidered, we will
            notify you.
          </span>
          <button
            className={classNames(BUTTON_CLASSES, PRIMARY_BUTTON_CLASSES, "type-comment")}
            onClick={() => void submit()}
            disabled={!canSubmit}
          >
            {submitting ? "Submitting..." : "Request review"}
          </button>
        </div>
        <ClarificationNote />
      </Step>
    </>;
  };

  return <SingleColumnSection>
    <SectionTitle title="Request a review" />
    <div className="max-w-[680px] rounded-[6px] border border-grey-alpha/10 bg-panel-default px-8 pt-6 pb-7 type-body2 max-sm:px-4 max-sm:pt-5 max-sm:pb-6">
      {renderCardContents()}
    </div>
  </SingleColumnSection>;
};

export default RejectionAppealPage;
