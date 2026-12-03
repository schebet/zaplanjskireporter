import { describe, expect, it } from "vitest";
import { canDeleteArticle } from "@/lib/articlePermissions";

const editorId = "editor-1";
const ownArticle = { author_id: editorId };
const anotherEditorsArticle = { author_id: "editor-2" };

describe("canDeleteArticle", () => {
  it("allows an administrator to delete any article", () => {
    expect(canDeleteArticle("admin", "admin-1", anotherEditorsArticle)).toBe(true);
  });

  it("allows an editor to delete their own article", () => {
    expect(canDeleteArticle("editor", editorId, ownArticle)).toBe(true);
  });

  it("does not allow an editor to delete another author's article", () => {
    expect(canDeleteArticle("editor", editorId, anotherEditorsArticle)).toBe(false);
  });

  it("does not allow a lector to delete an article", () => {
    expect(canDeleteArticle("lektor", editorId, ownArticle)).toBe(false);
  });

  it("does not allow a signed-out user to delete an article", () => {
    expect(canDeleteArticle(null, undefined, ownArticle)).toBe(false);
  });
});
