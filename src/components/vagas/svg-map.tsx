"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface Spot {
  id: string;
  number: string;
  type: "Simples" | "Gaveta";
  status: "Livre" | "Ocupada";
}

interface SvgMapProps {
  availableSpots: Spot[];
  selectedSpotIds: string[];
  onSpotSelect: (spotId: string) => void;
}

export function SvgMap({ availableSpots, selectedSpotIds, onSpotSelect }: SvgMapProps) {
  // Mock SVG layout for demo purposes. 
  // In a real application, this SVG would reflect the actual architectural floor plan.
  const renderSpot = (x: number, y: number, spot: Spot) => {
    const isSelected = selectedSpotIds.includes(spot.id);
    const isOccupied = spot.status === "Ocupada";

    return (
      <g
        key={spot.id}
        transform={`translate(${x}, ${y})`}
        onClick={() => !isOccupied && onSpotSelect(spot.id)}
        className={cn(
          "transition-all cursor-pointer duration-300",
          isSelected ? "fill-blue-500 scale-[1.05]" : "fill-slate-200 hover:fill-blue-200",
          isOccupied && "fill-red-100 cursor-not-allowed opacity-50"
        )}
      >
        <rect
          width="60"
          height="100"
          rx="4"
          stroke={isSelected ? "#2563eb" : "#cbd5e1"}
          strokeWidth="2"
        />
        <text
          x="30"
          y="50"
          textAnchor="middle"
          alignmentBaseline="middle"
          className={cn(
            "text-sm font-semibold select-none",
            isSelected ? "fill-white" : "fill-slate-600"
          )}
        >
          {spot.number}
        </text>
        <text
          x="30"
          y="70"
          textAnchor="middle"
          className={cn(
            "text-[10px] select-none",
             isSelected ? "fill-blue-100" : "fill-slate-400"
          )}
        >
          {spot.type}
        </text>
      </g>
    );
  };

  return (
    <div className="w-full h-full min-h-[400px] border border-slate-200 rounded-xl bg-white overflow-auto shadow-sm p-4 relative flex items-center justify-center">
        {/* We use an SVG viewBox to make the "map" responsive and scalable */}
      <svg
        viewBox="0 0 800 600"
        className="w-full h-full max-w-4xl max-h-[80vh]"
        style={{ minWidth: "600px" }}
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f8fafc" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        
        {/* Render spots dynamically (mock grid layout) */}
        {availableSpots.slice(0, 10).map((spot, i) => renderSpot(i * 70 + 50, 50, spot))}
        {availableSpots.slice(10, 20).map((spot, i) => renderSpot(i * 70 + 50, 200, spot))}
        {availableSpots.slice(20, 30).map((spot, i) => renderSpot(i * 70 + 50, 450, spot))}
        
        {/* Driveway Simulation */}
        <path d="M 0 350 L 800 350" stroke="#cbd5e1" strokeWidth="40" strokeDasharray="20 20" opacity="0.5" />
      </svg>
    </div>
  );
}
