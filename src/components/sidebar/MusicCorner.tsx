import { Music } from "lucide-react";
import { useDialect } from "@/contexts/DialectContext";
import { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AudioTrack {
  id: string;
  title: string;
  title_dialect: string | null;
  description: string | null;
  description_dialect: string | null;
  audio_url: string;
}

export function MusicCorner() {
  const { dialect } = useDialect();
  const isDialect = dialect === "Заплањски дијалект";
  const [isPlaying, setIsPlaying] = useState(false);
  const [track, setTrack] = useState<AudioTrack | null>(null);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const fetchTrack = async () => {
      const { data } = await supabase
        .from("sidebar_music")
        .select("id, title, title_dialect, description, description_dialect, audio_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      setTrack(data);
      setLoading(false);
    };
    fetchTrack();
  }, []);

  const togglePlay = () => {
    if (!audioRef.current || !track) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="rounded-lg overflow-hidden border border-border">
      <div className="bg-primary px-4 py-3 flex items-center gap-2">
        <Music className="h-5 w-5 text-primary-foreground" />
        <h3 className="font-serif font-bold text-primary-foreground text-sm">
          {isDialect ? "Музички угал" : "Музички угао"}
        </h3>
      </div>
      <div className="bg-card p-4">
        {loading ? (
          <p className="text-xs text-muted-foreground text-center py-4">Учитавање...</p>
        ) : !track ? (
          <p className="text-xs text-muted-foreground text-center italic py-4">
            {isDialect ? "Нема додатог аудио фајла" : "Нема додатог аудио фајла"}
          </p>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-3">
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-accent-foreground hover:bg-accent/80 transition-colors flex-shrink-0"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {isDialect && track.title_dialect ? track.title_dialect : track.title}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {isDialect && track.description_dialect ? track.description_dialect : (track.description || "")}
                </p>
              </div>
              <Volume2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>

            <div className="flex items-end gap-[2px] h-8 px-1">
              {Array.from({ length: 32 }).map((_, i) => {
                const height = Math.max(4, Math.sin(i * 0.5) * 20 + Math.random() * 12);
                return (
                  <div
                    key={i}
                    className="flex-1 bg-accent/40 rounded-sm transition-all"
                    style={{ height: `${height}px` }}
                  />
                );
              })}
            </div>

            <audio
              ref={audioRef}
              src={track.audio_url}
              onEnded={() => setIsPlaying(false)}
            />
          </>
        )}
      </div>
    </div>
  );
}
