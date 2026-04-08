import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Camera, User, Save, Loader2 } from "lucide-react";

const SetupProfile = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
      return;
    }
    if (user) {
      checkProfileStatus();
    }
  }, [user, authLoading]);

  const checkProfileStatus = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("is_profile_complete, display_name, avatar_url")
      .eq("user_id", user!.id)
      .maybeSingle();

    if (data?.is_profile_complete) {
      navigate("/login");
      return;
    }

    if (data?.display_name) setDisplayName(data.display_name);
    if (data?.avatar_url) setAvatarUrl(data.avatar_url);
    setChecking(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Молимо изаберите слику.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Слика не сме бити већа од 2MB.");
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `${user!.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast.error("Грешка при отпремању: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    setAvatarUrl(urlData.publicUrl + "?t=" + Date.now());
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!displayName.trim()) {
      toast.error("Унесите име и презиме.");
      return;
    }
    if (password.length < 6) {
      toast.error("Лозинка мора имати најмање 6 карактера.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Лозинке се не поклапају.");
      return;
    }

    setSaving(true);
    try {
      // Set password for the Google user
      const { error: pwError } = await supabase.auth.updateUser({ password });
      if (pwError) throw pwError;

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          avatar_url: avatarUrl,
          is_profile_complete: true,
        } as any)
        .eq("user_id", user!.id);

      if (profileError) throw profileError;

      toast.success("Профил је послат администратору на одобрење!");
      navigate("/login");
    } catch (err: any) {
      toast.error("Грешка: " + (err.message || "Непозната грешка"));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || checking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-black text-foreground">Заплање</h1>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mt-1">
            Подешавање профила
          </p>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <p className="text-sm text-muted-foreground mb-6 text-center">
            Попуните свој профил. Администратор ће одобрити ваш приступ.
          </p>

          {/* Avatar */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <div
              className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-border cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                  <User className="h-10 w-10 text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-6 w-6 text-white" />
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarUpload}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Отпремање..." : "Изаберите фотографију"}
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Име и презиме
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Марко Марковић"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Лозинка (за резервну пријаву)
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">
                Потврда лозинке
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? "Чување..." : "Пошаљи на одобрење"}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-4">
          <a href="/" className="hover:text-foreground transition-colors">
            ← Назад на портал
          </a>
        </p>
      </div>
    </div>
  );
};

export default SetupProfile;
