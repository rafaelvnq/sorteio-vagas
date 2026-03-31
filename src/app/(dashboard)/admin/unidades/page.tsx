"use client";

import { useState, useEffect, useMemo, useDeferredValue } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Mail, Hash, UserPlus, Info, Trash2, Search, Filter, Pencil, Send, CheckCircle2, Clock, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { saveUnitAction, deleteUnitAction, updateUnitAction, resendPasswordAction } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/client";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export default function GerenciarUnidadesPage() {
  const [towers, setTowers] = useState<{ id: string; name: string }[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [unitToDelete, setUnitToDelete] = useState<string | null>(null); // State for deletion
  const [form, setForm] = useState({
    towerId: "",
    apartmentNumber: "",
    email: "",
    category: "Geral" as "PCD" | "Idoso" | "Geral",
  });
  const [search, setSearch] = useState("");
  const [towerFilter, setTowerFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [unitToEdit, setUnitToEdit] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    towerId: "",
    apartmentNumber: "",
    email: "",
    category: "Geral" as "PCD" | "Idoso" | "Geral",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const fetchTowers = async () => {
    const supabase = createClient();
    const { data } = await supabase.from('towers').select('id, name');
    if (data) setTowers(data);
  };

  const fetchUnits = async () => {
    setIsFetching(true);
    const supabase = createClient();
    const { data } = await supabase
        .from('units')
        .select(`
            *,
            towers(name),
            preferences:preferences(count)
        `)
        .order('created_at', { ascending: false });
    if (data) setUnits(data);
    setIsFetching(false);
  };

  useEffect(() => {
    fetchTowers();
    fetchUnits();
  }, []);

  const handleDelete = async () => {
    if (!unitToDelete) return;
    
    const result = await deleteUnitAction(unitToDelete);
    if (result.success) {
      toast.success(result.message);
      fetchUnits();
    } else {
      toast.error(result.message);
    }
    setUnitToDelete(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await saveUnitAction(form);
    if (result.success) {
      toast.success(result.message);
      setForm({ ...form, apartmentNumber: "", email: "" }); // Reset apartment/email
      fetchUnits(); // <--- Refresh the list
    } else {
      toast.error(result.message);
    }
    setLoading(false);
  };

  const handleEdit = (unit: any) => {
    setUnitToEdit(unit);
    setEditForm({
        towerId: unit.tower_id,
        apartmentNumber: unit.apartment_number,
        email: unit.email,
        category: unit.category,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitToEdit) return;
    setLoading(true);
    const result = await updateUnitAction(unitToEdit.id, editForm);
    if (result.success) {
        toast.success(result.message);
        setUnitToEdit(null);
        fetchUnits();
    } else {
        toast.error(result.message);
    }
    setLoading(false);
  };

  const handleResendPassword = async (unitId: string) => {
    const result = await resendPasswordAction(unitId);
    if (result.success) {
        toast.success(result.message);
    } else {
        toast.error(result.message);
    }
  };

  const getStatus = (unit: any) => {
    const hasPreferences = unit.preferences && unit.preferences[0]?.count > 0;
    const hasAccessed = !!unit.last_login_at;

    if (hasPreferences) return { label: "Fez a escolha", color: "text-emerald-600 bg-emerald-50 ring-emerald-200", icon: <CheckCircle2 size={12} /> };
    if (hasAccessed) return { label: "Já acessou", color: "text-blue-600 bg-blue-50 ring-blue-200", icon: <Clock size={12} /> };
    return { label: "Nunca entrou", color: "text-slate-400 bg-slate-50 ring-slate-100", icon: <XCircle size={12} /> };
  };

  const deferredSearch = useDeferredValue(search);

  const filteredUnits = useMemo(() => {
    const searchLower = deferredSearch.toLowerCase();
    return units.filter(unit => {
      const matchesSearch = deferredSearch === "" || 
          unit.apartment_number.toLowerCase().includes(searchLower) ||
          unit.email.toLowerCase().includes(searchLower);
      const matchesTower = towerFilter === "all" || unit.tower_id === towerFilter;
      const matchesCategory = categoryFilter === "all" || unit.category === categoryFilter;
      return matchesSearch && matchesTower && matchesCategory;
    });
  }, [units, deferredSearch, towerFilter, categoryFilter]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredUnits.length / itemsPerPage);
  }, [filteredUnits.length, itemsPerPage]);

  const paginatedUnits = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredUnits.slice(start, start + itemsPerPage);
  }, [filteredUnits, currentPage, itemsPerPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, towerFilter, categoryFilter, itemsPerPage]);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                <Users size={32} />
            </div>
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Gerenciar Unidades</h1>
                <p className="text-slate-500">Vincule moradores a torres e cadastre canais de acesso.</p>
            </div>
        </div>
        <div className="flex gap-3">
             <Button variant="outline" className="rounded-xl border-slate-200">Importar Lista (CSV)</Button>
        </div>
      </header>

      <div className="space-y-8">
        {/* Horizontal Registration Form */}
        <div className="bg-white p-6 border border-slate-200 rounded-3xl shadow-sm space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <UserPlus size={20} className="text-amber-500" />
                    Nova Unidade
                </h2>
                <div className="hidden md:flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">
                    <Info size={14} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Código de 6 dígitos gerado auto.</span>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="towerId" className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Torre</Label>
                    <select 
                        id="towerId"
                        value={form.towerId}
                        onChange={(e) => setForm({...form, towerId: e.target.value})}
                        required
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 outline-none transition-all appearance-none"
                    >
                        <option value="">Selecione...</option>
                        {towers.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                    </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="apartment" className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Unidade</Label>
                    <div className="relative">
                        <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <Input 
                            id="apartment"
                            value={form.apartmentNumber}
                            onChange={(e) => setForm({...form, apartmentNumber: e.target.value})}
                            required
                            placeholder="Ex: 42"
                            className="pl-12 h-12 border-slate-200 rounded-xl font-bold"
                        />
                    </div>
                </div>

                <div className="md:col-span-3 space-y-2">
                    <Label htmlFor="email" className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">E-mail para Login</Label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                        <Input 
                            id="email"
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({...form, email: e.target.value})}
                            required
                            placeholder="morador@email.com"
                            className="pl-12 h-12 border-slate-200 rounded-xl font-bold"
                        />
                    </div>
                </div>

                <div className="md:col-span-3 space-y-2">
                    <Label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Categoria de Sorteio</Label>
                    <div className="grid grid-cols-3 gap-1">
                        {["Geral", "PCD", "Idoso"].map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setForm({...form, category: cat as any})}
                                className={cn(
                                    "py-2.5 text-[10px] font-black uppercase rounded-lg border transition-all",
                                    form.category === cat 
                                        ? "bg-amber-100 border-amber-300 text-amber-700" 
                                        : "bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100"
                                )}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="md:col-span-2">
                    <Button 
                        type="submit" 
                        disabled={loading || !form.towerId}
                        className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-500/10 transition-all active:scale-95"
                    >
                        {loading ? "..." : "Adicionar Unidade"}
                    </Button>
                </div>
            </form>
            
            {!form.towerId && towers.length > 0 && (
                <p className="text-[10px] text-center text-slate-400 uppercase font-black tracking-widest mt-2">
                    Selecione uma torre primeiro
                </p>
            )}
        </div>

        <div className="space-y-6">
            <div className="bg-white border border-slate-300 rounded-3xl shadow-sm overflow-hidden min-h-[400px] animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="p-6 border-b border-slate-200 bg-slate-50/50 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <Users size={18} className="text-slate-400" />
                            Unidades Cadastradas
                        </h3>
                        <span className="text-xs font-black text-slate-500 uppercase tracking-widest text-slate-600">{units.length} Total</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-grow max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <Input 
                                placeholder="Buscar por apto ou e-mail..." 
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 h-10 text-sm border-slate-200 rounded-xl bg-white shadow-none focus:ring-amber-500"
                            />
                        </div>

                        <select 
                            value={towerFilter}
                            onChange={(e) => setTowerFilter(e.target.value)}
                            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
                        >
                            <option value="all">Todas as Torres</option>
                            {towers.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>

                        <select 
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
                        >
                            <option value="all">Todas as Categorias</option>
                            <option value="Geral">Geral</option>
                            <option value="PCD">PCD</option>
                            <option value="Idoso">Idoso</option>
                        </select>

                        {(search || towerFilter !== 'all' || categoryFilter !== 'all') && (
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => { setSearch(""); setTowerFilter("all"); setCategoryFilter("all"); }}
                                className="text-xs font-bold text-slate-400 hover:text-red-500 rounded-lg h-10 px-4"
                            >
                                Limpar
                            </Button>
                        )}
                    </div>
                </div>

                {isFetching ? (
                    <div className="p-20 flex flex-col items-center justify-center space-y-4">
                        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Carregando Unidades...</p>
                    </div>
                ) : units.length === 0 ? (
                    <div className="p-12 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                            <Users size={40} />
                        </div>
                        <div className="max-w-xs">
                            <h3 className="font-bold text-slate-900">Nenhuma unidade</h3>
                            <p className="text-sm text-slate-600">
                                As unidades vinculadas aparecerão aqui para gestão rápida.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-[13px] text-left">
                            <thead className="text-[10px] text-slate-500 font-black uppercase bg-slate-100/50 border-b border-slate-200">
                                <tr>
                                    <th className="px-5 py-2.5">Torre</th>
                                    <th className="px-5 py-2.5 text-center">Apto</th>
                                    <th className="px-5 py-2.5">E-mail</th>
                                    <th className="px-5 py-2.5">Cat.</th>
                                    <th className="px-5 py-2.5">Status</th>
                                    <th className="px-5 py-2.5 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {paginatedUnits.map((unit) => {
                                        const status = getStatus(unit);
                                        return (
                                    <tr key={unit.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-1.5 font-bold text-slate-900">{unit.towers?.name}</td>
                                        <td className="px-5 py-1.5 font-black text-slate-900 text-center">#{unit.apartment_number}</td>
                                        <td className="px-5 py-1.5 text-slate-700 font-medium truncate max-w-[200px]">{unit.email}</td>
                                        <td className="px-5 py-1.5">
                                            <span className={cn(
                                                "px-1.5 py-0.5 rounded text-[9px] font-black uppercase ring-1 shadow-sm",
                                                unit.category === 'PCD' ? 'bg-purple-50 text-purple-700 ring-purple-200' : 
                                                unit.category === 'Idoso' ? 'bg-amber-50 text-amber-700 ring-amber-200' : 
                                                'bg-slate-100 text-slate-900 ring-slate-200'
                                            )}>
                                                {unit.category}
                                            </span>
                                        </td>
                                        <td className="px-5 py-1.5">
                                            <div className={cn(
                                                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold ring-1",
                                                status.color
                                            )}>
                                                {status.icon}
                                                {status.label}
                                            </div>
                                        </td>
                                        <td className="px-5 py-1.5 text-right">
                                            <div className="flex items-center justify-end gap-0.5">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    onClick={() => handleEdit(unit)}
                                                    className="w-8 h-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                >
                                                    <Pencil size={14} />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    onClick={() => setUnitToDelete(unit.id)}
                                                    className="w-8 h-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                                >
                                                    <Trash2 size={14} />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                )})}
                            </tbody>
                        </table>

                        {/* Pagination Controls */}
                        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Exibir:</span>
                                <select 
                                    value={itemsPerPage}
                                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
                                >
                                    <option value={20}>20 registros</option>
                                    <option value={50}>50 registros</option>
                                    <option value={200}>200 registros</option>
                                </select>
                                <span className="text-xs text-slate-500 font-medium">
                                    Mostrando <span className="font-bold text-slate-900">{paginatedUnits.length}</span> de <span className="font-bold text-slate-900">{filteredUnits.length}</span>
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="rounded-lg h-8 px-3 border-slate-200"
                                >
                                    <ChevronLeft size={16} />
                                </Button>
                                <div className="flex items-center gap-1 min-w-[100px] justify-center">
                                    <span className="text-xs font-bold text-slate-900">{currentPage}</span>
                                    <span className="text-[10px] font-black text-slate-400 uppercase px-1">de</span>
                                    <span className="text-xs font-bold text-slate-900">{totalPages || 1}</span>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage >= totalPages}
                                    className="rounded-lg h-8 px-3 border-slate-200"
                                >
                                    <ChevronRight size={16} />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!unitToDelete} onOpenChange={(open: boolean) => !open && setUnitToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Excluir Unidade?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta ação não pode ser desfeita. A unidade será removida permanentemente do sistema e do banco de dados.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction 
                        onClick={handleDelete}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        Confirmar Exclusão
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        {/* Edit Unit Dialog */}
        <Dialog open={!!unitToEdit} onOpenChange={(open: boolean) => !open && setUnitToEdit(null)}>
            <DialogContent className="sm:max-w-[500px] rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
                <form onSubmit={handleUpdate}>
                    <DialogHeader className="p-8 bg-slate-900 text-white">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <Pencil size={24} />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold">Editar Unidade</DialogTitle>
                                <DialogDescription className="text-slate-400">
                                    Modifique os dados de acesso do morador.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="p-8 space-y-6 bg-white">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Torre</Label>
                                <select 
                                    value={editForm.towerId}
                                    onChange={(e) => setEditForm({...editForm, towerId: e.target.value})}
                                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                >
                                    {towers.map(t => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Número</Label>
                                <Input 
                                    value={editForm.apartmentNumber}
                                    onChange={(e) => setEditForm({...editForm, apartmentNumber: e.target.value})}
                                    className="h-12 border-slate-200 bg-slate-50 rounded-xl font-bold"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">E-mail para Login</Label>
                            <Input 
                                type="email"
                                value={editForm.email}
                                onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                                className="h-12 border-slate-200 bg-slate-50 rounded-xl font-bold"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Categoria</Label>
                            <div className="grid grid-cols-3 gap-2">
                                {["Geral", "PCD", "Idoso"].map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setEditForm({...editForm, category: cat as any})}
                                        className={cn(
                                            "py-3 text-xs font-black uppercase rounded-xl border transition-all",
                                            editForm.category === cat 
                                                ? "bg-blue-100 border-blue-300 text-blue-700" 
                                                : "bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100 hover:border-slate-200"
                                        )}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
                            <Button 
                                type="button"
                                onClick={() => handleResendPassword(unitToEdit?.id)}
                                variant="outline"
                                className="h-12 rounded-xl flex items-center justify-center gap-2 font-bold text-slate-600 border-slate-200 hover:bg-slate-50"
                            >
                                <Send size={18} className="text-blue-500" />
                                Reenviar Código de Acesso
                            </Button>
                        </div>
                    </div>

                    <DialogFooter className="p-8 bg-slate-50 border-t border-slate-100 flex gap-3">
                        <Button 
                            type="button" 
                            variant="ghost" 
                            onClick={() => setUnitToEdit(null)}
                            className="rounded-xl font-bold text-slate-500"
                        >
                            Cancelar
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 rounded-xl"
                        >
                            {loading ? "Salvando..." : "Salvar Alterações"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
