import { Music } from "lucide-react";
import { useDialect } from "@/contexts/DialectContext";
import { useState, useRef } from "react";
import { Play, Pause, Volume2 } from "lucide-react";

interface AudioTrack {
  title: string;
  titleDialect: string;
  description: string;
  descriptionDialect: string;
  // Using a publicly available Serbian folk music embed or placeholder
  src: string;
}

const tracks: AudioTrack[] = [
  {
    title: "Заплањска народна песма",
    titleDialect: "Заплањска народна песма",
    description: "Традиционална мелодија из заплањског краја",
    descriptionDialect: "Традиционална мелодија из заплањски крај",
    src: "",
  },
];

export function MusicCorner() {
  const { dialect } = useDialect();
  const isDialect = dialect === "Заплањски дијалект";
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const track = tracks[0];

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="rounded-lg overflow-hidden border border-border">
      {/* Header */}
      <div className="bg-primary px-4 py-3 flex items-center gap-2">
        <Music className="h-5 w-5 text-primary-foreground" />
        <h3 className="font-serif font-bold text-primary-foreground text-sm">
          {isDialect ? "Музички угал" : "Музички угао"}
        </h3>
      </div>
      {/* Body */}
      <div className="bg-card p-4">
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-accent-foreground hover:bg-accent/80 transition-colors flex-shrink-0"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {isDialect ? track.titleDialect : track.title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {isDialect ? track.descriptionDialect : track.description}
            </p>
          </div>
          <Volume2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        </div>

        {/* Waveform visualization placeholder */}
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

        <p className="text-[10px] text-muted-foreground mt-3 text-center italic">
          {isDialect
            ? "Додајте аудио фајлове у базу за пуштање"
            : "Додајте аудио фајлове у базу за репродукцију"}
        </p>

        {/* Hidden audio element */}
        <audio
          ref={audioRef}
          onEnded={() => setIsPlaying(false)}
        />
      </div>
    </div>
  );
}
