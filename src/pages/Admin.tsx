import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, LogOut, Trash2, Edit, Eye, EyeOff, Star, Sparkles, Loader2, Users, Upload, Image as ImageIcon, UserCheck, UserX, Music, Calendar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Tables } from "@/integrations/supabase/types";
import { RichTextEditor } from "@/components/RichTextEditor";
import { processAndUploadImage } from "@/lib/imageProcessing";
import { canDeleteArticle } from "@/lib/articlePermissions";

type Article = Tables<"articles">;
const categories = ["Вести", "Култура", "Традиција", "Догађаји", "Природа", "Спорт", "Белосветске вести"] as const;

interface EditorUser {
  user_id: string;
  role: "admin" | "editor" | "lektor";
  email?: string;
  display_name?: string;
}

interface PendingUser {
  user_id: string;
  display_name?: string;
}

interface MusicTrack {
  id: string;
  title: string;
  title_dialect: string | null;
  description: string | null;
  description_dialect: string | null;
  audio_url: string;
  is_active: boolean;
}

interface OnThisDayEvent {
  id: string;
  month: number;
  day: number;
  year_text: string;
  text_standard: string;
  text_dialect: string | null;
}

const Admin = () => {
  const { user, role, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [translating, setTranslating] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Editor management
  const [editors, setEditors] = useState<EditorUser[]>([]);
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [newEditorEmail, setNewEditorEmail] = useState("");
  const [newEditorRole, setNewEditorRole] = useState<"editor" | "lektor">("editor");
  const [addingEditor, setAddingEditor] = useState(false);
  const [approvingUser, setApprovingUser] = useState<string | null>(null);
  const [approveRoles, setApproveRoles] = useState<Record<string, "editor" | "lektor">>({});

  // Sidebar management
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>([]);
  const [onThisDayEvents, setOnThisDayEvents] = useState<OnThisDayEvent[]>([]);
  const [showMusicForm, setShowMusicForm] = useState(false);
  const [editingMusic, setEditingMusic] = useState<string | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [musicForm, setMusicForm] = useState({ title: "", title_dialect: "", description: "", description_dialect: "", audio_url: "", is_active: true });
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState({ month: new Date().getMonth() + 1, day: new Date().getDate(), year_text: "", text_standard: "", text_dialect: "" });

  // Form state
  const [form, setForm] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "Вести" as string,
    image_url: "",
    thumbnail_url: "",
    is_featured: false,
    is_published: false,
    title_zone1: "",
    excerpt_zone1: "",
    content_zone1: "",
  });
  const [showDialectFields, setShowDialectFields] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || !role)) {
      navigate("/login");
    }
  }, [user, role, authLoading, navigate]);

  useEffect(() => {
    if (user && role) {
      fetchArticles();
      fetchMusicTracks();
      fetchOnThisDayEvents();
      if (role === "admin") {
        fetchEditors();
        fetchPendingUsers();
      }
    }
  }, [user, role]);

  const fetchArticles = async () => {
    let query = supabase
      .from("articles")
      .select("*")
      .order("created_at", { ascending: false });
    if (role === "lektor") {
      query = query.eq("is_published", true);
    }
    const { data, error } = await query;
    if (error) toast.error("Грешка при учитавању чланака");
    else setArticles(data || []);
    setLoading(false);
  };

  const fetchEditors = async () => {
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("user_id, role");
    if (error || !roles) return;

    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name");

    const editorList: EditorUser[] = roles.map((r) => {
      const profile = profiles?.find((p) => p.user_id === r.user_id);
      return {
        user_id: r.user_id,
        role: r.role as "admin" | "editor" | "lektor",
        display_name: profile?.display_name || undefined,
      };
    });
    setEditors(editorList);
  };

  const fetchPendingUsers = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name");
    if (!profiles) return;

    const { data: roles } = await supabase
      .from("user_roles")
      .select("user_id");
    
    const roleUserIds = new Set(roles?.map(r => r.user_id) || []);
    
    const pending = profiles
      .filter(p => !roleUserIds.has(p.user_id) && p.user_id !== user?.id)
      .map(p => ({ user_id: p.user_id, display_name: p.display_name || undefined }));
    
    setPendingUsers(pending);
  };

  const fetchMusicTracks = async () => {
    const { data } = await supabase
      .from("sidebar_music")
      .select("id, title, title_dialect, description, description_dialect, audio_url, is_active")
      .order("created_at", { ascending: false });
    setMusicTracks(data || []);
  };

  const fetchOnThisDayEvents = async () => {
    const { data } = await supabase
      .from("sidebar_on_this_day")
      .select("id, month, day, year_text, text_standard, text_dialect")
      .order("month", { ascending: true })
      .order("day", { ascending: true });
    setOnThisDayEvents(data || []);
  };

  const handleApproveUser = async (userId: string) => {
    setApprovingUser(userId);
    const selectedRole = approveRoles[userId] || "editor";
    try {
      const { error } = await supabase.from("user_roles").insert({
        user_id: userId,
        role: selectedRole as any,
      });
      if (error) throw error;
      toast.success(selectedRole === "lektor" ? "Лектор одобрен!" : "Уредник одобрен!");
      fetchEditors();
      fetchPendingUsers();
    } catch (e: any) {
      toast.error("Грешка: " + (e.message || "Непозната грешка"));
    } finally {
      setApprovingUser(null);
    }
  };

  const handleAddEditor = async () => {
    if (!newEditorEmail.trim()) {
      toast.error("Унесите email адресу");
      return;
    }
    setAddingEditor(true);
    try {
      const { data, error } = await supabase.functions.invoke("invite-user", {
        body: {
          email: newEditorEmail.trim(),
          role: newEditorRole,
          display_name: newEditorEmail.trim(),
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success("Позивница послата! Корисник ће добити email за постављање лозинке.");
      setNewEditorEmail("");
      fetchEditors();
      fetchPendingUsers();
    } catch (e: any) {
      toast.error("Грешка: " + (e.message || "Непозната грешка"));
    } finally {
      setAddingEditor(false);
    }
  };

  const handleRemoveEditor = async (userId: string) => {
    if (userId === user?.id) {
      toast.error("Не можете уклонити себе");
      return;
    }
    if (!confirm("Да ли сте сигурни да желите да уклоните овог корисника?")) return;
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", userId);
    if (error) toast.error("Грешка: " + error.message);
    else {
      toast.success("Уредник уклоњен");
      fetchEditors();
    }
  };

  const resetForm = () => {
    setForm({ title: "", excerpt: "", content: "", category: "Вести", image_url: "", thumbnail_url: "", is_featured: false, is_published: false, title_zone1: "", excerpt_zone1: "", content_zone1: "" });
    setEditing(null);
    setShowForm(false);
    setShowDialectFields(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Само слике су дозвољене");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error("Максимална величина слике је 15MB");
      return;
    }

    setUploading(true);
    try {
      const { imageUrl, thumbnailUrl } = await processAndUploadImage(file, "article-images", "articles");
      setForm({ ...form, image_url: imageUrl, thumbnail_url: thumbnailUrl });
      toast.success("Слика отпремљена (WebP + минијатура)!");
    } catch (e: any) {
      toast.error("Грешка при отпремању: " + (e.message || "Непозната грешка"));
    } finally {
      setUploading(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      toast.error("Само аудио фајлови су дозвољени");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error("Максимална величина аудио фајла је 20MB");
      return;
    }

    setUploadingAudio(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("audio-files")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("audio-files")
        .getPublicUrl(fileName);

      setMusicForm({ ...musicForm, audio_url: urlData.publicUrl });
      toast.success("Аудио фајл отпремљен!");
    } catch (e: any) {
      toast.error("Грешка при отпремању: " + (e.message || "Непозната грешка"));
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.excerpt.trim()) {
      toast.error("Наслов и извод су обавезни");
      return;
    }

    if (editing) {
      const { error } = await supabase
        .from("articles")
        .update({
          title: form.title,
          excerpt: form.excerpt,
          content: form.content,
          category: form.category,
          image_url: form.image_url,
          thumbnail_url: form.thumbnail_url || null,
          is_featured: form.is_featured,
          is_published: form.is_published,
          title_zone1: form.title_zone1 || null,
          excerpt_zone1: form.excerpt_zone1 || null,
          content_zone1: form.content_zone1 || null,
        })
        .eq("id", editing);
      if (error) toast.error("Грешка: " + error.message);
      else {
        toast.success("Чланак ажуриран");
        resetForm();
        fetchArticles();
      }
    } else {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user!.id)
        .maybeSingle();

      const authorName = profile?.display_name || user?.email || "Уредник";

      const { error } = await supabase.from("articles").insert({
        title: form.title,
        excerpt: form.excerpt,
        content: form.content,
        category: form.category,
        image_url: form.image_url || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800",
        thumbnail_url: form.thumbnail_url || null,
        is_featured: form.is_featured,
        is_published: form.is_published,
        author: authorName,
        author_id: user?.id,
      });
      if (error) toast.error("Грешка: " + error.message);
      else {
        toast.success("Чланак креиран");
        resetForm();
        fetchArticles();
      }
    }
  };

  const handleEdit = (article: Article) => {
    setForm({
      title: article.title,
      excerpt: article.excerpt,
      content: article.content || "",
      category: article.category,
      image_url: article.image_url || "",
      thumbnail_url: (article as any).thumbnail_url || "",
      is_featured: article.is_featured || false,
      is_published: article.is_published || false,
      title_zone1: article.title_zone1 || "",
      excerpt_zone1: article.excerpt_zone1 || "",
      content_zone1: article.content_zone1 || "",
    });
    setEditing(article.id);
    setShowForm(true);
    setShowDialectFields(!!(article.title_zone1 || article.excerpt_zone1 || article.content_zone1));
  };

  const handleDelete = async (article: Article) => {
    if (!canDeleteArticle(role, user?.id, article)) {
      toast.error("Немате право да обришете овај чланак");
      return;
    }
    if (!confirm("Да ли сте сигурни?")) return;
    const { data, error } = await supabase.from("articles").delete().eq("id", article.id).select("id");
    if (error) toast.error("Грешка: " + error.message);
    else if (!data?.length) toast.error("Чланак није обрисан. Проверите право приступа или освежите листу.");
    else {
      toast.success("Чланак обрисан");
      fetchArticles();
    }
  };

  const handleTranslate = async (article: Article) => {
    setTranslating(article.id);
    try {
      const { data, error } = await supabase.functions.invoke("translate-dialect", {
        body: {
          title: article.title,
          excerpt: article.excerpt,
          content: article.content || "",
        },
      });

      if (error) throw error;

      const { error: updateError } = await supabase
        .from("articles")
        .update({
          title_zone1: data.zone1.title,
          excerpt_zone1: data.zone1.excerpt,
          content_zone1: data.zone1.content,
          title_zone2: data.zone2.title,
          excerpt_zone2: data.zone2.excerpt,
          content_zone2: data.zone2.content,
        })
        .eq("id", article.id);

      if (updateError) throw updateError;
      toast.success("Превод генерисан за обе зоне!");
      fetchArticles();
    } catch (e: any) {
      toast.error("Грешка при превођењу: " + (e.message || "Непозната грешка"));
    } finally {
      setTranslating(null);
    }
  };

  // Music CRUD
  const resetMusicForm = () => {
    setMusicForm({ title: "", title_dialect: "", description: "", description_dialect: "", audio_url: "", is_active: true });
    setEditingMusic(null);
    setShowMusicForm(false);
  };

  const handleSaveMusic = async () => {
    if (!musicForm.title.trim() || !musicForm.audio_url.trim()) {
      toast.error("Наслов и аудио фајл су обавезни");
      return;
    }

    const payload = {
      title: musicForm.title,
      title_dialect: musicForm.title_dialect || null,
      description: musicForm.description || null,
      description_dialect: musicForm.description_dialect || null,
      audio_url: musicForm.audio_url,
      is_active: musicForm.is_active,
      created_by: user?.id,
    };

    if (editingMusic) {
      const { error } = await supabase.from("sidebar_music").update(payload).eq("id", editingMusic);
      if (error) toast.error("Грешка: " + error.message);
      else { toast.success("Песма ажурирана"); resetMusicForm(); fetchMusicTracks(); }
    } else {
      const { error } = await supabase.from("sidebar_music").insert(payload);
      if (error) toast.error("Грешка: " + error.message);
      else { toast.success("Песма додата"); resetMusicForm(); fetchMusicTracks(); }
    }
  };

  const handleEditMusic = (t: MusicTrack) => {
    setMusicForm({
      title: t.title,
      title_dialect: t.title_dialect || "",
      description: t.description || "",
      description_dialect: t.description_dialect || "",
      audio_url: t.audio_url,
      is_active: t.is_active,
    });
    setEditingMusic(t.id);
    setShowMusicForm(true);
  };

  const handleDeleteMusic = async (id: string) => {
    if (!confirm("Обрисати песму?")) return;
    const { error } = await supabase.from("sidebar_music").delete().eq("id", id);
    if (error) toast.error("Грешка: " + error.message);
    else { toast.success("Песма обрисана"); fetchMusicTracks(); }
  };

  // On This Day CRUD
  const resetEventForm = () => {
    setEventForm({ month: new Date().getMonth() + 1, day: new Date().getDate(), year_text: "", text_standard: "", text_dialect: "" });
    setEditingEvent(null);
    setShowEventForm(false);
  };

  const handleSaveEvent = async () => {
    if (!eventForm.year_text.trim() || !eventForm.text_standard.trim()) {
      toast.error("Година и текст су обавезни");
      return;
    }

    const payload = {
      month: eventForm.month,
      day: eventForm.day,
      year_text: eventForm.year_text,
      text_standard: eventForm.text_standard,
      text_dialect: eventForm.text_dialect || null,
      created_by: user?.id,
    };

    if (editingEvent) {
      const { error } = await supabase.from("sidebar_on_this_day").update(payload).eq("id", editingEvent);
      if (error) toast.error("Грешка: " + error.message);
      else { toast.success("Догађај ажуриран"); resetEventForm(); fetchOnThisDayEvents(); }
    } else {
      const { error } = await supabase.from("sidebar_on_this_day").insert(payload);
      if (error) toast.error("Грешка: " + error.message);
      else { toast.success("Догађај додат"); resetEventForm(); fetchOnThisDayEvents(); }
    }
  };

  const handleEditEvent = (ev: OnThisDayEvent) => {
    setEventForm({
      month: ev.month,
      day: ev.day,
      year_text: ev.year_text,
      text_standard: ev.text_standard,
      text_dialect: ev.text_dialect || "",
    });
    setEditingEvent(ev.id);
    setShowEventForm(true);
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm("Обрисати догађај?")) return;
    const { error } = await supabase.from("sidebar_on_this_day").delete().eq("id", id);
    if (error) toast.error("Грешка: " + error.message);
    else { toast.success("Догађај обрисан"); fetchOnThisDayEvents(); }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="accent-border-strip" />
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-serif font-black text-foreground">Заплање CMS</h1>
            <p className="text-xs text-muted-foreground">
              {role === "admin" ? "Администратор" : role === "lektor" ? "Лектор" : "Уредник"} — {user?.email}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              Портал
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1" /> Одјави се
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Укупно", value: articles.length },
            { label: "Објављено", value: articles.filter((a) => a.is_published).length },
            { label: "Нацрти", value: articles.filter((a) => !a.is_published).length },
            { label: "Преведено", value: articles.filter((a) => a.title_zone1).length },
          ].map((stat) => (
            <div key={stat.label} className="bg-card rounded-lg border border-border p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="articles">
          <TabsList className="mb-6">
            <TabsTrigger value="articles">Чланци</TabsTrigger>
            <TabsTrigger value="sidebar"><Music className="h-4 w-4 mr-1" /> Бочни мени</TabsTrigger>
            {role === "admin" && <TabsTrigger value="editors"><Users className="h-4 w-4 mr-1" /> Уредници</TabsTrigger>}
          </TabsList>

          <TabsContent value="articles">
            {/* Actions */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-serif font-bold text-foreground">
                {role === "lektor" ? "Објављени чланци — лектура" : "Чланци"}
              </h2>
              {role !== "lektor" && (
                <Button onClick={() => { resetForm(); setShowForm(true); }}>
                  <Plus className="h-4 w-4 mr-1" /> Нови чланак
                </Button>
              )}
            </div>

            {/* Form */}
            {showForm && (
              <div className="bg-card rounded-xl border border-border p-6 mb-6">
                <h3 className="font-serif font-bold text-foreground mb-4">
                  {editing ? "Измени чланак" : "Нови чланак"}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1 block">Наслов</label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1 block">Извод</label>
                    <Textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={2} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1 block">Садржај</label>
                    <RichTextEditor
                      value={form.content}
                      onChange={(html) => setForm({ ...form, content: html })}
                      placeholder="Унесите садржај чланка..."
                      minHeight={300}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">Категорија</label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">Слика</label>
                    <div className="flex gap-2">
                      <Input
                        value={form.image_url}
                        onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                        placeholder="URL слике или отпремите..."
                        className="flex-1"
                      />
                      <label className="cursor-pointer">
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        <Button type="button" variant="outline" size="icon" disabled={uploading} asChild>
                          <span>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</span>
                        </Button>
                      </label>
                    </div>
                    {form.image_url && (
                      <div className="mt-2 relative rounded-lg overflow-hidden h-32 bg-muted">
                        <img src={form.image_url} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
                      Објави
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
                      Истакнут
                    </label>
                  </div>
                </div>

                {/* Dialect translation section */}
                <div className="mt-6 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => setShowDialectFields(!showDialectFields)}
                    className="flex items-center gap-2 text-sm font-medium text-accent-foreground hover:text-foreground transition-colors"
                  >
                    <Sparkles className="h-4 w-4 text-accent" />
                    {showDialectFields ? "Сакриј превод на дијалект" : "Прикажи/уреди превод на заплањски дијалект"}
                  </button>
                  {showDialectFields && (
                    <div className="grid grid-cols-1 gap-4 mt-4 bg-accent/5 rounded-lg p-4 border border-accent/20">
                      <p className="text-xs text-muted-foreground">
                        Овде можете ручно уредити или исправити AI-генерисани превод на заплањски дијалект.
                      </p>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Наслов (дијалект)</label>
                        <Input
                          value={form.title_zone1}
                          onChange={(e) => setForm({ ...form, title_zone1: e.target.value })}
                          placeholder="Наслов на заплањском дијалекту..."
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Извод (дијалект)</label>
                        <Textarea
                          value={form.excerpt_zone1}
                          onChange={(e) => setForm({ ...form, excerpt_zone1: e.target.value })}
                          placeholder="Извод на заплањском дијалекту..."
                          rows={2}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Садржај (дијалект)</label>
                        <RichTextEditor
                          value={form.content_zone1}
                          onChange={(html) => setForm({ ...form, content_zone1: html })}
                          placeholder="Садржај на заплањском дијалекту..."
                          minHeight={240}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Button onClick={handleSave}>{editing ? "Сачувај" : "Креирај"}</Button>
                  <Button variant="outline" onClick={resetForm}>Откажи</Button>
                </div>
              </div>
            )}

            {/* Articles list */}
            <div className="space-y-3">
              {articles.map((article) => (
                <div key={article.id} className="bg-card rounded-lg border border-border p-4 flex items-center gap-4">
                  {article.image_url && (
                    <img src={article.image_url} alt="" className="w-16 h-16 rounded object-cover hidden sm:block" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                        {article.category}
                      </span>
                      {article.is_published ? (
                        <Eye className="h-3 w-3 text-cat-tradition" />
                      ) : (
                        <EyeOff className="h-3 w-3 text-muted-foreground" />
                      )}
                      {article.is_featured && <Star className="h-3 w-3 text-accent" />}
                      {article.title_zone1 && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-secondary text-cat-tradition rounded">AI преведено</span>
                      )}
                    </div>
                    <h4 className="font-serif font-bold text-foreground text-sm truncate">{article.title}</h4>
                    <p className="text-xs text-muted-foreground truncate">{article.excerpt}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {role !== "lektor" && (
                      <Button size="sm" variant="ghost" onClick={() => handleTranslate(article)} disabled={translating === article.id}>
                        {translating === article.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleEdit(article)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    {canDeleteArticle(role, user?.id, article) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(article)}
                        aria-label={`Обриши чланак: ${article.title}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {articles.length === 0 && (
                <p className="text-center text-muted-foreground py-12">
                  Нема чланака. Креирајте први чланак!
                </p>
              )}
            </div>
          </TabsContent>

          {/* Sidebar Management Tab */}
          <TabsContent value="sidebar">
            <div className="space-y-8">
              {/* Music Corner Management */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <Music className="h-5 w-5 text-primary" /> Музички угао
                  </h2>
                  <Button onClick={() => { resetMusicForm(); setShowMusicForm(true); }}>
                    <Plus className="h-4 w-4 mr-1" /> Додај песму
                  </Button>
                </div>

                {showMusicForm && (
                  <div className="bg-card rounded-xl border border-border p-6 mb-6">
                    <h3 className="font-serif font-bold text-foreground mb-4">
                      {editingMusic ? "Измени песму" : "Нова песма"}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Наслов</label>
                        <Input value={musicForm.title} onChange={(e) => setMusicForm({ ...musicForm, title: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Наслов (дијалект)</label>
                        <Input value={musicForm.title_dialect} onChange={(e) => setMusicForm({ ...musicForm, title_dialect: e.target.value })} placeholder="Опционо..." />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Опис</label>
                        <Input value={musicForm.description} onChange={(e) => setMusicForm({ ...musicForm, description: e.target.value })} placeholder="Кратак опис..." />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Опис (дијалект)</label>
                        <Input value={musicForm.description_dialect} onChange={(e) => setMusicForm({ ...musicForm, description_dialect: e.target.value })} placeholder="Опционо..." />
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-sm font-medium text-foreground mb-1 block">Аудио фајл</label>
                        <div className="flex gap-2">
                          <Input
                            value={musicForm.audio_url}
                            onChange={(e) => setMusicForm({ ...musicForm, audio_url: e.target.value })}
                            placeholder="URL аудио фајла или отпремите..."
                            className="flex-1"
                          />
                          <label className="cursor-pointer">
                            <input type="file" accept="audio/*" className="hidden" onChange={handleAudioUpload} />
                            <Button type="button" variant="outline" size="icon" disabled={uploadingAudio} asChild>
                              <span>{uploadingAudio ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}</span>
                            </Button>
                          </label>
                        </div>
                        {musicForm.audio_url && (
                          <audio controls className="mt-2 w-full" src={musicForm.audio_url} />
                        )}
                      </div>
                      <div>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={musicForm.is_active} onChange={(e) => setMusicForm({ ...musicForm, is_active: e.target.checked })} />
                          Активна (приказује се на порталу)
                        </label>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button onClick={handleSaveMusic}>{editingMusic ? "Сачувај" : "Додај"}</Button>
                      <Button variant="outline" onClick={resetMusicForm}>Откажи</Button>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {musicTracks.map((track) => (
                    <div key={track.id} className="bg-card rounded-lg border border-border p-4 flex items-center gap-4">
                      <Music className="h-8 w-8 text-primary flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-serif font-bold text-foreground text-sm truncate">{track.title}</h4>
                          {!track.is_active && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded">Неактивна</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{track.description || "Без описа"}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button size="sm" variant="ghost" onClick={() => handleEditMusic(track)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteMusic(track.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {musicTracks.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">Нема додатих песама.</p>
                  )}
                </div>
              </div>

              {/* On This Day Management */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-accent" /> На данашњи дан
                  </h2>
                  <Button onClick={() => { resetEventForm(); setShowEventForm(true); }}>
                    <Plus className="h-4 w-4 mr-1" /> Додај догађај
                  </Button>
                </div>

                {showEventForm && (
                  <div className="bg-card rounded-xl border border-border p-6 mb-6">
                    <h3 className="font-serif font-bold text-foreground mb-4">
                      {editingEvent ? "Измени догађај" : "Нови догађај"}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Месец</label>
                        <Select value={String(eventForm.month)} onValueChange={(v) => setEventForm({ ...eventForm, month: Number(v) })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["Јануар","Фебруар","Март","Април","Мај","Јун","Јул","Август","Септембар","Октобар","Новембар","Децембар"].map((m, i) => (
                              <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Дан</label>
                        <Input type="number" min={1} max={31} value={eventForm.day} onChange={(e) => setEventForm({ ...eventForm, day: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">Година</label>
                        <Input value={eventForm.year_text} onChange={(e) => setEventForm({ ...eventForm, year_text: e.target.value })} placeholder="нпр. 1878 или XIX век" />
                      </div>
                      <div className="md:col-span-3">
                        <label className="text-sm font-medium text-foreground mb-1 block">Текст (стандардни)</label>
                        <Textarea value={eventForm.text_standard} onChange={(e) => setEventForm({ ...eventForm, text_standard: e.target.value })} rows={2} />
                      </div>
                      <div className="md:col-span-3">
                        <label className="text-sm font-medium text-foreground mb-1 block">Текст (дијалект)</label>
                        <Textarea value={eventForm.text_dialect} onChange={(e) => setEventForm({ ...eventForm, text_dialect: e.target.value })} rows={2} placeholder="Опционо — превод на дијалект..." />
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button onClick={handleSaveEvent}>{editingEvent ? "Сачувај" : "Додај"}</Button>
                      <Button variant="outline" onClick={resetEventForm}>Откажи</Button>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {onThisDayEvents.map((ev) => (
                    <div key={ev.id} className="bg-card rounded-lg border border-border p-4 flex items-center gap-4">
                      <div className="text-center flex-shrink-0 w-14">
                        <p className="text-xs font-bold text-accent">{ev.day}.{ev.month}.</p>
                        <p className="text-[10px] text-muted-foreground">{ev.year_text}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">{ev.text_standard}</p>
                        {ev.text_dialect && <p className="text-xs text-muted-foreground truncate italic">{ev.text_dialect}</p>}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button size="sm" variant="ghost" onClick={() => handleEditEvent(ev)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteEvent(ev.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {onThisDayEvents.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">Нема додатих историјских догађаја.</p>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          {role === "admin" && (
            <TabsContent value="editors">
              {/* Pending approval */}
              {pendingUsers.length > 0 && (
                <div className="bg-card rounded-xl border-2 border-accent p-6 mb-6">
                  <h3 className="font-serif font-bold text-foreground mb-4 flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-accent" />
                    Чекају одобрење ({pendingUsers.length})
                  </h3>
                  <div className="space-y-3">
                    {pendingUsers.map((pu) => (
                      <div key={pu.user_id} className="flex items-center justify-between bg-secondary/50 rounded-lg p-3">
                        <div>
                          <p className="font-medium text-foreground text-sm">{pu.display_name || pu.user_id}</p>
                          <span className="text-xs text-muted-foreground">Регистрован корисник — чека одобрење</span>
                        </div>
                        <div className="flex gap-2 items-center">
                          <Select
                            value={approveRoles[pu.user_id] || "editor"}
                            onValueChange={(v) => setApproveRoles({ ...approveRoles, [pu.user_id]: v as "editor" | "lektor" })}
                          >
                            <SelectTrigger className="w-[130px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="editor">Уредник</SelectItem>
                              <SelectItem value="lektor">Лектор</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button size="sm" onClick={() => handleApproveUser(pu.user_id)} disabled={approvingUser === pu.user_id}>
                            {approvingUser === pu.user_id ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <UserCheck className="h-4 w-4 mr-1" />}
                            Одобри
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add user manually */}
              <div className="bg-card rounded-xl border border-border p-6 mb-6">
                <h3 className="font-serif font-bold text-foreground mb-4">Позови корисника по email-у</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Унесите email адресу новог корисника. Добиће позивницу да постави своју лозинку.
                </p>
                <div className="flex gap-2">
                  <Input
                    value={newEditorEmail}
                    onChange={(e) => setNewEditorEmail(e.target.value)}
                    placeholder="email@primer.com"
                    className="max-w-sm"
                  />
                  <Select value={newEditorRole} onValueChange={(v) => setNewEditorRole(v as "editor" | "lektor")}>
                    <SelectTrigger className="w-[130px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="editor">Уредник</SelectItem>
                      <SelectItem value="lektor">Лектор</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={handleAddEditor} disabled={addingEditor}>
                    {addingEditor ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
                    Додај
                  </Button>
                </div>
              </div>

              {/* Current editors */}
              <h3 className="font-serif font-bold text-foreground mb-3">Активни корисници</h3>
              <div className="space-y-3">
                {editors.map((editor) => (
                  <div key={editor.user_id} className="bg-card rounded-lg border border-border p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground text-sm">{editor.display_name || editor.user_id}</p>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        editor.role === "admin" ? "bg-primary/10 text-primary" : editor.role === "lektor" ? "bg-accent/20 text-accent-foreground" : "bg-secondary text-secondary-foreground"
                      }`}>
                        {editor.role === "admin" ? "Администратор" : editor.role === "lektor" ? "Лектор" : "Уредник"}
                      </span>
                    </div>
                    {(editor.role === "editor" || editor.role === "lektor") && editor.user_id !== user?.id && (
                      <Button size="sm" variant="ghost" onClick={() => handleRemoveEditor(editor.user_id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
                {editors.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">Нема корисника са улогама.</p>
                )}
              </div>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
