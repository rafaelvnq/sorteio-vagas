import { Button } from "@/components/ui/button";
import { fetchDrawingResultsAction } from "@/app/actions/admin";
import { ShieldCheck, History } from "lucide-react";

export default async function AuditoriaPage() {
    const drawingData = await fetchDrawingResultsAction();

    if (!drawingData) {
        return (
            <div className="min-h-screen bg-slate-50 p-8 flex flex-col items-center justify-center text-center space-y-6">
                <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center text-slate-300 border border-slate-100">
                    <History size={40} />
                </div>
                <div className="max-w-md">
                    <h1 className="text-2xl font-bold text-slate-900">Nenhum Sorteio Realizado</h1>
                    <p className="text-slate-500 mt-2">
                        Os resultados e a memória de cálculo aparecerão aqui assim que o administrador consolidar e executar o primeiro sorteio.
                    </p>
                </div>
            </div>
        );
    }

    const { tower, date, seed, results } = drawingData;
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 flex flex-col gap-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Portal de Auditoria</h1>
          <p className="text-slate-500 mt-1">Transparência e Rastreabilidade do Sorteio</p>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" className="text-slate-600">Baixar Relatório (PDF)</Button>
          <Button variant="outline" className="text-slate-600">Exportar (Excel)</Button>
        </div>
      </header>

      <main className="grid grid-cols-1 gap-8">
        
        {/* Info Card */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-8 justify-between">
            <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-slate-500">Torre Referência</span>
                <span className="text-xl font-semibold text-slate-900">{tower}</span>
            </div>
             <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-slate-500">Data / Hora Execução</span>
                <span className="text-xl font-semibold text-slate-900">{new Date(date).toLocaleString('pt-BR')}</span>
            </div>
            <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-slate-500">Semente (Loteria Federal)</span>
                <span className="text-xl font-bold text-amber-600 tracking-widest">{seed}</span>
            </div>
            <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-slate-500">Status</span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100 ring-1 ring-emerald-200 w-fit mt-1">
                    <ShieldCheck size={12} />
                    Finalizado
                </span>
            </div>
        </section>

        {/* Detailed Logs */}
        <section className="bg-white border text-left border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-200 bg-slate-50">
                <h2 className="text-lg font-semibold text-slate-900">Memória de Cálculo e Atribuições</h2>
                <p className="text-sm text-slate-500 mt-1">Acompanhamento auditável passo-a-passo (Método do Corte).</p>
            </div>
            <div className="p-0 overflow-x-auto">
                 <table className="w-full text-sm text-left">
                     <thead className="text-xs text-slate-500 uppercase bg-white border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 font-medium">Ordem</th>
                            <th className="px-6 py-4 font-medium">ID Auditoria</th>
                            <th className="px-6 py-4 font-medium">Prioridade / Rodada</th>
                            <th className="px-6 py-4 font-medium">Vaga Alocada</th>
                            <th className="px-6 py-4 font-medium">Log de Execução</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                         {results.map((res: any, index: number) => (
                             <tr key={res.auditId} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-3 text-slate-400 font-black text-xs">{index + 1}</td>
                                <td className="px-6 py-3 font-bold text-slate-900 font-mono text-[13px]">{res.auditId}</td>
                                <td className="px-6 py-3">
                                     <span className="text-[10px] font-black uppercase text-slate-500 bg-slate-100 px-2 py-0.5 rounded ring-1 ring-slate-200">
                                        RODADA {res.round} - {res.category}
                                     </span>
                                </td>
                                <td className="px-6 py-3 font-black text-amber-600 text-lg">#{res.vaga}</td>
                                <td className="px-6 py-3 text-[11px] text-slate-500 font-medium leading-relaxed max-w-sm">
                                    {res.logs.map((log: string, i: number) => (
                                        <div key={i} className="flex gap-2">
                                            <span className="text-amber-400">•</span>
                                            {log}
                                        </div>
                                    ))}
                                </td>
                             </tr>
                         ))}
                     </tbody>
                 </table>
            </div>
        </section>
      </main>
    </div>
  );
}
