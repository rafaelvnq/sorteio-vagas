"use client";

import React, { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { SvgMap } from "@/components/vagas/svg-map";
import { SortableSpotItem } from "@/components/vagas/sortable-spot-item";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useMemo, useDeferredValue } from "react";
import { savePreferencesAction, fetchTowersAction, fetchUnitsByTowerAction } from "@/app/actions/admin";
import { toast } from "sonner";
import { Loader2, Save, Map as MapIcon, ListOrdered, Building2, UserCircle, Search as SearchIcon } from "lucide-react";
import { SearchableSpotPicker } from "@/components/vagas/searchable-spot-picker";
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from "@/components/ui/select";

// Mock data (matches the schema type)
interface Spot {
  id: string;
  number: string;
  type: "Simples" | "Gaveta";
  status: "Livre" | "Ocupada";
}

export default function ResidentDashboard() {
  const [spots, setSpots] = useState<any[]>([]);
  const [selectedSpots, setSelectedSpots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [towers, setTowers] = useState<any[]>([]);
  const [towerUnits, setTowerUnits] = useState<any[]>([]);
  const [selectedTowerId, setSelectedTowerId] = useState<string>("");

  useEffect(() => {
    const fetchInitialData = async () => {
      const data = await fetchTowersAction();
      setTowers(data);
      if (data && data.length > 0) {
        handleTowerChange(data[0].id);
      }
    };
    fetchInitialData();
  }, []);

  const loadUnitData = async (uid: string, tid: string) => {
    setLoading(true);
    const supabase = createClient();
    
    // 1. Fetch Spots for the tower
    const { data: spotsData } = await supabase
        .from('spots')
        .select('*')
        .eq('tower_id', tid);
    
    if (spotsData) {
        setSpots(spotsData.map(s => ({
            id: s.id,
            number: s.spot_number,
            type: s.type,
            status: "Livre"
        })));
    }

    // 2. Fetch existing preferences
    const { data: prefs } = await supabase
        .from('preferences')
        .select(`
            spot_id,
            rank,
            spot:spots(*)
        `)
        .eq('unit_id', uid)
        .order('rank');
    
    if (prefs && prefs.length > 0) {
        setSelectedSpots(prefs.map((p: any) => ({
            id: p.spot.id,
            number: p.spot.spot_number,
            type: p.spot.type,
            status: "Livre"
        })));
    } else {
        setSelectedSpots([]);
    }
    setLoading(false);
  };

  const handleTowerChange = async (tid: string) => {
    setSelectedTowerId(tid);
    setLoading(true);
    const units = await fetchUnitsByTowerAction(tid);
    setTowerUnits(units);
    if (units && units.length > 0) {
        handleUnitChange(units[0].id, tid);
    } else {
        setUnitId(null);
        setSelectedSpots([]);
        setLoading(false);
    }
  };

  const handleUnitChange = (uid: string, tid: string = selectedTowerId) => {
    setUnitId(uid);
    loadUnitData(uid, tid);
  };

  const handleRemoveSpot = (spotId: string) => {
    setSelectedSpots((prev) => prev.filter((s) => s.id !== spotId));
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleSpotSelect = (spotId: string) => {
    if (selectedSpots.some((s) => s.id === spotId)) return;
    
    const spot = spots.find((s) => s.id === spotId);
    if (spot) {
      setSelectedSpots((prev) => [...prev, spot]);
    }
  };

  const handleSave = async () => {
    if (!unitId) return;
    setSaving(true);
    const res = await savePreferencesAction(unitId, selectedSpots.map(s => s.id));
    if (res.success) {
        toast.success(res.message);
    } else {
        toast.error(res.message);
    }
    setSaving(false);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSelectedSpots((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6">
      <header className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Seleção de Vagas</h1>
          <div className="flex items-center gap-2">
            <p className="text-sm text-slate-500 font-medium">Ordene suas preferências clicando no mapa.</p>
            {towers.length > 0 && (
                <span className="text-[10px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-bold border border-green-100 flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-green-500 animate-pulse" />
                    {towers.length} torres carregadas
                </span>
            )}
            {towers.length === 0 && !loading && (
                <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-bold border border-red-100">
                    Nenhuma torre encontrada no banco
                </span>
            )}
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-6 items-center">
            {/* Simulation Controls */}
            <div className="flex gap-1 bg-slate-50 p-1 rounded-2xl ring-1 ring-slate-200 shadow-sm">
                <div className="flex items-center gap-2 px-3 border-r border-slate-200/50">
                    <Building2 size={14} className="text-blue-500" />
                    <Select value={selectedTowerId} onValueChange={handleTowerChange}>
                        <SelectTrigger className="w-40 h-9 border-none bg-transparent font-bold text-slate-700 focus:ring-0">
                            <SelectValue placeholder="Torre" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200">
                            {towers.length > 0 ? (
                                towers.map(t => (
                                    <SelectItem key={t.id} value={t.id} className="font-semibold">{t.name}</SelectItem>
                                ))
                            ) : (
                                <SelectItem value="none" disabled>Nenhuma torre cadastrada</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex items-center gap-2 px-3">
                    <UserCircle size={14} className="text-orange-500" />
                    <Select value={unitId || ""} onValueChange={handleUnitChange} disabled={!selectedTowerId || towerUnits.length === 0}>
                        <SelectTrigger className="w-32 h-9 border-none bg-transparent font-bold text-slate-700 focus:ring-0">
                            <SelectValue placeholder="Unidade" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200">
                            {towerUnits.length > 0 ? (
                                towerUnits.map(u => (
                                    <SelectItem key={u.id} value={u.id} className="font-medium">{u.apartment_number}</SelectItem>
                                ))
                            ) : (
                                <SelectItem value="none" disabled>Sem unidades vinculadas</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
               <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50/50 border border-blue-100">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.3)]" /> 
                <span className="text-blue-600">Livre</span>
               </div>
               <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50/50 border border-red-100">
                <span className="w-2 h-2 rounded-full bg-red-400" /> 
                <span className="text-red-500">Ocupada</span>
               </div>
            </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start flex-1 h-full min-h-[600px]">
        {/* Interactive Map Area (Takes 2/3 width) */}
        <section className="lg:col-span-2 h-[600px] flex flex-col gap-3">
            <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-slate-800">Mapa das Garagens</h2>
                <span className="text-xs font-medium text-slate-500 uppercase tracking-widest">Planta Baixa</span>
            </div>
            <div className="relative flex-1">
                {loading && (
                    <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[2px] flex items-center justify-center rounded-xl border border-slate-100">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                            <p className="text-sm font-bold text-slate-500 animate-pulse">Carregando mapa...</p>
                        </div>
                    </div>
                )}
                <SvgMap
                    availableSpots={spots}
                    selectedSpotIds={selectedSpots.map(s => s.id)}
                    onSpotSelect={handleSpotSelect}
                />
            </div>
        </section>

        {/* Selected List Sidebar (Takes 1/3 width) */}
        <aside className="bg-white border text-center h-[600px] border-slate-200 rounded-xl shadow-sm p-5 flex flex-col relative overflow-hidden">
          <div className="mb-4 text-left">
             <h2 className="text-lg font-semibold text-slate-900 flex justify-between">
                Sua Lista de Preferências
                <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-xs self-center">
                    {selectedSpots.length} selecionadas
                </span>
             </h2>
             <p className="text-xs text-slate-500 mt-1">
                 Busque pelo número ou clique no mapa ao lado. Arraste para ordenar.
             </p>
          </div>

          <div className="mb-6">
              <SearchableSpotPicker 
                spots={spots} 
                selectedSpotIds={selectedSpots.map(s => s.id)}
                onSelect={handleSpotSelect}
                disabled={!unitId || loading}
              />
          </div>
 
          <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-2 relative h-full">
            {selectedSpots.length === 0 ? (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-lg m-1">
                    <div className="flex flex-col items-center gap-2">
                        <SearchIcon size={24} className="opacity-20" />
                        <span>Nenhuma vaga selecionada.</span>
                    </div>
                </div>
            ) : (
                <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
                >
                <SortableContext
                    items={selectedSpots}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="flex flex-col gap-2 pb-24 text-left">
                        {selectedSpots.map((spot, index) => (
                            <SortableSpotItem
                                key={spot.id}
                                spot={spot}
                                rank={index + 1}
                                onRemove={handleRemoveSpot}
                            />
                        ))}
                    </div>
                </SortableContext>
                </DndContext>
            )}
          </div>
          
          <div className="absolute left-0 bottom-0 w-full p-4 bg-gradient-to-t from-white via-white to-transparent pt-12">
            <Button 
                onClick={handleSave}
                className="w-full shadow-lg h-12 text-base shadow-amber-600/20 bg-amber-600 hover:bg-amber-700 font-bold" 
                size="lg" 
                disabled={selectedSpots.length === 0 || saving}
            >
                {saving ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</>
                ) : (
                    <><Save className="mr-2 h-4 w-4" /> Salvar Preferências</>
                )}
            </Button>
          </div>
        </aside>
      </main>
    </div>
  );
}
