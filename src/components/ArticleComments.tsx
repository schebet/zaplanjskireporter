import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDialect } from "@/contexts/DialectContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { MessageSquare, Trash2, Loader2, User } from "lucide-react";

interface Comment {
  id: string;
  article_id: string;
  user_id: string;
  display_name: string;
  content: string;
  created_at: string;
}

interface ArticleCommentsProps {
  articleId: string;
}

export function ArticleComments({ articleId }: ArticleCommentsProps) {
  const { user, role } = useAuth();
  const { t } = useDialect();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = async () => {
    const { data } = await supabase
      .from("comments")
      .select("*")
      .eq("article_id", articleId)
      .order("created_at", { ascending: true });
    setComments((data as Comment[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchComments();

    const channel = supabase
      .channel(`comments-${articleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `article_id=eq.${articleId}` },
        () => fetchComments()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [articleId]);

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    if (!user) {
      toast.error(t("Морате бити пријављени да бисте коментарисали"));
      return;
    }

    setSubmitting(true);
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", user.id)
      .maybeSingle();

    const displayName = profile?.display_name || user.email || "Корисник";

    const { error } = await supabase.from("comments").insert({
      article_id: articleId,
      user_id: user.id,
      display_name: displayName,
      content: newComment.trim(),
    });

    if (error) toast.error(t("Грешка при слању коментара"));
    else {
      setNewComment("");
      toast.success(t("Коментар додат!"));
    }
    setSubmitting(false);
  };

  const handleDelete = async (commentId: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (error) toast.error(t("Грешка при брисању"));
  };

  return (
    <div className="border-t border-border pt-8 mt-8">
      <h3 className="text-xl font-serif font-bold text-foreground mb-6 flex items-center gap-2">
        <MessageSquare className="h-5 w-5" />
        {t("Коментари")} ({comments.length})
      </h3>

      {user ? (
        <div className="mb-8">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={t("Напишите коментар...")}
            rows={3}
            className="mb-3"
            maxLength={1000}
          />
          <Button onClick={handleSubmit} disabled={submitting || !newComment.trim()}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
            {t("Објави коментар")}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground mb-6">
          {t("Пријавите се да бисте оставили коментар.")}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-muted-foreground text-sm text-center py-6">
          {t("Нема коментара. Будите први!")}
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="bg-card rounded-lg border border-border p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-sm text-foreground">{comment.display_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleDateString("sr-Latn-RS", {
                      day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
                    })}
                  </span>
                </div>
                {(user?.id === comment.user_id || role === "admin") && (
                  <button onClick={() => handleDelete(comment.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="text-sm text-foreground whitespace-pre-wrap">{comment.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
