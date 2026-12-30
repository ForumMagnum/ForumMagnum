import React, { useRef } from "react";
import { useForm } from "@tanstack/react-form";
import LWDialog from "../common/LWDialog";
import { DialogTitle } from "../widgets/DialogTitle";
import { DialogContent } from "../widgets/DialogContent";
import { DialogActions } from "../widgets/DialogActions";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import FormComponentCheckbox from "../form-components/FormComponentCheckbox";
import { MuiTextField } from "../form-components/MuiTextField";
import { FormUserSelect } from "../form-components/UserSelect";
import { useCurrentUser } from "../common/withUser";
import { userIsAdmin, userIsAdminOrMod, userIsMemberOf } from "@/lib/vulcan-users/permissions";
import { useSequenceEditor } from "./SequenceEditorContext";

const SECTION_TITLE_CLASSES = "mb-2 text-[13px] font-semibold tracking-[0.04em] text-grey-alpha/55 uppercase";

type SequenceSettings = Pick<SequencesEdit,
  "hideFromAuthorPage" | "af" | "userId" | "curatedOrder" | "userProfileOrder" | "canonicalCollectionSlug" | "hidden" | "noindex"
>;

/**
 * Settings that aren't part of the page layout, in sections like the post
 * editor's settings panel. The card image is set in the preview panel at the
 * bottom of the page. Delete sequence asks for confirmation in its own dialog.
 *
 * Settings save as soon as they change. If a save fails, that setting goes
 * back to its last saved value, so it doesn't show a value the server didn't
 * take; other settings are left alone, since their own saves may still
 * succeed. A failure doesn't revert a setting whose later change is already
 * queued: that save decides.
 */
const SequenceSettingsDialog = ({ onClose, onDelete }: { onClose: () => void, onDelete: () => void }) => {
  const currentUser = useCurrentUser();
  const { sequence, saveSequenceNow } = useSequenceEditor();

  const defaultValues: SequenceSettings = {
    hideFromAuthorPage: sequence.hideFromAuthorPage,
    af: sequence.af,
    userId: sequence.userId,
    curatedOrder: sequence.curatedOrder,
    userProfileOrder: sequence.userProfileOrder,
    canonicalCollectionSlug: sequence.canonicalCollectionSlug,
    hidden: sequence.hidden,
    noindex: sequence.noindex,
  };
  const form = useForm({ defaultValues });

  // A copy, since it's updated in place and the form keeps its default values
  const savedValuesRef = useRef<SequenceSettings>({ ...defaultValues });
  const latestSaveRef = useRef<Partial<Record<keyof SequenceSettings, number>>>({});
  const saveCountRef = useRef(0);

  const revertSetting = (name: keyof SequenceSettings) => {
    form.setFieldValue(name, savedValuesRef.current[name]);
  };

  const saveSetting = <K extends keyof SequenceSettings>(name: K, value: SequenceSettings[K], data: UpdateSequenceDataInput) => {
    const saveNumber = ++saveCountRef.current;
    latestSaveRef.current[name] = saveNumber;
    void saveSequenceNow(data).then((saved) => {
      if (saved) {
        savedValuesRef.current[name] = value;
      } else if (latestSaveRef.current[name] === saveNumber) {
        revertSetting(name);
      }
    });
  };

  return <LWDialog open onClose={onClose}>
    <DialogTitle>Settings</DialogTitle>
    <DialogContent>
      <div className="mb-5">
        <div className={SECTION_TITLE_CLASSES}>Visibility</div>
        <form.Field name="hideFromAuthorPage" listeners={{ onChange: ({ value }) => saveSetting("hideFromAuthorPage", value, { hideFromAuthorPage: value }) }}>
          {(field) => <FormComponentCheckbox field={field} label="Hide from my user profile" />}
        </form.Field>
        {userIsMemberOf(currentUser, 'alignmentVoters') &&
          <form.Field name="af" listeners={{ onChange: ({ value }) => saveSetting("af", value, { af: value }) }}>
            {(field) => <FormComponentCheckbox field={field} label="Alignment Forum" />}
          </form.Field>
        }
      </div>

      {userIsAdminOrMod(currentUser) && <div className="mb-5">
        <div className={SECTION_TITLE_CLASSES}>Admin Controls</div>
        {userIsAdmin(currentUser) && <div className="mb-2">
          <form.Field name="userId" listeners={{ onChange: ({ value }) => value && saveSetting("userId", value, { userId: value }) }}>
            {(field) => <FormUserSelect field={field} label="Set author" />}
          </form.Field>
        </div>}
        {userIsAdmin(currentUser) && <div className="mb-2">
          <form.Field name="curatedOrder" listeners={{ onBlur: ({ value }) => saveSetting("curatedOrder", value, { curatedOrder: value }) }}>
            {(field) => <MuiTextField field={field} type="number" label="Curated order" />}
          </form.Field>
        </div>}
        <div className="mb-2">
          <form.Field name="userProfileOrder" listeners={{ onBlur: ({ value }) => saveSetting("userProfileOrder", value, { userProfileOrder: value }) }}>
            {(field) => <MuiTextField field={field} type="number" label="User profile order" />}
          </form.Field>
        </div>
        {userIsAdmin(currentUser) && <div className="mb-2">
          <form.Field name="canonicalCollectionSlug" listeners={{ onBlur: ({ value }) => saveSetting("canonicalCollectionSlug", value, { canonicalCollectionSlug: value }) }}>
            {(field) => <MuiTextField field={field} label="Collection slug" />}
          </form.Field>
        </div>}
        <form.Field name="hidden" listeners={{ onChange: ({ value }) => saveSetting("hidden", value, { hidden: value }) }}>
          {(field) => <FormComponentCheckbox field={field} label="Hidden (not listed or searchable, but reachable by link)" />}
        </form.Field>
        <form.Field name="noindex" listeners={{ onChange: ({ value }) => saveSetting("noindex", value, { noindex: value }) }}>
          {(field) => <FormComponentCheckbox field={field} label="Noindex" />}
        </form.Field>
      </div>}
    </DialogContent>
    <DialogActions>
      <Button className="mr-auto text-error-main" onClick={onDelete}>Delete sequence</Button>
      <Button onClick={onClose}>Done</Button>
    </DialogActions>
  </LWDialog>;
};

export default SequenceSettingsDialog;
