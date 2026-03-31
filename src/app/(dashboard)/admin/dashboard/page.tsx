import { createClient } from "@/lib/supabase/server";
import { AdminControls } from "@/components/admin/admin-controls";
import { 
    Users, 
    Layers, 
    MailCheck, 
    Search,
    Filter,
    ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // 1. Fetch Stats
  const { count: totalUnits } = await supabase.from('units').select('*', { count: 'exact', head: true });
  const { count: totalSpots } = await supabase.from('spots').select('*', { count: 'exact', head: true });
  const { count: codesSent } = await supabase.from('units').select('*', { count: 'exact', head: true }).not('auth_code_hash', 'is', null);
  
  // 2. Fetch Lists
  const { data: towers } = await supabase.from('towers').select('id, name');
  const { data: units } = await supabase.from('units').select('id, apartment_number, email, category, auth_code_hash, towers(name)').order('apartment_number');

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">Gestão do Sorteio</h1>
          <p className="text-slate-500 mt-2 text-lg font-medium">Controle de unidades, senhas e execução do evento.</p>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        {/* Realtime Controls */}
        <aside className="lg:col-span-1">
            <AdminControls towers={towers || []} />
        </aside>

        {/* Main Dashboard Area */}
        <section className="lg:col-span-3 space-y-10">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-blue-200 transition-all">
                     <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-blue-500 transition-colors">
                        <Users size={24} />
                     </div>
                     <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Unidades Totais</span>
                        <span className="text-4xl font-extrabold text-slate-900">{totalUnits || 0}</span>
                     </div>
                 </div>
                 <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-3 group hover:border-blue-200 transition-all">
                     <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-blue-500 transition-colors">
                        <Layers size={24} />
                     </div>
                     <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vagas Cadastradas</span>
                        <span className="text-4xl font-extrabold text-slate-900">{totalSpots || 0}</span>
                     </div>
                 </div>
                 <div className="bg-white p-8 rounded-3xl border border-blue-50 shadow-sm flex flex-col gap-3 ring-1 ring-blue-50/50">
                     <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                        <MailCheck size={24} />
                     </div>
                     <div className="flex flex-col">
                        <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Senhas Ativas</span>
                        <span className="text-4xl font-extrabold text-blue-700">{codesSent || 0}</span>
                     </div>
                 </div>
            </div>

            {/* Units Table Section */}
            <div className="bg-white border border-slate-200 rounded-[2rem] shadow-sm overflow-hidden flex flex-col">
                <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6 bg-slate-50/30">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center border border-slate-100">
                            <ClipboardList size={20} className="text-slate-900" />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900">Listagem Geral de Auditoria</h2>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-[10px] text-slate-400 font-black uppercase bg-slate-50 border-b border-slate-100 tracking-tighter">
                            <tr>
                                <th className="px-8 py-5">Torre / Bloco</th>
                                <th className="px-8 py-5">Apartamento</th>
                                <th className="px-8 py-5">E-mail</th>
                                <th className="px-8 py-5">Categoria</th>
                                <th className="px-8 py-5 text-right">Status Senha</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(!units || units.length === 0) ? (
                                <tr>
                                    <td colSpan={5} className="px-8 py-20 text-center text-slate-400 font-medium italic">
                                        Nenhuma unidade cadastrada no sistema. <br/> 
                                        Configure o Condomínio e Adicione unidades para vê-las aqui.
                                    </td>
                                </tr>
                            ) : (
                                units.map((unit: any) => (
                                    <tr key={unit.id} className="group hover:bg-slate-50/50 transition-all duration-300">
                                        <td className="px-8 py-5 font-bold text-slate-900">
                                            {unit.towers?.name || '---'}
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className="font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-lg">
                                                {unit.apartment_number}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-slate-500 font-medium">
                                            {unit.email}
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className={cn(
                                                "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ring-1",
                                                unit.category === 'PCD' ? 'bg-purple-50 text-purple-700 ring-purple-100' : 
                                                unit.category === 'Idoso' ? 'bg-amber-50 text-amber-700 ring-amber-100' : 
                                                'bg-slate-50 text-slate-600 ring-slate-100'
                                            )}>
                                                {unit.category}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            {unit.auth_code_hash ? 
                                                <div className="flex items-center justify-end gap-2 text-emerald-600 font-black text-[10px] uppercase">
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                                    Disparada
                                                </div> : 
                                                <div className="text-slate-300 font-bold text-[10px] uppercase">Pendente</div>
                                            }
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
      </main>
    </div>
  );
}
