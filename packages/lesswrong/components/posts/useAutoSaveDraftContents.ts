import { useEffect, useRef } from "react";
import { useMessages } from "../common/withMessages";
import { isPostCollaborationAvailable } from "@/lib/editor/postCollaboration";
import type { EditablePost, PostSubmitMeta } from "@/lib/collections/posts/helpers";
import type { TypedReactFormApi } from "../tanstack-form-components/BaseAppForm";
import type { useMutation } from "@apollo/client/react";

type PostFormValues = EditablePost & { title: string };
type UpdatePostMutateFn = useMutation.MutationFunction<
  updatePostPostFormMutation,
  updatePostPostFormMutationVariables
>;

/** How long typing must pause before a draft's body is saved. */
const SAVE_AFTER_IDLE_MS = 10_000;

function contentsOf(values: PostFormValues) {
  const original = values.contents?.originalContents;
  return original ? { type: original.type, data: original.data ?? "" } : null;
}

/**
 * Saves a draft's body to the server shortly after the author stops typing.
 * With a collaboration server the body syncs through it instead, so this only
 * runs without one. Published posts are left alone: their edits go live only
 * when the author clicks Publish changes.
 */
export function useAutoSaveDraftContents(
  form: TypedReactFormApi<PostFormValues, PostSubmitMeta>,
  postId: string | undefined,
  mutate: UpdatePostMutateFn,
) {
  const { flash } = useMessages();
  const lastSavedRef = useRef(contentsOf(form.state.values)?.data);

  useEffect(() => {
    if (!postId || isPostCollaborationAvailable()) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const save = async () => {
      timer = null;
      const values = form.state.values;
      const contents = contentsOf(values);
      if (!values.draft || !contents || contents.data === lastSavedRef.current) return;
      lastSavedRef.current = contents.data;
      try {
        await mutate({
          variables: {
            selector: { _id: postId },
            data: { contents: { originalContents: contents } },
          },
        });
      } catch (error) {
        lastSavedRef.current = undefined;
        flash({ messageString: "Couldn't save your draft. Use Save Draft before leaving.", type: "error" });
      }
    };

    const unsubscribe = form.store.subscribe(() => {
      const contents = contentsOf(form.state.values);
      if (!form.state.values.draft || !contents || contents.data === lastSavedRef.current) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void save(), SAVE_AFTER_IDLE_MS);
    });

    // Save at once when the tab is hidden or closed
    const onHide = () => {
      if (document.visibilityState === "hidden" && timer) {
        clearTimeout(timer);
        void save();
      }
    };
    document.addEventListener("visibilitychange", onHide);

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onHide);
      if (timer) clearTimeout(timer);
    };
  }, [form, postId, mutate, flash]);
}
