import { readDraft, type NoteDraft } from "./lib/draft";

export type { NoteDraft, NoteDraftState } from "./lib/draft";

/**
 * Where a Student's note draft stands against what is saved: whether it can
 * be saved, and what the footer under the note should say.
 * `savedBody` is null when the Student has no note on this lesson yet.
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  return readDraft(draft, savedBody);
}
