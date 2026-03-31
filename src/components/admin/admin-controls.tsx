"use client";

import { useState } from "react";
import { generateAndSendCodes } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { 
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Play, Mail, Loader2, Zap } from "lucide-react";
import { executeDrawingAction } from "@/app/actions/admin";
import Link from "next/link";

interface AdminControlsProps {
    towers: { id: string, name: string }[];
}

export function AdminControls({ towers }: AdminControlsProps) {
    const [selectedTower, setSelectedTower] = useState<string>("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);

    const handleGenerate = async () => {
        if (!selectedTower) {
            toast.error("Selecione uma torre primeiro.");
            return;
        }

        setIsGenerating(true);
        const res = await generateAndSendCodes(selectedTower);
        if (res.success) {
            toast.success(res.message);
        } else {
            toast.error(res.message);
        }
        setIsGenerating(false);
    };

    const handleExecute = async () => {
        if (!selectedTower) {
            toast.error("Selecione uma torre primeiro.");
            return;
        }
        setIsExecuting(true);
        const res = await executeDrawingAction(selectedTower);
        if (res.success) {
            toast.success(res.message);
        } else {
            toast.error(res.message);
        }
        setIsExecuting(false);
    };

    return (
        <div className="bg-white border text-center border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col gap-6 ring-1 ring-slate-100">
            <div className="space-y-1">
                <h3 className="font-bold text-slate-900">Controles do Sorteio</h3>
                <p className="text-xs text-slate-500">Gerencie as fases do evento.</p>
            </div>

            <div className="space-y-4">
                <div className="space-y-2 text-left">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Para qual torre?</label>
                    <Select onValueChange={setSelectedTower}>
                        <SelectTrigger className="rounded-xl h-12 border-slate-200 font-bold">
                            <SelectValue placeholder="Selecione a Torre" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200">
                            {towers.map(t => (
                                <SelectItem key={t.id} value={t.id} className="font-medium">{t.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <Button 
                    className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10 transition-all active:scale-95 text-xs truncate"
                    onClick={handleGenerate}
                    disabled={isGenerating || !selectedTower}
                >
                    {isGenerating ? <Loader2 className="animate-spin" size={16} /> : <Mail size={16} />}
                    {isGenerating ? "Enviando..." : "1. Disparar Senhas"}
                </Button>

                <Button 
                    asChild
                    className="w-full h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 font-bold flex items-center justify-center gap-2 transition-all active:scale-95 text-xs"
                >
                    <Link href="/sorteio-ao-vivo">
                        <Play size={16} />
                        2. Ver Painel Ao Vivo
                    </Link>
                </Button>

                <Button 
                    className="w-full h-12 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-600/10 transition-all active:scale-95 text-xs"
                    onClick={handleExecute}
                    disabled={isExecuting || !selectedTower}
                >
                    {isExecuting ? <Loader2 className="animate-spin" size={16} /> : <Zap size={16} />}
                    {isExecuting ? "Processando..." : "3. Executar Sorteio Oficial"}
                </Button>
            </div>
            
            <p className="text-[10px] text-slate-400 font-medium">
                Certifique-se de que todas as unidades <br/> possuem e-mail cadastrado.
            </p>
        </div>
    );
}
