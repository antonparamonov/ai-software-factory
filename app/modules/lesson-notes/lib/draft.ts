import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraftState = "empty" | "too-long" | "unsaved" | "saved";

export type NoteDraft = {
  state: NoteDraftState;
  length: number;
  maxLength: number;
  canSave: boolean;
};

/**
 * Where a Student's note draft stands against what is saved: whether it can
 * be saved, and what the footer under the note should say.
 * `savedBody` is null when the Student has no note on this lesson yet.
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  const length = draft.length;
  const state = stateOf(draft, savedBody);
  return {
    state,
    length,
    maxLength: MAX_NOTE_LENGTH,
    canSave: state === "unsaved",
  };
}

function stateOf(draft: string, savedBody: string | null): NoteDraftState {
  if (draft.length > MAX_NOTE_LENGTH) return "too-long";
  if (draft.trim().length === 0) return "empty";
  // The server saves the trimmed body, so compare what it would store.
  if (draft.trim() === savedBody) return "saved";
  return "unsaved";
}
