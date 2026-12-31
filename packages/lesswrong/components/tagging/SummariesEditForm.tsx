import React, { useState } from "react";
import { MouseSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import classNames from "classnames";
import { DragHandleProps, makeSortableListComponent } from "../form-components/sortableList";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { gql } from "@/lib/generated/gql-codegen";
import { SummaryForm } from "./SummaryForm";
import LWTooltip from "../common/LWTooltip";
import { ContentItemBody } from "../contents/ContentItemBody";
import ContentStyles from "../common/ContentStyles";
import ForumIcon from "../common/ForumIcon";
import Loading from "../vulcan-core/Loading";
import { withDateFields } from "@/lib/utils/dateUtils";
import { getClassName } from '@/lib/jssStyles';
import type { CommentContentStylesDefinition } from '@/components/common/ContentStylesValues';
import type { styles as muiInputStyles } from '@/lib/vendor/@material-ui/core/src/Input/Input';
import type { styles as muiInputBaseStyles } from '@/lib/vendor/@material-ui/core/src/InputBase/InputBase';
import type { styles as muiInputLabelStyles } from '@/lib/vendor/@material-ui/core/src/InputLabel/InputLabel';

const MultiDocumentContentDisplayMultiQuery = gql(`
  query multiMultiDocumentSummariesEditFormQuery($selector: MultiDocumentSelector, $limit: Int, $enableTotal: Boolean) {
    multiDocuments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...MultiDocumentContentDisplay
      }
      totalCount
    }
  }
`);

const styles = defineStyles("SummariesEditForm", (theme: ThemeType) => ({
  summaryRowFormStyles: {
    '& .form-section-default > div': {
      display: "flex",
      flexWrap: "wrap",
    },
    [`& .${getClassName<CommentContentStylesDefinition>("ContentStylesComment", "commentBody")}`]: {
      fontSize: 14.3,
    },
    '& .form-component-EditorFormComponent': {
      marginBottom: 0,
      marginTop: 0,
      width: '100%',
    },
    '& .input-tabTitle, & .MuiTextField-textField': {
      marginBottom: 0,
      marginTop: 0,
      width: 150,
      marginRight: 20
    },
    '& .form-component-ReorderItem': {
      marginBottom: 0,
      marginTop: 0,
    },
    [`& .${getClassName<typeof muiInputLabelStyles>("MuiInputLabel", "formControl")}`]: {
      marginTop: -16,
    },
    [`& label + .${getClassName<typeof muiInputStyles>("MuiInput", "formControl")}`]: theme.typography.body2,
    [`& .${getClassName<typeof muiInputStyles>("MuiInput", "formControl")}`]: {
      marginTop: 0,
    },
    [`& .${getClassName<typeof muiInputBaseStyles>("MuiInputBase", "input")}`]: {
      paddingTop: 0,
    }
  },
}));

const NO_SUMMARIES_TEXT = "There are no custom summaries written for this page, so users will see an excerpt from the beginning of the page when hovering over links to this page.  You can create up to 3 custom summaries; by default you should avoid creating more than one summary unless the subject matter benefits substantially from multiple kinds of explanation.";
const SUMMARIES_TEXT = "You can edit summaries by clicking on them, reorder them by dragging, or add a new one (up to 3).  By default you should avoid creating more than one summary unless the subject matter benefits substantially from multiple kinds of explanation.";
const MAX_SUMMARIES_TEXT = "You can edit these summaries by clicking on them and reorder them by dragging.  Pages can have up to 3 summaries.";

const SummaryEditorRow = ({ summary, refetch }: {
  summary: MultiDocumentContentDisplay,
  refetch: () => Promise<unknown>,
}) => {
  const classes = useStyles(styles);

  const [edit, setEdit] = useState(false);
  const [mountKey, setMountKey] = useState(0);

  const summaryContent = <ContentItemBody className={classNames(
    "my-0 h-8 max-w-full min-w-[100px] truncate pr-2 pl-px text-[14.3px] text-grey-500 [&_b]:mr-2 [&_b]:text-grey-900 [&_p]:inline [&_strong]:mr-2 [&_strong]:text-grey-900",
    summary.deleted && "line-through",
  )} dangerouslySetInnerHTML={{ __html: summary.contents?.html ?? '' }} />;
  const tooltipContent = summary.deleted
    ? <span>This summary is deleted and will not be displayed to users.  You can undelete it by editing it and unchecking the "Deleted" checkbox.</span>
    : <ContentItemBody dangerouslySetInnerHTML={{ __html: summary.contents?.html ?? '' }} />;

  return (<span
    // When editing, hide the summary title label
    className="group/summary-editor-row min-w-0 flex-1 [&_.MuiInputLabel-shrink]:hidden"
  >
    <div className={classNames(edit && "hidden")} onClick={() => setEdit(true)}>
      <LWTooltip title={tooltipContent} placement="bottom-end" className="max-w-full">
        <div className={classNames("flex min-w-[65px] items-center type-body2", summary.deleted && "line-through")}>
          {summary.tabTitle}
          <ForumIcon icon="Edit" className="ml-1.5 text-grey-500 [--icon-size:14px] group-hover/summary-editor-row:text-grey-900" />
        </div>
        <ContentStyles contentType='comment' className="mt-1 mb-0 max-w-full">{summaryContent}</ContentStyles>
      </LWTooltip>
    </div>
    <div className={classNames(classes.summaryRowFormStyles, !edit && "hidden")}>
      <SummaryForm
        key={mountKey}
        initialData={withDateFields(summary, ['createdAt'])}
        onSuccess={() => {
          setEdit(false);
          // This is a horrible hack to get around the problem where, because we initialize the page with the form mounted for snappy click-through,
          // clicking into the form a second time after editing a summary leaves us with an empty form.  (I still haven't figured out exactly why.)
          void refetch().then(() => setMountKey(mountKey + 1));
        }}
        onCancel={() => setEdit(false)}
      />
    </div>
  </span>);
}

interface NewSummaryEditorProps {
  parentDocumentId: string,
  collectionName: 'Tags' | 'MultiDocuments',
  refetchSummaries: () => Promise<unknown>,
  setNewSummaryEditorOpen: (open: boolean) => void,
}

const NewSummaryEditor = ({ parentDocumentId, collectionName, refetchSummaries, setNewSummaryEditorOpen }: NewSummaryEditorProps) => {
  const classes = useStyles(styles);

  const wrappedSuccessCallback = async () => {
    await refetchSummaries();
    setNewSummaryEditorOpen(false);
  };

  const prefilledProps = { parentDocumentId, collectionName };

  return <div className={classes.summaryRowFormStyles}>
    <SummaryForm
      prefilledProps={prefilledProps}
      onSuccess={wrappedSuccessCallback}
      onCancel={() => setNewSummaryEditorOpen(false)}
    />
  </div>
}

export const SortableRowHandle = ({ dragHandleProps }: { dragHandleProps: DragHandleProps }) => {
  return <span
    ref={dragHandleProps.ref}
    {...dragHandleProps.attributes}
    {...dragHandleProps.listeners}
    className="mr-2 shrink-0 -rotate-90 cursor-grab self-start [&_svg]:pointer-events-none"
  >
    <LWTooltip title="Drag to reorder" placement='left'>
      <ForumIcon icon="DragIndicator" className="-rotate-90 [--icon-size:16px]" />
    </LWTooltip>
  </span>;
};


function getSummariesHelpText(results: MultiDocumentContentDisplay[]) {
  if (results.length === 0) {
    return NO_SUMMARIES_TEXT;
  } else if (results.length === 3) {
    return MAX_SUMMARIES_TEXT;
  } else {
    return SUMMARIES_TEXT;
  }
}

interface SummariesEditFormProps {
  parentDocumentId: string,
  collectionName: 'Tags' | 'MultiDocuments',
}

const SummariesEditForm = ({ parentDocumentId, collectionName }: SummariesEditFormProps) => {
  const [newSummaryEditorOpen, setNewSummaryEditorOpen] = useState(false);
  const [reorderedSummaries, setReorderedSummaries] = useState<string[]>();
  const mouseSensor = useSensor(MouseSensor, { activationConstraint: { distance: 5 } });
  const pointerSensor = useSensor(PointerSensor, { activationConstraint: { distance: 5 } });
  const sortableSensors = useSensors(mouseSensor, pointerSensor);

  const { data, loading, refetch } = useQuery(MultiDocumentContentDisplayMultiQuery, {
    variables: {
      selector: { summariesByParentId: { parentDocumentId } },
      limit: 10,
      enableTotal: false,
    },
    notifyOnNetworkStatusChange: true,
  });

  const results = data?.multiDocuments?.results;

  const [reorderSummaries] = useMutation(gql(`
    mutation reorderSummaries($parentDocumentId: String!, $parentDocumentCollectionName: String!, $summaryIds: [String!]!) {
      reorderSummaries(parentDocumentId: $parentDocumentId, parentDocumentCollectionName: $parentDocumentCollectionName, summaryIds: $summaryIds)
    }
  `));

  const icon = newSummaryEditorOpen ? 'MinusSmall' : 'PlusSmall';

  const showNewSummaryButton = results && results.length < 3;
  const newSummaryButton = showNewSummaryButton && (
    <LWTooltip title="Add a new summary" placement="right" className="size-min">
      <a onClick={() => setNewSummaryEditorOpen(!newSummaryEditorOpen)}>
        <ForumIcon icon={icon} className="mr-2.5 size-6 cursor-pointer rounded-[4px] bg-panel-darken05 text-[25px] font-[900]" />
      </a>
    </LWTooltip>
  );

  const summariesById = results ? Object.fromEntries(results.map((summary) => [summary._id, summary])) : {};

  // We need to do this inside of the component to get the summary by id, to pass through to SummaryEditorRow
  // Our sortable list wrapper currently only deal with arrays of strings, and it doesn't seem worth refactoring right now.
  const SortableSummaryRowList = makeSortableListComponent({
    customDragHandle: true,
    RenderItem: ({ contents, dragHandleProps }) => {
      return <li className="flex w-full list-none items-center">
        <SortableRowHandle dragHandleProps={dragHandleProps} />
        <SummaryEditorRow summary={summariesById[contents]} refetch={refetch} />
      </li>
    }
  });

  if (loading && !results) {
    return <Loading />;
  }

  if (!results) {
    return <span className="flex flex-col gap-5" />;
  }

  const topRow = <div className="flex gap-7">
    <span className="type-comment text-grey-500">
      {getSummariesHelpText(results)}
    </span>
    {newSummaryButton}
  </div>;

  const displayedSummaries = reorderedSummaries
    ? reorderedSummaries.map((summaryId) => summariesById[summaryId])
    : results;

  return <span className="flex flex-col gap-5">
    {topRow}
    {newSummaryEditorOpen && <NewSummaryEditor
      parentDocumentId={parentDocumentId}
      collectionName={collectionName}
      refetchSummaries={refetch}
      setNewSummaryEditorOpen={setNewSummaryEditorOpen}
    />}
    <SortableSummaryRowList
      value={displayedSummaries.map((summary) => summary._id)}
      axis="xy"
      className="flex flex-col"
      sensors={sortableSensors}
      setValue={(newValue: string[]) => {
        void reorderSummaries({
          variables: {
            parentDocumentId,
            parentDocumentCollectionName: collectionName,
            summaryIds: newValue,
          },
        });
        setReorderedSummaries(newValue);
      }}
    />
  </span>;
};

export default SummariesEditForm;
