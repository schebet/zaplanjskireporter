import { Calendar } from "lucide-react";
import { useDialect } from "@/contexts/DialectContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface HistoricalEvent {
  year_text: string;
  text_standard: string;
  text_dialect: string | null;
}

// Fallback events for days without DB entries
const fallbackEvents: HistoricalEvent[] = [
  { year_text: "XIX век", text_standard: "Заплањски крај чува богату традицију", text_dialect: "Заплањски крај чува богату традицију" },
  { year_text: "1878", text_standard: "Почетак модерног развоја јужне Србије", text_dialect: "Почетак модеран развој на јужну Србију" },
];

function getTodayLabel(): string {
  const now = new Date();
  return now.toLocaleDateString("sr-Latn-RS", { day: "numeric", month: "long" });
}

export function OnThisDay() {
  const { dialect } = useDialect();
  const isDialect = dialect === "Заплањски дијалект";
  const [events, setEvents] = useState<HistoricalEvent[]>(fallbackEvents);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      const now = new Date();
      const month = now.getMonth() + 1;
      const day = now.getDate();

      const { data } = await supabase
        .from("sidebar_on_this_day")
        .select("year_text, text_standard, text_dialect")
        .eq("month", month)
        .eq("day", day);

      if (data && data.length > 0) {
        setEvents(data);
      }
      setLoading(false);
    };
    fetchEvents();
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border p-5">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-border">
        <Calendar className="h-4 w-4 text-accent" />
        <h3 className="font-serif font-bold text-sm text-foreground">
          На данашњи дан
        </h3>
        <span className="ml-auto text-xs text-muted-foreground">{getTodayLabel()}</span>
      </div>
      {loading ? (
        <p className="text-xs text-muted-foreground text-center py-4">Учитавање...</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event, i) => (
            <li key={i} className="flex gap-3">
              <span className="text-xs font-bold text-accent whitespace-nowrap mt-0.5">
                {event.year_text}
              </span>
              <p className="text-sm text-foreground leading-snug">
                {isDialect && event.text_dialect ? event.text_dialect : event.text_standard}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
