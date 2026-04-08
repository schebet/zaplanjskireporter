import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { LogIn, UserPlus, Clock } from "lucide-react";

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp, signOut, role, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in with a role
  useEffect(() => {
    if (user && role) {
      navigate("/admin");
    }
  }, [user, role, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Успешно логовање!");
        // Role-based redirect handled by useEffect above
      }
    } else {
      const { error } = await signUp(email, password, displayName);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Регистрација успешна! Администратор ће вам одобрити приступ.");
      }
    }
    setLoading(false);
  };

  // Show pending approval screen for logged-in users without roles
  if (user && !role && !authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-serif font-black text-foreground">Заплање</h1>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mt-1">
              CMS Портал
            </p>
          </div>
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-serif font-bold text-foreground mb-2">Чека се одобрење</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Ваш налог је регистрован. Администратор треба да одобри ваш приступ.
            </p>
            <Button variant="outline" onClick={signOut} className="w-full">
              Одјави се
            </Button>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-4">
            <a href="/" className="hover:text-foreground transition-colors">
              ← Назад на портал
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-black text-foreground">Заплање</h1>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mt-1">
            CMS Портал
          </p>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <div className="flex gap-2 mb-6">
            <Button
              variant={isLogin ? "default" : "outline"}
              className="flex-1"
              onClick={() => setIsLogin(true)}
            >
              <LogIn className="h-4 w-4 mr-2" /> Логовање
            </Button>
            <Button
              variant={!isLogin ? "default" : "outline"}
              className="flex-1"
              onClick={() => setIsLogin(false)}
            >
              <UserPlus className="h-4 w-4 mr-2" /> Регистрација
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">
                  Име и презиме
                </label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Марко Марковић"
                  required={!isLogin}
                />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@primer.com"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Лозинка</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Молимо сачекајте..." : isLogin ? "Пријави се" : "Региструј се"}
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

export default Login;
