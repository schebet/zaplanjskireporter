import { Calendar } from "lucide-react";
import { useDialect } from "@/contexts/DialectContext";

interface HistoricalEvent {
  year: string;
  text: string;
  textDialect: string;
}

// Sample historical events for each day (keyed by MM-DD)
const historicalEvents: Record<string, HistoricalEvent[]> = {
  "01-01": [
    { year: "1878", text: "Ослобођење Ниша од Турака", textDialect: "Ослобођење Ниш од Турци" },
  ],
  "01-27": [
    { year: "1944", text: "Формирана прва партизанска чета у Заплању", textDialect: "Направена прва партизанска чета у Заплање" },
  ],
  "03-15": [
    { year: "1827", text: "Рођен Стеван Сремац, познати писац из Ниша", textDialect: "Родил се Стеван Сремац, познати писац из Ниш" },
  ],
  "04-07": [
    { year: "1941", text: "Бомбардовање Београда у Другом светском рату", textDialect: "Бомбардовање Београд у Други светски рат" },
    { year: "1868", text: "Основана прва школа у Гаџином Хану", textDialect: "Направена прва школа у Гаџин Ан" },
  ],
  "05-09": [
    { year: "1945", text: "Дан победе над фашизмом", textDialect: "Дан победа над фашизам" },
  ],
  "06-28": [
    { year: "1389", text: "Бој на Косову – Видовдан", textDialect: "Бој на Косово – Видовдан" },
  ],
  "09-01": [
    { year: "1880", text: "Отворена прва школа у Заплању", textDialect: "Отворена прва школа у Заплање" },
  ],
  "10-21": [
    { year: "1944", text: "Ослобођење Београда", textDialect: "Ослобођење Београд" },
  ],
  "11-11": [
    { year: "1918", text: "Крај Првог светског рата", textDialect: "Крај на Први светски рат" },
  ],
};

// Fallback events for days without specific entries
const fallbackEvents: HistoricalEvent[] = [
  { year: "XIX век", text: "Заплањски крај чува богату традицију", textDialect: "Заплањски крај чува богату традицију" },
  { year: "1878", text: "Почетак модерног развоја јужне Србије", textDialect: "Почетак модеран развој на јужну Србију" },
];

function getTodayKey(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${mm}-${dd}`;
}

function getTodayLabel(): string {
  const now = new Date();
  return now.toLocaleDateString("sr-Latn-RS", { day: "numeric", month: "long" });
}

export function OnThisDay() {
  const { dialect } = useDialect();
  const key = getTodayKey();
  const events = historicalEvents[key] || fallbackEvents;
  const isDialect = dialect === "Заплањски дијалект";

  return (
    <div className="bg-card rounded-lg border border-border p-5">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-border">
        <Calendar className="h-4 w-4 text-accent" />
        <h3 className="font-serif font-bold text-sm text-foreground">
          {isDialect ? "На данашњи дан" : "На данашњи дан"}
        </h3>
        <span className="ml-auto text-xs text-muted-foreground">{getTodayLabel()}</span>
      </div>
      <ul className="space-y-3">
        {events.map((event, i) => (
          <li key={i} className="flex gap-3">
            <span className="text-xs font-bold text-accent whitespace-nowrap mt-0.5">
              {event.year}
            </span>
            <p className="text-sm text-foreground leading-snug">
              {isDialect ? event.textDialect : event.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
