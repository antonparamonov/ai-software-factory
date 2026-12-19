import { useState } from "react";
import { useFetcher } from "react-router";
import { NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { describeNoteDraft, type NoteDraft } from "~/modules/lesson-notes";
import { cn, formatRelativeTime } from "~/lib/utils";

type SavedNote = { body: string; updatedAt: string } | null;

/**
 * The Student's private note on a lesson. Styled to sit beside
 * Questions & Discussion: same card, heading and footer as the comment form.
 * Give it `key={lessonId}` so the draft resets when the lesson changes.
 */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const isSaving = fetcher.state !== "idle";
  const error = fetcher.data?.error;
  const draft = describeNoteDraft(body, note?.body ?? null);

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <NoteHeading />

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={4}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write a note for yourself..."
            aria-label="Your notes"
            className="min-h-24 resize-y"
          />
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || !draft.canSave}
            >
              {isSaving ? "Saving..." : "Save note"}
            </Button>
            <NoteStatus draft={draft} note={note} error={error} />
            <span
              className={cn(
                "ml-auto text-xs",
                draft.state === "too-long"
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {draft.length} / {draft.maxLength}
            </span>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeading() {
  return (
    <>
      <div className="mb-1 flex items-center gap-2">
        <NotebookPen className="size-5 text-primary" />
        <h2 className="text-xl font-semibold">Your notes</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Private to you. Jot down what you want to remember from this lesson.
      </p>
    </>
  );
}

function NoteStatus({
  draft,
  note,
  error,
}: {
  draft: NoteDraft;
  note: SavedNote;
  error: string | undefined;
}) {
  if (error) return <span className="text-sm text-destructive">{error}</span>;
  if (draft.state === "too-long") {
    return (
      <span className="text-xs text-destructive">
        Shorten your note to save it.
      </span>
    );
  }
  if (draft.state === "unsaved" && note) {
    return (
      <span className="text-xs text-muted-foreground">Unsaved changes</span>
    );
  }
  if (draft.state === "saved" && note) {
    return (
      <span suppressHydrationWarning className="text-xs text-muted-foreground">
        Saved · last edited {formatRelativeTime(note.updatedAt)}
      </span>
    );
  }
  return null;
}
