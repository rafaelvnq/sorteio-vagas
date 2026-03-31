import { type Database } from "@/lib/supabase/types";

// Note: Ensure types closely match the Database Schema from Phase 2.
export type UnitCategory = "PCD" | "Idoso" | "Geral";

export interface Unit {
  id: string;
  audit_id: string;
  category: UnitCategory;
  preferences: string[]; // Ordered array of spot_ids
}

export interface Spot {
  id: string;
  number: string;
  type: "Simples" | "Gaveta";
}

export interface AllocationResult {
  unitId: string;
  auditId: string;
  spotId: string;
  spotNumber: string;
  round: number; // 1 = PCD, 2 = Idoso, 3 = Geral, 4 = Remanescente
  decisionLog: string[];
}

/**
 * Core Algorithm for the Parking Spot Drawing (Método do Corte).
 * 
 * 1. Takes the Federal Lottery Seed and calculate starting index: (Seed % TotalUnits) + 1.
 * 2. Creates the "Execution List" by shifting the sorted Primary List.
 * 3. Allocates spots in rounds based on Category rules.
 */
export function executeDrawingCorte(
  seed: number,
  units: Unit[],
  spots: Spot[],
  elderlyQuota: number,
  pcdQuota: number = 9999,
  priorityOrder: "PCD" | "Idoso" = "PCD"
): { results: AllocationResult[], metaLogs: string[] } {
  const metaLogs: string[] = [];
  const results: AllocationResult[] = [];
  const availableSpots = new Set(spots.map(s => s.id));
  
  // Step 1: Create primary list (sorted alphabetically by audit_id for consistency)
  const primaryList = [...units].sort((a, b) => a.audit_id.localeCompare(b.audit_id));
  const totalUnits = primaryList.length;

  if (totalUnits === 0 || spots.length === 0) return { results: [], metaLogs: ["Erro: Dados insuficientes."] };

  metaLogs.push(`LISTA PRIMÁRIA (ORDENADA): [${primaryList.map(u => u.audit_id).join(", ")}]`);

  // Step 2: Calculate starting point (Corte)
  const shiftIndex = seed % totalUnits;
  metaLogs.push(`CÁLCULO: Seed ${seed} % ${totalUnits} Unidades = Ponto de Corte na posição ${shiftIndex}`);

  // Step 3: Create Execution List (circular shift)
  const executionList = [
    ...primaryList.slice(shiftIndex),
    ...primaryList.slice(0, shiftIndex),
  ];
  
  metaLogs.push(`PONTO DE CORTE: A lista inicia agora em "${primaryList[shiftIndex].audit_id}"`);
  metaLogs.push(`LISTA DE EXECUÇÃO DEFINITIVA: [${executionList.map(u => u.audit_id).join(", ")}]`);

  // Keep track of who has been allocated a spot
  const allocatedUnitIds = new Set<string>();
  let elderlyAllocatedCount = 0;
  let pcdAllocatedCount = 0;

  // Helper to try allocating a spot based on preferences
  const tryAllocateByPreference = (unit: Unit, roundNum: number): boolean => {
    const log: string[] = [];
    let allocated = false;

    for (let i = 0; i < unit.preferences.length; i++) {
        const spotId = unit.preferences[i];
        if (availableSpots.has(spotId)) {
            const spotObj = spots.find(s => s.id === spotId);
            availableSpots.delete(spotId);
            allocatedUnitIds.add(unit.id);
            log.push(`Preferência ${i + 1} atendida: Vaga reservada.`);
            
            results.push({
                unitId: unit.id,
                auditId: unit.audit_id,
                spotId: spotId,
                spotNumber: spotObj?.number || "N/A",
                round: roundNum,
                decisionLog: log
            });
            allocated = true;
            break;
        } else {
            log.push(`Tentou Preferência ${i + 1}: Vaga já ocupada.`);
        }
    }
    
    if (!allocated) {
        log.push("Fim das preferências sem sucesso. Encaminhado para rodada Remanescente.");
    }

    return allocated;
  };

  // Define Rounds based on priorityOrder
  const rounds = priorityOrder === "PCD" ? ["PCD", "Idoso"] : ["Idoso", "PCD"];

  // --- ROUND 1 & 2: Priority Categories ---
  for (const category of rounds) {
      for (const unit of executionList) {
          if (unit.category === category && !allocatedUnitIds.has(unit.id)) {
              if (category === "PCD") {
                  if (pcdAllocatedCount < pcdQuota) {
                      const allocated = tryAllocateByPreference(unit, 1);
                      if (allocated) pcdAllocatedCount++;
                  }
              } else if (category === "Idoso") {
                  if (elderlyAllocatedCount < elderlyQuota) {
                      const allocated = tryAllocateByPreference(unit, 2);
                      if (allocated) elderlyAllocatedCount++;
                  }
              }
          }
      }
  }

  // --- ROUND 3: Geral (includes remaining Idosos/PCDs who didn't get quota) ---
  for (const unit of executionList) {
    if (!allocatedUnitIds.has(unit.id)) {
      tryAllocateByPreference(unit, 3);
    }
  }

  // --- ROUND 4: Remanescente ---
  // Those who couldn't get any preferred spot are assigned sequentially to the remaining spots.
  // Using the original order of the remaining spots.
  const remainingSpotsArray = spots.filter(s => availableSpots.has(s.id));
  let fallbackSpotIndex = 0;

  for (const unit of executionList) {
    if (!allocatedUnitIds.has(unit.id)) {
       if (fallbackSpotIndex < remainingSpotsArray.length) {
            const spotToAssign = remainingSpotsArray[fallbackSpotIndex];
            fallbackSpotIndex++;
            availableSpots.delete(spotToAssign.id);
            allocatedUnitIds.add(unit.id);
            
            results.push({
                unitId: unit.id,
                auditId: unit.audit_id,
                spotId: spotToAssign.id,
                spotNumber: spotToAssign.number,
                round: 4,
                decisionLog: ["Nenhuma preferência atendida nas rodadas anteriores.", `Atribuída vaga remanescente sequencial: ${spotToAssign.number}.`]
            });
       } else {
           // This means there are more units than spots!
           break; 
       }
    }
  }

  return { results, metaLogs };
}
