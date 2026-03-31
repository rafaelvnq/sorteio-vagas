"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Search, ChevronDown, Check, X, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Spot {
  id: string;
  number: string;
  type: string;
}

interface SearchableSpotPickerProps {
  spots: Spot[];
  selectedSpotIds: string[];
  onSelect: (spotId: string) => void;
  disabled?: boolean;
}

export function SearchableSpotPicker({ spots, selectedSpotIds, onSelect, disabled }: SearchableSpotPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter out spots that are already selected and match the search term
  const filteredSpots = useMemo(() => {
    const searchLower = search.toLowerCase();
    return spots
      .filter(s => !selectedSpotIds.includes(s.id))
      .filter(s => s.number.toLowerCase().includes(searchLower))
      .slice(0, 10); // Limit results for performance
  }, [spots, selectedSpotIds, search]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (spotId: string) => {
    onSelect(spotId);
    setSearch("");
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
            <Search size={18} />
        </div>
        <Input
          placeholder="Digite o número da vaga..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          disabled={disabled}
          className="h-14 pl-12 pr-10 bg-white border-slate-200 rounded-2xl font-bold text-slate-700 shadow-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:font-medium placeholder:text-slate-400"
        />
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none">
            <ChevronDown size={18} className={cn("transition-transform duration-200", isOpen && "rotate-180")} />
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-[300px] overflow-y-auto p-1.5 custom-scrollbar">
            {filteredSpots.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                    <Search size={20} />
                </div>
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nenhuma vaga encontrada</p>
                {search && <p className="text-[10px] text-slate-400 mt-1 italic">Tente outro número ou limpe a busca</p>}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-1">
                <div className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-between">
                    <span>Resultados ({filteredSpots.length})</span>
                    <span className="text-[8px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">Clique para adicionar</span>
                </div>
                {filteredSpots.map((spot) => (
                  <button
                    key={spot.id}
                    onClick={() => handleSelect(spot.id)}
                    className="w-full flex items-center justify-between p-3.5 rounded-xl text-left hover:bg-blue-50/50 group transition-all border border-transparent hover:border-blue-100"
                  >
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center font-black text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                            {spot.number}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-700">Vaga {spot.number}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{spot.type}</span>
                        </div>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
                        <Check size={14} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          {filteredSpots.length > 0 && (
              <div className="bg-slate-50 p-3 border-t border-slate-100 flex items-center justify-center gap-2">
                  <MapPin size={12} className="text-slate-400" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Selecione na lista ou no mapa ao lado</span>
              </div>
          )}
        </div>
      )}
    </div>
  );
}
