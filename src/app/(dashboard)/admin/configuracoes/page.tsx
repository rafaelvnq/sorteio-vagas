"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Settings2, Clock, ListOrdered, Save } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function DrawingSettingsPage() {
    const [delay, setDelay] = useState(2000);
    const [priority, setPriority] = useState<"PCD" | "Idoso">("PCD");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            const supabase = createClient();
            const { data: delaySetting } = await supabase.from('app_settings').select('value').eq('key', 'draw_delay_ms').single();
            const { data: prioritySetting } = await supabase.from('app_settings').select('value').eq('key', 'draw_order_priority').single();

            if (delaySetting) setDelay(parseInt(delaySetting.value));
            if (prioritySetting) setPriority(prioritySetting.value as any);
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setLoading(true);
        const supabase = createClient();
        
        const { error: error1 } = await supabase.from('app_settings').upsert({ key: 'draw_delay_ms', value: delay.toString() });
        const { error: error2 } = await supabase.from('app_settings').upsert({ key: 'draw_order_priority', value: priority });

        if (error1 || error2) {
            toast.error("Erro ao salvar configurações.");
        } else {
            toast.success("Configurações do sorteio atualizadas!");
        }
        setLoading(false);
    };

    return (
        <div className="p-8 max-w-3xl mx-auto space-y-10 pb-20">
            <header className="flex items-center gap-4">
                <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-slate-900/20">
                    <Settings2 size={32} />
                </div>
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Configurações do Sorteio</h1>
                    <p className="text-slate-700 font-medium">Ajuste o comportamento do motor de sorteio em tempo real.</p>
                </div>
            </header>

            <div className="grid gap-8 bg-white p-10 border border-slate-200 rounded-[2.5rem] shadow-sm">
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                            <Clock size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Velocidade do Sorteio</h2>
                            <p className="text-sm text-slate-500">Defina o tempo de espera entre a revelação de cada unidade.</p>
                        </div>
                    </div>
                    
                    <div className="flex flex-col gap-6 px-1">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none">Atraso Atual:</span>
                            <span className="text-3xl font-black text-blue-600 leading-none">{(delay / 1000).toFixed(1)}s <span className="text-sm text-slate-400">({delay}ms)</span></span>
                        </div>
                        <input 
                            type="range" 
                            min="500" 
                            max="10000" 
                            step="500"
                            value={delay}
                            onChange={(e) => setDelay(parseInt(e.target.value))}
                            className="w-full h-3 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                        <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                            <span>Relâmpago (0.5s)</span>
                            <span>Cauteloso (10s)</span>
                        </div>
                    </div>
                </div>

                <hr className="border-slate-100" />

                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                            <ListOrdered size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Ordem de Prioridade</h2>
                            <p className="text-sm text-slate-500">Quem deve ser sorteado primeiro nas rodadas de reserva?</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Grupo Prioritário (Primeira Rodada)</Label>
                        <Select value={priority} onValueChange={(val) => setPriority(val as any)}>
                            <SelectTrigger className="h-14 rounded-2xl border-slate-200 font-bold text-lg bg-slate-50/50 focus:ring-blue-500">
                                <SelectValue placeholder="Selecione o Grupo" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-slate-200 shadow-xl overflow-hidden">
                                <SelectItem value="PCD" className="py-4 font-bold text-slate-700 focus:bg-purple-50 focus:text-purple-700">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xl">♿</span>
                                        <span>PCD - Pessoas com Deficiência</span>
                                    </div>
                                </SelectItem>
                                <SelectItem value="Idoso" className="py-4 font-bold text-slate-700 focus:bg-amber-50 focus:text-amber-700">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xl">👴</span>
                                        <span>Idosos</span>
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-3">
                            <ListOrdered size={18} className="text-slate-400 mt-1" />
                            <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                A categoria selecionada será a primeira a ter suas preferências processadas no sorteio. 
                                Caso o grupo possua quotas reservadas nas torres, elas serão preenchidas prioritariamente nesta rodada.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="pt-6">
                    <Button 
                        onClick={handleSave} 
                        disabled={loading}
                        className="w-full h-14 bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-blue-600/20"
                    >
                        <Save size={20} />
                        {loading ? "Salvando..." : "Salvar Configurações"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
