import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH as MAX } from "~/lib/notes";
import { describeNoteDraft } from "../index";

describe("describeNoteDraft", () => {
  it("is empty and unsaveable before the Student writes anything", () => {
    expect(describeNoteDraft("", null)).toEqual({
      state: "empty",
      length: 0,
      maxLength: MAX,
      canSave: false,
    });
  });

  it("treats whitespace alone as empty", () => {
    const draft = describeNoteDraft("  \n ", null);
    expect(draft.state).toBe("empty");
    expect(draft.length).toBe(4);
    expect(draft.canSave).toBe(false);
  });

  it("is unsaved and saveable once the Student writes a first note", () => {
    expect(describeNoteDraft("Result types", null)).toEqual({
      state: "unsaved",
      length: 12,
      maxLength: MAX,
      canSave: true,
    });
  });

  it("is saved when the draft matches the saved note", () => {
    const draft = describeNoteDraft("Result types", "Result types");
    expect(draft.state).toBe("saved");
    expect(draft.canSave).toBe(false);
  });

  it("is saved after saving a draft with surrounding whitespace", () => {
    const draft = describeNoteDraft("  Result types \n", "Result types");
    expect(draft.state).toBe("saved");
    expect(draft.canSave).toBe(false);
  });

  it("is unsaved when the draft differs from the saved note", () => {
    const draft = describeNoteDraft("Result types!", "Result types");
    expect(draft.state).toBe("unsaved");
    expect(draft.canSave).toBe(true);
  });

  it("allows a note of exactly the maximum length", () => {
    const draft = describeNoteDraft("a".repeat(MAX), null);
    expect(draft.state).toBe("unsaved");
    expect(draft.canSave).toBe(true);
  });

  it("refuses a note one character over the maximum", () => {
    const draft = describeNoteDraft("a".repeat(MAX + 1), null);
    expect(draft.state).toBe("too-long");
    expect(draft.length).toBe(MAX + 1);
    expect(draft.canSave).toBe(false);
  });

  it("reports too-long before empty for a long run of whitespace", () => {
    expect(describeNoteDraft(" ".repeat(MAX + 1), null).state).toBe("too-long");
  });

  it("reports an emptied saved note as empty, not unsaved", () => {
    expect(describeNoteDraft("", "Result types").state).toBe("empty");
  });
});
