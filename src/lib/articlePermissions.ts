export type StaffRole = "admin" | "editor" | "lektor";

interface ArticleOwnership {
  author_id: string | null;
}

export function canDeleteArticle(
  role: StaffRole | null,
  userId: string | undefined,
  article: ArticleOwnership,
): boolean {
  if (!userId) return false;
  if (role === "admin") return true;
  return role === "editor" && article.author_id === userId;
}
