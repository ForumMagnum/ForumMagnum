import { useForumType } from '@/components/hooks/useForumType';
import React, { useEffect, useState } from 'react';
import qs from 'qs';
import classNames from 'classnames';
import isEmpty from 'lodash/isEmpty';
import omit from 'lodash/omit';
import { userCanDo, userOwns } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import {AnalyticsContext} from "../../lib/analyticsEvents";
import { defaultSequenceBannerIdSetting, nofollowKarmaThreshold } from '@/lib/instanceSettings';
import { isFriendlyUI } from '../../themes/forumTheme';
import { allowSubscribeToSequencePosts } from '../../lib/betas';
import { Link } from '../../lib/reactRouterWrapper';
import { useLocation, useNavigate, useSubscribedLocation } from '../../lib/routeUtil';
import DeferRender from '../common/DeferRender';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Error404 from "../common/Error404";
import LoadingOrErrorPage from "../common/LoadingOrErrorPage";
import Loading from "../vulcan-core/Loading";
import CloudinaryImage from "../common/CloudinaryImage";
import { SequenceEditorProvider } from "../sequenceEditor/SequenceEditorContext";
import { DoneEditingButton, SequenceBannerControls, SequenceTitleInput } from "../sequenceEditor/SequenceEditHeader";
import SequenceDescriptionEditor from "../sequenceEditor/SequenceDescriptionEditor";
import SequenceEditChapters from "../sequenceEditor/SequenceEditChapters";
import SequenceEditBottomBar from "../sequenceEditor/SequenceEditBottomBar";
import SequencePreviewPanel from "../sequenceEditor/SequencePreviewPanel";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionSubtitle from "../common/SectionSubtitle";
import ChaptersList from "./ChaptersList";
import FormatDate from "../common/FormatDate";
import SectionFooter from "../common/SectionFooter";
import UsersName from "../users/UsersName";
import { ContentItemBody } from "../contents/ContentItemBody";
import { Typography } from "../common/Typography";
import ContentStyles from "../common/ContentStyles";
import NotifyMeButton from "../notifications/NotifyMeButton";
import { StatusCodeSetter } from '../next/StatusCodeSetter';
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const SequencesPageFragmentQuery = gql(`
  query SequencesPage($documentId: String) {
    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...SequencesPageFragment
      }
    }
  }
`);

const SequencesEditQuery = gql(`
  query SequencesEdit($documentId: String) {
    sequence(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...SequencesEdit
      }
    }
  }
`);

/**
 * A sequence's page. Its owner (or an admin) can switch it into edit mode
 * (`?edit=true`), where the title, description, chapters and settings are
 * edited in place and the title's "[Draft]" label stays on the same line as
 * the title input.
 *
 * Edit mode starts once the sequence's editable fields have loaded; until
 * then the page stays in reading mode. If they can't be loaded, the page
 * shows the error (or a 404). Once the sequence has been edited on this page,
 * the cached chapter list is out of date, so reading mode reloads it. The
 * editor's provider is always rendered (with no sequence outside edit mode),
 * so switching modes doesn't remount the page.
 */
