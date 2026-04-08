import { useState } from "react";
import { Menu, X, Globe, Settings, UserCircle } from "lucide-react";
import splashLogo from "@/assets/splash-logo.png";
import { Link, useSearchParams } from "react-router-dom";
import { Category, DialectZone } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useDialect } from "@/contexts/DialectContext";
import { useAuth } from "@/hooks/useAuth";

const categories: { name: Category; colorClass: string }[] = [
  { name: "Вести", colorClass: "text-cat-news hover:text-cat-news/80" },
  { name: "Култура", colorClass: "text-cat-culture hover:text-cat-culture/80" },
  { name: "Традиција", colorClass: "text-cat-tradition hover:text-cat-tradition/80" },
  { name: "Догађаји", colorClass: "text-cat-events hover:text-cat-events/80" },
  { name: "Природа", colorClass: "text-cat-nature hover:text-cat-nature/80" },
  { name: "Спорт", colorClass: "text-cat-sport hover:text-cat-sport/80" },
  { name: "Белосветске вести", colorClass: "text-cat-world hover:text-cat-world/80" },
];

const dialects: DialectZone[] = ["Стандардни српски", "Заплањски дијалект"];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { dialect, setDialect, t } = useDialect();
  const { user, role } = useAuth();
  const [searchParams] = useSearchParams();
  const activeCategory = searchParams.get("category");

  return (
    <header className="bg-card border-b border-border">
      <div className="accent-border-strip" />
      <div className="container mx-auto px-4">
        {/* Top bar */}
        <div className="flex items-center justify-between py-4">
          <Link to="/" className="relative flex items-center justify-center">
            <img
              src={splashLogo}
              alt=""
              className="absolute inset-0 w-full h-full object-contain scale-[5.4] opacity-90 pointer-events-none"
              style={{ filter: "drop-shadow(0 0 18px hsla(45, 93%, 55%, 0.45))" }}
              width={200}
              height={200}
            />
            <div className="relative z-10 text-center py-1 px-4">
              <h1 className="text-2xl md:text-3xl font-serif font-black text-foreground leading-none">
                Заплање
              </h1>
              <p className="text-[10px] md:text-xs font-sans font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {t("Локални портал")}
              </p>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg p-1" style={{ backgroundColor: "hsla(45, 93%, 55%, 0.15)" }}>
              <Globe className="h-4 w-4 mr-1" style={{ color: "hsl(45, 93%, 45%)" }} />
              {dialects.map((d) => (
                <button
                  key={d}
                  onClick={() => setDialect(d)}
                  className={cn(
                    "px-3 py-1 text-xs font-bold rounded-md transition-colors",
                    dialect === d
                      ? "text-foreground shadow-sm"
                      : "hover:text-foreground"
                  )}
                  style={dialect === d
                    ? { backgroundColor: "hsl(45, 93%, 55%)", color: "hsl(213, 52%, 15%)" }
                    : { color: "hsl(45, 80%, 40%)" }
                  }
                >
                  {d}
                </button>
              ))}
            </div>
            {user && (role === "admin" || role === "editor" || role === "lektor") ? (
              <div className="flex items-center gap-2">
                <Link to="/admin" className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                  <Settings className="h-4 w-4" /> CMS
                </Link>
                <Link to="/profile" className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                  <UserCircle className="h-4 w-4" /> Профил
                </Link>
              </div>
            ) : (
              <Link to="/login" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                Пријава
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Category nav - desktop */}
        <nav className="hidden md:flex items-center justify-end gap-6 pb-3">
          <Link
            to="/"
            className={cn(
              "text-sm font-semibold transition-colors",
              !activeCategory ? "text-primary underline underline-offset-4" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t("Све")}
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/?category=${encodeURIComponent(cat.name)}`}
              className={cn(
                "text-sm font-semibold transition-colors",
                activeCategory === cat.name
                  ? cn(cat.colorClass, "underline underline-offset-4")
                  : cat.colorClass
              )}
            >
              {t(cat.name)}
            </Link>
          ))}
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden pb-4 space-y-3">
            <nav className="flex flex-col gap-2">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "text-sm font-semibold py-1",
                  !activeCategory ? "text-primary" : "text-muted-foreground"
                )}
              >
                {t("Све")}
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.name}
                  to={`/?category=${encodeURIComponent(cat.name)}`}
                  onClick={() => setMobileOpen(false)}
                  className={cn("text-sm font-semibold py-1", cat.colorClass)}
                >
                  {t(cat.name)}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-1 rounded-lg p-1 w-fit" style={{ backgroundColor: "hsla(45, 93%, 55%, 0.15)" }}>
              <Globe className="h-4 w-4 mr-1" style={{ color: "hsl(45, 93%, 45%)" }} />
              {dialects.map((d) => (
                <button
                  key={d}
                  onClick={() => setDialect(d)}
                  className={cn(
                    "px-3 py-1 text-xs font-bold rounded-md transition-colors",
                    dialect === d
                      ? "shadow-sm"
                      : ""
                  )}
                  style={dialect === d
                    ? { backgroundColor: "hsl(45, 93%, 55%)", color: "hsl(213, 52%, 15%)" }
                    : { color: "hsl(45, 80%, 40%)" }
                  }
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
