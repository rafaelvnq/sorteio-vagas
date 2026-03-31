import { verifySession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Progress } from "@/components/ui/progress";
import { Building2, Users, CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function GlobalDashboardPage() {
  const session = await verifySession();
  const supabase = await createClient();

  // Fetch Stats
  // 1. Condominio/Tower Info
  const { data: settings } = await supabase.from('app_settings').select('value').eq('key', 'condo_name').single();
  const { data: towers } = await supabase.from('towers').select('*');
  const tower = { name: settings?.value || 'Condomínio não configurado', total_units: 0 };

  // 2. Progress Stats
  const { count: totalUnits } = await supabase.from('units').select('*', { count: 'exact', head: true });
  
  // Units with at least one preference
  const { data: prefUnits } = await supabase.from('preferences').select('unit_id');
  const completedCount = prefUnits ? new Set(prefUnits.map((p: any) => p.unit_id)).size : 0;
  
  const totalCount = Number(totalUnits) || 1; // avoid division by zero
  const percentage = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Monitoramento em Tempo Real</h1>
          <p className="text-slate-500 mt-2 text-lg">Acompanhe o progresso das escolhas de vagas do {tower.name}.</p>
        </div>
        <div className="bg-blue-600 px-4 py-2 rounded-lg text-white font-semibold flex items-center gap-2 text-sm shadow-lg shadow-blue-600/20">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          Sistema Ativo
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-5">
           <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
              <Building2 size={24} />
           </div>
           <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Torres</p>
              <p className="text-2xl font-bold text-slate-900">{towers?.length || 0}</p>
           </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-5">
           <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
              <Users size={24} />
           </div>
           <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Total de Unidades</p>
              <p className="text-2xl font-bold text-slate-900">{totalCount}</p>
           </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm flex items-center gap-5 ring-1 ring-blue-50">
           <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <CheckCircle2 size={24} />
           </div>
           <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Já Escolheram</p>
              <p className="text-2xl font-bold text-blue-700">{completedCount}</p>
           </div>
        </div>
      </div>

      {/* Progress Section */}
      <div className="bg-white p-10 rounded-3xl border border-slate-200 shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
            <PieChart size={160} />
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div className="space-y-2 max-w-md">
            <h2 className="text-2xl font-bold text-slate-900">Engajamento Geral</h2>
            <p className="text-slate-500">
                O sorteio será realizado assim que todas as unidades concluírem suas escolhas ou o prazo administrativo expirar.
            </p>
          </div>
          <div className="text-right">
              <span className="text-5xl font-black text-blue-600">{percentage}%</span>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-tighter">Concluído</p>
          </div>
        </div>

        <div className="space-y-4">
            <Progress value={percentage} className="h-4 bg-slate-100" />
            <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                <span>Início</span>
                <span>Meta: 100%</span>
            </div>
        </div>
      </div>

      {/* Dynamic CTA */}
      <div className="bg-slate-900 p-8 rounded-2xl text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="flex items-center gap-4 text-center md:text-left">
              <div className="hidden md:flex w-12 h-12 bg-white/10 rounded-full items-center justify-center">
                  <ArrowRight size={24} className="text-blue-400" />
              </div>
              <div>
                  <h3 className="text-xl font-bold">O que você deseja fazer agora?</h3>
                  <p className="text-slate-400">Siga para a sua área de atuação no sistema.</p>
              </div>
          </div>
          {session?.role === 'admin' ? (
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8">
                  <Link href="/admin/dashboard">Ir para Painel de Controle</Link>
              </Button>
          ) : (
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8">
                  <Link href="/morador/preferencias">Cadastrar Minhas Preferências</Link>
              </Button>
          )}
      </div>
    </div>
  );
}

const PieChart = ({ size, className }: { size: number, className?: string }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
        <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
);
