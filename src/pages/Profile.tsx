import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Camera, Save, ArrowLeft, KeyRound, User } from "lucide-react";

const Profile = () => {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
      return;
    }
    if (user) {
      loadProfile();
    }
  }, [user, authLoading]);

  const loadProfile = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("user_id", user!.id)
      .maybeSingle();
    if (data) {
      setDisplayName(data.display_name || "");
      setAvatarUrl(data.avatar_url);
    }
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

    const publicUrl = urlData.publicUrl + "?t=" + Date.now();

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: publicUrl })
      .eq("user_id", user!.id);

    if (updateError) {
      toast.error("Грешка при чувању слике.");
    } else {
      setAvatarUrl(publicUrl);
      toast.success("Фотографија успешно постављена!");
    }
    setUploading(false);
  };

  const handleSaveProfile = async () => {
    if (!displayName.trim()) {
      toast.error("Име не може бити празно.");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim() })
      .eq("user_id", user!.id);

    if (error) {
      toast.error("Грешка при чувању профила.");
    } else {
      toast.success("Профил успешно сачуван!");
    }
    setSaving(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Нова лозинка мора имати најмање 6 карактера.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Лозинке се не поклапају.");
      return;
    }

    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      toast.error("Грешка: " + error.message);
    } else {
      toast.success("Лозинка успешно промењена!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
    setChangingPassword(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Учитавање...</p>
      </div>
    );
  }

  const roleLabel = role === "admin" ? "Администратор" : role === "editor" ? "Уредник" : role === "lektor" ? "Лектор" : "Корисник";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-serif font-black text-foreground">Мој профил</h1>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mt-1">{roleLabel}</p>
        </div>

        {/* Avatar */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <User className="h-4 w-4" /> Основни подаци
          </h2>
          <div className="flex flex-col items-center gap-4 mb-4">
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
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Отпремање..." : "Промени фотографију"}
            </Button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Име и презиме</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Марко Марковић"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
              <Input value={user?.email || ""} disabled className="opacity-60" />
            </div>
            <Button onClick={handleSaveProfile} disabled={saving} className="w-full">
              <Save className="h-4 w-4 mr-2" />
              {saving ? "Чување..." : "Сачувај"}
            </Button>
          </div>
        </div>

        {/* Password change */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <KeyRound className="h-4 w-4" /> Промена лозинке
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Нова лозинка</label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Потврда лозинке</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <Button type="submit" variant="outline" className="w-full" disabled={changingPassword}>
              {changingPassword ? "Промена..." : "Промени лозинку"}
            </Button>
          </form>
        </div>

        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => navigate("/admin")} className="flex-1">
            <ArrowLeft className="h-4 w-4 mr-2" /> Назад на CMS
          </Button>
          <Button variant="ghost" onClick={() => navigate("/")} className="flex-1">
            Назад на портал
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
