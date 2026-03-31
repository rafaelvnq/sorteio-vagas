"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { residentLogin, adminLogin } from "@/app/actions/login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, User, CheckCircle2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useEffect } from "react";

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginType, setLoginType] = useState<"resident" | "admin">("resident");
  const [towers, setTowers] = useState<{ name: string }[]>([]);

  useEffect(() => {
    const fetchTowers = async () => {
      const supabase = createClient();
      const { data } = await supabase.from('towers').select('name');
      if (data) setTowers(data);
    };
    fetchTowers();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    if (loginType === "resident") {
      const tower = formData.get("tower") as string;
      const apartment = formData.get("apartment") as string;
      const code = formData.get("code") as string;
      const result = await residentLogin(tower, apartment, code);
      if (result.success) {
        router.push("/dashboard");
      } else {
        setError(result.message);
        setLoading(false);
      }
    } else {
      const password = formData.get("password") as string;
      const result = await adminLogin(password);
      if (result.success) {
        router.push("/dashboard");
      } else {
        setError(result.message);
        setLoading(false);
      }
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-slate-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-500 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-slate-400 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-md bg-white border border-slate-200 shadow-2xl rounded-[2rem] p-10 relative z-10 transition-all duration-500">
        <div className="mb-10 text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-blue-600 font-black text-xl mb-4">
             <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white">
                <CheckCircle2 size={24} />
             </div>
             <span>SorteioVagas</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {loginType === "resident" ? "Acesso do Morador" : "Painel da Gestão"}
          </h1>
          <p className="text-slate-500">
             {loginType === "resident" 
               ? "Insira o código enviado para seu e-mail." 
               : "Acesso restrito para administradores do sorteio."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-5">
            {loginType === "resident" ? (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="tower" className="text-slate-600 font-bold ml-1">Torre / Bloco</Label>
                  <select
                    id="tower"
                    name="tower"
                    required
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                  >
                    <option value="">Selecione...</option>
                    {towers.map(t => (
                      <option key={t.name} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="apartment" className="text-slate-600 font-bold ml-1">Número do Apartamento</Label>
                  <Input
                    id="apartment"
                    name="apartment"
                    type="text"
                    required
                    placeholder="Ex: 101"
                    className="h-12 border-slate-200 focus:ring-blue-500 rounded-xl"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="code" className="text-slate-600 font-bold ml-1">Código de 6 Caracteres</Label>
                  <Input
                    id="code"
                    name="code"
                    type="password"
                    required
                    maxLength={6}
                    placeholder="******"
                    className="h-12 border-slate-200 focus:ring-blue-500 rounded-xl uppercase tracking-widest font-mono text-center text-lg"
                  />
                </div>
              </>
            ) : (
              <div className="grid gap-2">
                <Label htmlFor="password" className="text-slate-600 font-bold ml-1">Senha de Administração</Label>
                <div className="relative">
                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        required
                        placeholder="••••••••"
                        className="h-14 pl-12 border-slate-200 focus:ring-slate-900 rounded-xl"
                    />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100 font-medium">
              ⚠️ {error}
            </div>
          )}

          <div className="space-y-4">
              <Button 
                type="submit" 
                className={cn(
                    "w-full h-14 rounded-2xl text-lg font-bold shadow-xl transition-all active:scale-95",
                    loginType === 'resident' 
                        ? "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20" 
                        : "bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20"
                )} 
                disabled={loading}
              >
                {loading ? "Verificando..." : "Entrar no Sistema"}
              </Button>

              <button
                type="button"
                onClick={() => setLoginType(loginType === "resident" ? "admin" : "resident")}
                className="w-full text-center text-sm font-bold text-slate-400 hover:text-slate-600 py-2 transition-colors"
              >
                {loginType === "resident" ? (
                  <span className="flex items-center justify-center gap-2">
                    <Lock size={14} /> Acesso Administrativo
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <User size={14} /> Acesso do Morador
                  </span>
                )}
              </button>
          </div>
        </form>
      </div>

      <footer className="absolute bottom-6 w-full text-center text-slate-400 text-xs font-medium">
          &copy; 2026 Sistema de Sorteio Auditável - Todos os direitos reservados.
      </footer>
    </main>
  );
}
