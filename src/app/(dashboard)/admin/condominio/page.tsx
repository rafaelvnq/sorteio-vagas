"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Save, Building2, TrendingUp, Info } from "lucide-react";
import { saveTowersAction, fetchTowersWithStatsAction } from "@/app/actions/admin";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface TowerEntry {
  id?: string;
  name: string;
  unit_count: number;
  spot_count: number; // Added spot_count
  reserved_pcd: number;
  reserved_elderly: number;
  registered_total?: number;
  registered_pcd?: number;
  registered_elderly?: number;
  registered_spots?: number; // Added registered_spots
}

export default function ConfigurarCondominioPage() {
  const [condoName, setCondoName] = useState("");
  const [towers, setTowers] = useState<TowerEntry[]>([]);
  const [loading, setLoading] = useState(true); // Default to true
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      const supabase = createClient();
      
      // 1. Fetch Condo Name
      const { data: settings } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'condo_name')
        .single();
      
      if (settings) setCondoName(settings.value);

      const result = await fetchTowersWithStatsAction();
      
      if (result.success) {
        setTowers((result.data || []).map((t: any) => ({
          id: t.id,
          name: t.name,
          unit_count: t.total_units || 0,
          spot_count: t.total_spots || 0,
          reserved_pcd: t.reserved_pcd || 0,
          reserved_elderly: t.reserved_elderly || 0,
          registered_total: t.registered_total || 0,
          registered_pcd: t.registered_pcd || 0,
          registered_elderly: t.registered_elderly || 0,
          registered_spots: t.registered_spots || 0,
        })));
      } else {
        toast.error(`Erro ao carregar torres: ${result.error}`);
        setTowers([]);
      }
      setLoading(false);
    };
    fetchConfig();
  }, []);

  const addTower = () => {
    setTowers([...towers, { 
        name: `Torre ${towers.length + 1}`, 
        unit_count: 0,
        spot_count: 0,
        reserved_pcd: 0,
        reserved_elderly: 0
    }]);
  };

  const removeTower = (index: number) => {
    setTowers(towers.filter((_, i) => i !== index));
  };

  const updateTower = (index: number, field: keyof TowerEntry, value: string | number) => {
    const newTowers = [...towers];
    newTowers[index] = { ...newTowers[index], [field]: value };
    setTowers(newTowers);
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await saveTowersAction(condoName, towers.map(t => ({
        ...t,
        unit_count: t.unit_count,
        spot_count: t.spot_count
    })));
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setSaving(false);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-10 pb-20">
      <header className="flex items-center gap-4">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
          <Building2 size={32} />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Configurar Condomínio</h1>
          <p className="text-slate-700 font-medium">Defina o nome principal e a estrutura de torres e blocos.</p>
        </div>
      </header>

      <section className="bg-white p-8 border border-slate-200 rounded-3xl shadow-sm space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="grid gap-3">
          <Label htmlFor="nome" className="text-lg font-bold text-slate-800">Nome do Condomínio</Label>
          <Input 
            id="nome" 
            value={condoName} 
            onChange={(e) => setCondoName(e.target.value)}
            placeholder="Ex: Residencial Vista Mar" 
            className="h-14 text-lg font-semibold border-slate-200 focus:ring-blue-500 rounded-2xl"
          />
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between border-b pb-4 border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">Estrutura de Torres / Blocos</h2>
            <Button 
                variant="outline" 
                onClick={addTower} 
                className="flex items-center gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 rounded-xl"
            >
              <Plus size={18} /> Adicionar Torre
            </Button>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-3xl overflow-hidden shadow-inner">
            <table className="w-full text-left">
                <thead className="bg-slate-900 text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">
                    <tr>
                        <th className="px-6 py-5">Nome da Torre</th>
                        <th className="px-6 py-5">Total Unidades</th>
                        <th className="px-6 py-5">Total Vagas</th>
                        <th className="px-6 py-5 text-amber-500/80">Vagas Idoso</th>
                        <th className="px-6 py-5 text-purple-500/80">Vagas PCD</th>
                        <th className="px-6 py-5 text-center">Cadastro Geral</th>
                        <th className="px-6 py-5 text-right w-[60px]">Ações</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                        <tr>
                            <td colSpan={7} className="py-24 text-center bg-white">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Carregando Estrutura...</p>
                                </div>
                            </td>
                        </tr>
                    ) : towers.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="py-20 text-center text-slate-400 font-medium italic bg-white">
                                Nenhuma torre adicionada. Clique em "+ Adicionar Torre" acima.
                            </td>
                        </tr>
                    ) : (
                        towers.map((tower, index) => (
                            <tr key={index} className="group hover:bg-white transition-all bg-white/50">
                                <td className="px-6 py-4">
                                    <Input 
                                      value={tower.name} 
                                      onChange={(e) => updateTower(index, "name", e.target.value)}
                                      className="h-10 border-slate-200 bg-white rounded-xl font-bold shadow-sm"
                                    />
                                </td>
                                <td className="px-6 py-4 w-32 text-center">
                                    <Input 
                                      type="number"
                                      value={tower.unit_count} 
                                      onChange={(e) => updateTower(index, "unit_count", parseInt(e.target.value) || 0)}
                                      className="h-10 border-slate-200 bg-white rounded-xl font-bold text-center shadow-sm"
                                    />
                                </td>
                                <td className="px-6 py-4 w-32 text-center">
                                    <Input 
                                      type="number"
                                      value={tower.spot_count} 
                                      onChange={(e) => updateTower(index, "spot_count", parseInt(e.target.value) || 0)}
                                      className="h-10 border-blue-100 bg-blue-50/20 rounded-xl font-bold text-center text-blue-700 shadow-sm"
                                    />
                                </td>
                                <td className="px-6 py-4 w-32">
                                    <Input 
                                      type="number"
                                      value={tower.reserved_elderly} 
                                      onChange={(e) => updateTower(index, "reserved_elderly", parseInt(e.target.value) || 0)}
                                      className="h-10 border-amber-200 bg-amber-50/30 rounded-xl font-bold text-center text-amber-700 shadow-sm"
                                    />
                                </td>
                                <td className="px-6 py-4 w-32">
                                    <Input 
                                      type="number"
                                      value={tower.reserved_pcd} 
                                      onChange={(e) => updateTower(index, "reserved_pcd", parseInt(e.target.value) || 0)}
                                      className="h-10 border-purple-200 bg-purple-50/30 rounded-xl font-bold text-center text-purple-700 shadow-sm"
                                    />
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="flex gap-2">
                                            <div className="flex flex-col items-center">
                                                <span className="text-[7px] font-black uppercase text-slate-400">Unidades</span>
                                                <div className={cn(
                                                    "px-2 py-0.5 rounded-lg text-[9px] font-black tracking-tight",
                                                    (tower.registered_total || 0) > tower.unit_count ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-600"
                                                )}>
                                                    {tower.registered_total || 0}/{tower.unit_count}
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-center">
                                                <span className="text-[7px] font-black uppercase text-slate-400">Vagas</span>
                                                <div className={cn(
                                                    "px-2 py-0.5 rounded-lg text-[9px] font-black tracking-tight",
                                                    (tower.registered_spots || 0) > tower.spot_count ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                                                )}>
                                                    {tower.registered_spots || 0}/{tower.spot_count}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        onClick={() => removeTower(index)}
                                        className="text-slate-300 hover:text-red-500 hover:bg-red-50 h-10 w-10 rounded-xl transition-all"
                                    >
                                        <Trash2 size={18} />
                                    </Button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100">
            <Button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full md:w-fit px-10 h-14 bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg rounded-2xl flex items-center gap-3 shadow-xl shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-50"
            >
                <Save size={20} />
                {saving ? "Salvando..." : "Salvar Toda a Estrutura"}
            </Button>
        </div>
      </section>
    </div>
  );
}