const SequencesPage = ({documentId}: {
  documentId: string,
}) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const editParam = useSubscribedLocation(({ query }) => query.edit);
  const location = useLocation();
  const navigate = useNavigate();

  const { loading, data } = useQuery(SequencesPageFragmentQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.sequence?.result;

  const canEdit = !!document && (userCanDo(currentUser, 'sequences.edit.all') || (userCanDo(currentUser, 'sequences.edit.own') && userOwns(currentUser, document)));
  const editRequested = canEdit && editParam === "true";

  const { data: editDocument, error: editError } = useQuery(SequencesEditQuery, {
    variables: { documentId: documentId },
    skip: !editRequested,
  });
  const editableDocument = editRequested ? editDocument?.sequence?.result ?? null : null;
  const editing = !!editableDocument;

  const [hasEdited, setHasEdited] = useState(editing);
  useEffect(() => {
    if (editing) setHasEdited(true);
  }, [editing]);

  const setEditing = (edit: boolean) => {
    const { query } = location;
    const newQuery = edit ? { ...query, edit: "true" } : omit(query, "edit");
    navigate({ search: isEmpty(newQuery) ? "" : `?${qs.stringify(newQuery)}` }, { replace: true, scroll: false });
  };

  if (document?.isDeleted) {
    return <SingleColumnSection>
      <StatusCodeSetter status={200}/>
      <Typography variant="body2" className="pt-5 max-sm:pt-[30px]">
        This sequence has been deleted. <Link to="/library" className="text-primary-main">Click here to view all sequences.</Link>
      </Typography>
    </SingleColumnSection>
  }
  if (loading) return <Loading />

  if (!document) {
    return <Error404/>
  }

  if (!canEdit && document.draft)
    throw new Error('This sequence is a draft and is not publicly visible')

  if (editRequested && !editableDocument && (editError || editDocument)) {
    return <LoadingOrErrorPage loading={false} error={editError} />
  }

  const { html = "" } = document.contents || {}

  const bannerId = document.bannerImageId || defaultSequenceBannerIdSetting.get(forumType);

  const editToggle = canEdit && (editing
    ? <DoneEditingButton className="cursor-pointer" onDone={() => setEditing(false)} />
    : <a className="cursor-pointer" onClick={() => setEditing(true)}>Edit</a>);

  const page = <AnalyticsContext pageContext="sequencesPage">
    <StatusCodeSetter status={200}/>
    <div className="pt-[380px]">
      {bannerId && <div className="absolute top-(--header-height) right-0 z-0 h-[380px] w-screen [&_img]:w-screen">
        <div className="relative h-[380px] bg-grey-alpha/50">
          <DeferRender ssr={false}>
            <div>
              <CloudinaryImage
                publicId={bannerId}
                width="auto"
                height="380"
              />
              <div className={classNames(
                "absolute bottom-0 z-2 h-[150px] w-full",
                safeForDarkMode("bg-[linear-gradient(to_top,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0.2)_42%,rgba(255,255,255,0)_100%)]"),
              )}/>
            </div>
          </DeferRender>
          {editing && <SequenceBannerControls />}
        </div>
      </div>}
      <SingleColumnSection>
        <div className="relative z-sequences-page-content -mt-[127px] bg-panel-default p-8 max-md:-mt-[100px] max-sm:mt-2 max-sm:p-2">
          <section className="flex justify-between gap-x-4 max-sm:block">
            <div className="grow">
              <div className="pl-1">
                <Typography variant='display2' className={classNames(
                  "mt-0 font-serif type-small-caps",
                  editing && "flex items-baseline gap-2",
                )}>
                  {document.draft && <span className="whitespace-nowrap">[Draft] </span>}
                  {editing ? <SequenceTitleInput className="min-w-0 flex-1" /> : document.title}
                </Typography>
              </div>
              <SectionFooter>
                <div className={classNames(
                  "type-body2",
                  // For the first child, if it fills the space to the left of the others
                  "flex grow after:content-['']!",
                )}>
                  <span className="mr-2"><FormatDate date={document.createdAt} format="MMM DD, YYYY"/></span>
                  {document.user && <span className="mr-2"> by <UsersName user={document.user} /></span>}
                </div>
                {!allowSubscribeToSequencePosts() && editToggle && <span className="max-sm:text-left">
                  <SectionSubtitle>{editToggle}</SectionSubtitle>
                </span>}
              </SectionFooter>
            </div>
            {allowSubscribeToSequencePosts() && <div className="flex-none pt-[3px] max-sm:pt-0">
              <AnalyticsContext pageElementContext="notifyMeButton">
                <NotifyMeButton
                  document={document}
                  tooltip="Get notified when a new post is added to this sequence"
                  subscribeMessage="Get notified"
                  unsubscribeMessage="Notifications set"
                  showIcon
                  asButton={isFriendlyUI()}
                  hideFlashes
                />
              </AnalyticsContext>
              {editToggle && <SectionFooter className="mt-3">
                <SectionSubtitle>{editToggle}</SectionSubtitle>
              </SectionFooter>}
            </div>}
          </section>

          {editing
            ? <SequenceDescriptionEditor />
            : html && <ContentStyles contentType="post" className="my-4 ml-1">
                <ContentItemBody dangerouslySetInnerHTML={{__html: html}} description={`sequence ${document._id}`} nofollow={(document.user?.karma || 0) < nofollowKarmaThreshold.get(forumType)}/>
              </ContentStyles>
          }
          <div>
            {editing
              ? <>
                  <SequenceEditChapters sequenceId={document._id} />
                  <SequencePreviewPanel />
                </>
              : <AnalyticsContext listContext={"sequencePage"} sequenceId={document._id} capturePostItemOnMount>
                  <ChaptersList sequenceId={document._id} fetchFresh={hasEdited} />
                </AnalyticsContext>
            }
          </div>
        </div>
      </SingleColumnSection>
      {editing && <SequenceEditBottomBar onDone={() => setEditing(false)} />}
    </div>
  </AnalyticsContext>;

  return <SequenceEditorProvider sequence={editableDocument}>
    {page}
  </SequenceEditorProvider>;
}

export default SequencesPage
