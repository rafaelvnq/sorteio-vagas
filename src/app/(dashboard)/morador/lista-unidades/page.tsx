"use client";

import { useState, useEffect, useMemo, useDeferredValue } from "react";
import { createClient } from "@/lib/supabase/client";
import { Search, Users, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function ListaUnidadesPage() {
  const [units, setUnits] = useState<any[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    const fetchUnits = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('units')
        .select(`
          id,
          audit_id,
          apartment_number,
          category,
          towers(name)
        `)
        .order('audit_id', { ascending: true }); // Audit ID order for easier verification
      
      if (data) setUnits(data);
      setIsFetching(false);
    };
    fetchUnits();
  }, []);

  const filteredUnits = useMemo(() => {
    const searchLower = deferredSearch.toLowerCase();
    return units.filter(u => 
      u.audit_id.toLowerCase().includes(searchLower) ||
      u.apartment_number.toLowerCase().includes(searchLower) ||
      u.towers?.name?.toLowerCase().includes(searchLower)
    );
  }, [units, deferredSearch]);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-black uppercase tracking-widest">
            <ShieldCheck size={12} />
            Lista de Pré-Classificação Auditável
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Lista Geral de Unidades</h1>
            <p className="text-slate-500 mt-2 max-w-2xl">
              Confira abaixo todas as unidades aptas a participar do sorteio. Cada unidade possui um <b>ID de Auditoria</b> único para garantir a transparência do processo.
            </p>
          </div>
        </div>
        
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <Input 
            placeholder="Buscar por ID ou Apto..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 bg-white border-slate-200 rounded-xl shadow-sm focus:ring-amber-500"
          />
        </div>
      </header>

      {isFetching ? (
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-32 flex flex-col items-center justify-center space-y-6">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Carregando lista de IDs...</p>
        </div>
      ) : units.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-24 text-center space-y-6">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto">
            <Users size={40} />
          </div>
          <div>
            <p className="text-slate-900 font-bold text-lg">Aguardando Consolidação</p>
            <p className="text-slate-500 italic max-w-sm mx-auto mt-1">A lista geral de participantes ainda está sendo processada pela administração do condomínio.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {filteredUnits.map((unit) => (
            <div key={unit.id} className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-400 transition-all hover:shadow-md group">
              <div className="flex justify-between items-start mb-4">
                <div className="px-3 py-1 rounded-lg bg-slate-100 text-slate-900 text-xs font-black font-mono tracking-wider ring-1 ring-slate-200">
                  ID: {unit.audit_id}
                </div>
                <span className={cn(
                    "px-2 py-0.5 rounded-full text-[9px] font-black uppercase ring-1 shadow-sm",
                    unit.category === 'PCD' ? 'bg-purple-50 text-purple-700 ring-purple-100' : 
                    unit.category === 'Idoso' ? 'bg-amber-50 text-amber-700 ring-amber-100' : 
                    'bg-slate-50 text-slate-500 ring-slate-200'
                )}>
                  {unit.category}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black">
                  #{unit.apartment_number}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Torre {unit.towers?.name || '-'}</p>
                  <p className="text-[10px] uppercase font-black text-slate-400 tracking-tighter">Participante Confirmado</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredUnits.length === 0 && !isFetching && units.length > 0 && (
        <div className="text-center py-20">
          <p className="text-slate-400 font-medium">Nenhuma unidade encontrada com "{search}"</p>
        </div>
      )}
    </div>
  );
}
