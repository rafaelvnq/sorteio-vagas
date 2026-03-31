"use client";

import { useEffect, useState, useDeferredValue } from "react";
import { 
    fetchTowersAction, 
    saveSpotAction, 
    deleteSpotAction 
} from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/client";
import { 
    Plus, 
    Search, 
    Trash2, 
    Edit2, 
    Building2, 
    LayoutGrid, 
    Loader2,
    CheckCircle2,
    HelpCircle,
    AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function VagasPage() {
    const [towers, setTowers] = useState<any[]>([]);
    const [selectedTowerId, setSelectedTowerId] = useState<string>("");
    const [spots, setSpots] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const deferredSearch = useDeferredValue(search);

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
    const [currentSpot, setCurrentSpot] = useState<any>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadTowers = async () => {
            const data = await fetchTowersAction();
            setTowers(data);
            if (data.length > 0) {
                setSelectedTowerId(data[0].id);
            }
            setLoading(false);
        };
        loadTowers();
    }, []);

    useEffect(() => {
        if (!selectedTowerId) return;

        const loadSpots = async () => {
            setLoading(true);
            const supabase = createClient();
            const { data } = await supabase
                .from('spots')
                .select('*')
                .eq('tower_id', selectedTowerId)
                .order('spot_number');
            setSpots(data || []);
            setLoading(false);
        };
        loadSpots();
    }, [selectedTowerId]);

    const filteredSpots = spots.filter(s => 
        s.spot_number.toLowerCase().includes(deferredSearch.toLowerCase())
    );

    const handleSaveSpot = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const spotNumber = formData.get("spotNumber") as string;
        const type = formData.get("type") as "Simples" | "Gaveta";

        if (!spotNumber) return;

        setSaving(true);
        const res = await saveSpotAction({
            id: currentSpot?.id,
            towerId: selectedTowerId,
            spotNumber,
            type
        });

        if (res.success) {
            toast.success(res.message);
            setIsDialogOpen(false);
            // Refresh spots list
            const supabase = createClient();
            const { data } = await supabase
                .from('spots')
                .select('*')
                .eq('tower_id', selectedTowerId)
                .order('spot_number');
            setSpots(data || []);
        } else {
            toast.error(res.message);
        }
        setSaving(false);
    };

    const handleDeleteSpot = async () => {
        if (!currentSpot) return;
        const res = await deleteSpotAction(currentSpot.id);
        if (res.success) {
            toast.success(res.message);
            setSpots(prev => prev.filter(s => s.id !== currentSpot.id));
            setIsDeleteAlertOpen(false);
        } else {
            toast.error(res.message);
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Cadastro de Vagas</h1>
                    <p className="text-sm text-slate-500">Gerencie as vagas de garagem do condomínio.</p>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Filters */}
                <div className="md:col-span-1 space-y-4">
                    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-5">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Filtrar por Torre</label>
                            <Select value={selectedTowerId} onValueChange={setSelectedTowerId}>
                                <SelectTrigger className="w-full h-12 rounded-2xl border-slate-200 font-bold bg-slate-50/50">
                                    <SelectValue placeholder="Selecione a torre" />
                                </SelectTrigger>
                                <SelectContent className="rounded-2xl border-slate-200">
                                    {towers.map(t => (
                                        <SelectItem key={t.id} value={t.id} className="font-medium text-slate-700 hover:text-blue-600">{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Buscar por Número</label>
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input 
                                    placeholder="Ex: 10A..." 
                                    className="pl-11 h-12 rounded-2xl border-slate-200 bg-slate-50/50 font-medium focus:ring-blue-600"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <Button 
                            onClick={() => { setCurrentSpot(null); setIsDialogOpen(true); }}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 rounded-2xl shadow-xl shadow-blue-600/20 transition-all hover:scale-[1.02]"
                            disabled={!selectedTowerId}
                        >
                            <Plus className="mr-2 h-5 w-5" /> Nova Vaga
                        </Button>
                    </div>

                    <div className="space-y-3">
                        <div className="bg-blue-50/50 p-4 rounded-3xl border border-blue-100/50 space-y-3">
                            <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest flex items-center gap-2">
                                <CheckCircle2 size={12} className="text-blue-500" /> Resumo da Torre
                            </h4>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-blue-700 font-semibold">Total Cadastrado</span>
                                <span className="bg-blue-600 text-white px-2.5 py-1 rounded-full font-black text-[10px] shadow-sm">
                                    {spots.length}
                                </span>
                            </div>
                        </div>

                        {selectedTowerId && (
                            <div className={`p-4 rounded-3xl border space-y-3 transition-colors ${
                                (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0
                                    ? 'bg-amber-50/50 border-amber-100/50'
                                    : 'bg-emerald-50/50 border-emerald-100/50'
                            }`}>
                                <h4 className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${
                                    (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0
                                        ? 'text-amber-900'
                                        : 'text-emerald-900'
                                }`}>
                                    { (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0 
                                        ? <AlertCircle size={12} className="text-amber-500" />
                                        : <CheckCircle2 size={12} className="text-emerald-500" />
                                    }
                                    Vagas Remanescentes
                                </h4>
                                <div className="flex justify-between items-center text-sm">
                                    <span className={
                                        (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0
                                            ? 'text-amber-700 font-semibold'
                                            : 'text-emerald-700 font-semibold'
                                    }>
                                        {(towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0 ? "Faltam Cadastrar" : "Carga Completa"}
                                    </span>
                                    <span className={`px-2.5 py-1 rounded-full font-black text-[10px] shadow-sm text-white ${
                                        (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0
                                            ? 'bg-amber-500'
                                            : 'bg-emerald-500'
                                    }`}>
                                        {Math.max(0, (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length)}
                                    </span>
                                </div>
                                { (towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length > 0 && (
                                    <p className="text-[10px] text-amber-600/70 font-medium leading-tight">
                                        Faltam {(towers.find(t => t.id === selectedTowerId)?.total_spots || 0) - spots.length} vagas para atingir o total de {towers.find(t => t.id === selectedTowerId)?.total_spots} da torre.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="md:col-span-3">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-3">
                                <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
                                <p className="text-sm font-bold text-slate-500 animate-pulse">Carregando vagas...</p>
                            </div>
                        ) : filteredSpots.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 gap-2">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                    <LayoutGrid size={32} />
                                </div>
                                <p className="text-slate-500 font-bold">Nenhuma vaga encontrada</p>
                                <p className="text-xs text-slate-400">Selecione outra torre ou cadastre uma nova vaga.</p>
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/50 border-b border-slate-100">
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Nº da Vaga</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {filteredSpots.map(s => (
                                        <tr key={s.id} className="hover:bg-slate-50/30 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs ring-1 ring-blue-100">
                                                        {s.spot_number}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`text-[10px] uppercase font-black px-2 py-1 rounded-full ${
                                                    s.type === 'Gaveta' 
                                                        ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                                                        : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                                }`}>
                                                    {s.type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right space-x-2">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                                    onClick={() => { setCurrentSpot(s); setIsDialogOpen(true); }}
                                                >
                                                    <Edit2 size={14} />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                                    onClick={() => { setCurrentSpot(s); setIsDeleteAlertOpen(true); }}
                                                >
                                                    <Trash2 size={14} />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>

            {/* Save Dialog */}
            {isDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <form onSubmit={handleSaveSpot}>
                            <div className="p-6 space-y-6">
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900">{currentSpot ? 'Editar Vaga' : 'Nova Vaga'}</h3>
                                    <p className="text-sm text-slate-500">Preencha os dados da vaga de garagem.</p>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Número da Vaga</label>
                                        <Input 
                                            name="spotNumber"
                                            defaultValue={currentSpot?.spot_number}
                                            placeholder="Ex: 15A"
                                            className="h-12 rounded-xl border-slate-200 font-bold focus:ring-blue-600"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tipo de Vaga</label>
                                        <Select name="type" defaultValue={currentSpot?.type || "Simples"}>
                                            <SelectTrigger className="h-12 rounded-xl border-slate-200 font-bold focus:ring-blue-600">
                                                <SelectValue placeholder="Selecione o tipo" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl border-slate-200">
                                                <SelectItem value="Simples">Simples (Individual)</SelectItem>
                                                <SelectItem value="Gaveta">Gaveta (Trancada)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <Button 
                                        type="button" 
                                        variant="ghost" 
                                        className="flex-1 h-12 rounded-xl font-bold text-slate-500"
                                        onClick={() => setIsDialogOpen(false)}
                                    >
                                        Cancelar
                                    </Button>
                                    <Button 
                                        type="submit" 
                                        className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-600/20"
                                        disabled={saving}
                                    >
                                        {saving ? <Loader2 className="animate-spin" /> : 'Salvar Vaga'}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
                <AlertDialogContent className="rounded-3xl border-none p-8">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-bold text-slate-900">Excluir Vaga?</AlertDialogTitle>
                        <AlertDialogDescription className="text-slate-500">
                            Tem certeza que deseja excluir a vaga <span className="font-bold text-slate-900">{currentSpot?.spot_number}</span>? Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-6 gap-3">
                        <AlertDialogCancel className="h-12 rounded-xl border-slate-200 font-bold text-slate-500">Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleDeleteSpot}
                            className="h-12 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg shadow-red-600/20"
                        >
                            Excluir Permanentemente
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
