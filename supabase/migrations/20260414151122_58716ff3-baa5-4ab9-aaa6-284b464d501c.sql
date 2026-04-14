
-- Sidebar music tracks table
CREATE TABLE public.sidebar_music (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  title_dialect TEXT,
  description TEXT,
  description_dialect TEXT,
  audio_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.sidebar_music ENABLE ROW LEVEL SECURITY;

-- Public can read active music
CREATE POLICY "Active music is public"
ON public.sidebar_music FOR SELECT
USING (is_active = true);

-- Admin/editor/lektor can read all music
CREATE POLICY "Staff can read all music"
ON public.sidebar_music FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Admin/editor/lektor can insert
CREATE POLICY "Staff can create music"
ON public.sidebar_music FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Admin/editor/lektor can update
CREATE POLICY "Staff can update music"
ON public.sidebar_music FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Admin/editor/lektor can delete
CREATE POLICY "Staff can delete music"
ON public.sidebar_music FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- On This Day table
CREATE TABLE public.sidebar_on_this_day (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  day INTEGER NOT NULL CHECK (day >= 1 AND day <= 31),
  year_text TEXT NOT NULL,
  text_standard TEXT NOT NULL,
  text_dialect TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.sidebar_on_this_day ENABLE ROW LEVEL SECURITY;

-- Public can read all events
CREATE POLICY "Events are public"
ON public.sidebar_on_this_day FOR SELECT
USING (true);

-- Staff can insert
CREATE POLICY "Staff can create events"
ON public.sidebar_on_this_day FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Staff can update
CREATE POLICY "Staff can update events"
ON public.sidebar_on_this_day FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Staff can delete
CREATE POLICY "Staff can delete events"
ON public.sidebar_on_this_day FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
  OR public.has_role(auth.uid(), 'lektor')
);

-- Timestamp trigger
CREATE TRIGGER update_sidebar_music_updated_at
BEFORE UPDATE ON public.sidebar_music
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sidebar_on_this_day_updated_at
BEFORE UPDATE ON public.sidebar_on_this_day
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Audio files storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('audio-files', 'audio-files', true);

-- Public can read audio files
CREATE POLICY "Audio files are public"
ON storage.objects FOR SELECT
USING (bucket_id = 'audio-files');

-- Staff can upload audio
CREATE POLICY "Staff can upload audio"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'audio-files'
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'lektor')
  )
);

-- Staff can delete audio
CREATE POLICY "Staff can delete audio"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'audio-files'
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'lektor')
  )
);
