"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Spot {
  id: string;
  number: string;
  type: string;
}

interface SortableSpotItemProps {
  spot: Spot;
  rank: number;
  onRemove: (id: string) => void;
}

export function SortableSpotItem({ spot, rank, onRemove }: SortableSpotItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: spot.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 bg-white border rounded-lg p-3 shadow-sm group",
        isDragging ? "opacity-50 border-blue-500 z-10 scale-105" : "border-slate-200"
      )}
    >
      <div 
        {...attributes} 
        {...listeners}
        className="cursor-grab text-slate-400 hover:text-slate-600 focus:outline-none"
      >
        <GripVertical size={20} />
      </div>
      
      <div className="flex-1 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
            {rank}
          </span>
          <div>
            <span className="font-semibold text-slate-900">Vaga {spot.number}</span>
            <span className="ml-2 text-xs text-slate-500">{spot.type}</span>
          </div>
        </div>
      </div>

      <button
        onClick={() => onRemove(spot.id)}
        className="text-slate-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
        aria-label={`Remover Vaga ${spot.number}`}
      >
        <X size={18} />
      </button>
    </div>
  );
}
