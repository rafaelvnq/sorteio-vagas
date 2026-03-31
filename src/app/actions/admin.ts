"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { executeDrawingCorte, type Unit as AlgoUnit, type Spot as AlgoSpot } from "@/lib/algorithm/corte";

/**
 * Saves the condominium towers configuration.
 * Upserts tower names and their unit counts.
 */
export async function saveTowersAction(condoName: string, towers: { 
    id?: string; 
    name: string; 
    unit_count: number;
    spot_count: number; // Added spot_count
    reserved_pcd?: number;
    reserved_elderly?: number;
}[]) {
  const supabase = await createClient();

  // 1. Save Condo Name
  await supabase.from('app_settings').upsert({ key: 'condo_name', value: condoName });

  // 2. Batch upsert towers
  const { error } = await supabase.from('towers').upsert(
    towers.map(t => ({
      id: t.id, 
      name: t.name,
      total_units: t.unit_count,
      total_spots: t.spot_count, // Saving total_spots
      reserved_pcd: t.reserved_pcd || 0,
      reserved_elderly: t.reserved_elderly || 0,
    })),
    { onConflict: 'id' } // Use ID as conflict key if possible, or omit for auto
  );

  if (error) {
    console.error("Error saving towers:", error);
    const message = error.code === '23505' ? "Já existe uma torre com este nome." : error.message;
    return { success: false, message: `Erro ao salvar: ${message}` };
  }

  revalidatePath("/admin/condominio");
  revalidatePath("/dashboard");
  return { success: true, message: "Configuração salva com sucesso!" };
}

export async function getLiveDrawAdminDataAction() {
    console.log("DEBUG: getLiveDrawAdminDataAction called");
    try {
        const { verifySession } = await import('@/lib/auth/session');
        const session = await verifySession();
        if (session?.role !== 'admin') {
            return { isAdmin: false, towers: [] };
        }
        
        const supabase = await createClient();
        
        // Fetch towers with counts of units and spots
        const { data: towers } = await supabase
            .from('towers')
            .select(`
                id, 
                name,
                units:units(count),
                spots:spots(count)
            `)
            .order('name');
        
        const enrichedTowers = (towers || []).map(t => ({
            id: t.id,
            name: t.name,
            unitCount: (t.units as any)[0]?.count || 0,
            spotCount: (t.spots as any)[0]?.count || 0
        }));

        return { isAdmin: true, towers: enrichedTowers };
    } catch (e: any) {
        console.error("Error in getLiveDrawAdminDataAction:", e);
        return { isAdmin: false, towers: [] };
    }
}

export async function fetchTowersWithStatsAction() {
    console.log("DEBUG: fetchTowersWithStatsAction called");
    try {
        const supabase = await createClient();
        
        // 1. Fetch Towers
        const { data: towers, error: tErr } = await supabase
            .from('towers')
            .select(`id, name, total_units, total_spots, reserved_pcd, reserved_elderly`)
            .order('name');
        
        if (tErr) {
            console.error("fetchTowersWithStatsAction: Towers query failed", tErr);
            return { success: false, error: tErr.message, data: [] };
        }

        // 2. Fetch Units
        const { data: units } = await supabase.from('units').select('tower_id, category');

        // 3. Fetch Spots
        const { data: spots } = await supabase.from('spots').select('tower_id');
        
        const towersWithStats = (towers || []).map(t => {
            const tUnits = (units || []).filter((u: any) => u.tower_id === t.id);
            const tSpots = (spots || []).filter((s: any) => s.tower_id === t.id);
            
            return {
                ...t,
                registered_total: tUnits.length,
                registered_pcd: tUnits.filter((u: any) => u.category === 'PCD').length,
                registered_elderly: tUnits.filter((u: any) => u.category === 'Idoso').length,
                registered_spots: tSpots.length
            };
        });
        
        console.log(`DEBUG: fetchTowersWithStatsAction returning ${towersWithStats.length} towers`);
        return { success: true, data: towersWithStats };
    } catch (e: any) {
        console.error("fetchTowersWithStatsAction: Unexpected error", e);
        return { success: false, error: e.message || "Erro inesperado", data: [] };
    }
}

export async function fetchTowersAction() {
    const supabase = await createClient();
    const { data } = await supabase.from('towers').select('id, name, total_spots').order('name');
    return data || [];
}

/**
 * Saves a single unit or updates an existing one.
 */
export async function saveUnitAction(formData: {
  towerId: string;
  apartmentNumber: string;
  email: string;
  category: "PCD" | "Idoso" | "Geral";
}) {
  const supabase = await createClient();
  
  // 1. Fetch tower info for capacity check
  const { data: tower, error: towerError } = await supabase
    .from('towers')
    .select('total_units')
    .eq('id', formData.towerId)
    .single();

  if (towerError || !tower) {
    return { success: false, message: "Torre não encontrada." };
  }

  // 2. Check current unit count
  const { count: existingCount, error: countError } = await supabase
    .from('units')
    .select('*', { count: 'exact', head: true })
    .eq('tower_id', formData.towerId);

  if (countError) {
    return { success: false, message: "Erro ao verificar capacidade." };
  }

  if (existingCount !== null && existingCount >= (tower.total_units || 0)) {
    return { 
      success: false, 
      message: `Capacidade esgotada! Esta torre só permite ${tower.total_units} unidades.` 
    };
  }

  // 3. Generate a random 3-digit Audit ID (e.g. X2D)
  const auditId = Math.random().toString(36).substring(2, 5).toUpperCase();

  // 4. Upsert the unit
  const { error } = await supabase.from('units').upsert({
    tower_id: formData.towerId,
    apartment_number: formData.apartmentNumber,
    email: formData.email,
    category: formData.category,
    audit_id: auditId,
  });

  if (error) {
    console.error("Error saving unit:", error);
    const message = error.code === '23505' ? "Esta unidade já está cadastrada nesta torre." : error.message;
    return { success: false, message: `Erro ao salvar unidade: ${message}` };
  }

  revalidatePath("/admin/unidades");
  return { success: true, message: "Unidade cadastrada com sucesso!" };
}

export async function deleteUnitAction(unitId: string) {
    const supabase = await createClient();
    const { error } = await supabase.from('units').delete().eq('id', unitId);
    if (error) return { success: false, message: "Erro ao excluir unidade" };
    revalidatePath("/admin/unidades");
    return { success: true, message: "Unidade excluída com sucesso!" };
}

export async function updateUnitAction(unitId: string, data: any) {
    const supabase = await createClient();
    const { error } = await supabase
        .from('units')
        .update({
            apartment_number: data.apartmentNumber,
            email: data.email,
            category: data.category,
            tower_id: data.towerId
        })
        .eq('id', unitId);

    if (error) {
        console.error("Update Error:", error);
        return { success: false, message: "Erro ao atualizar unidade" };
    }
    revalidatePath("/admin/unidades");
    return { success: true, message: "Unidade atualizada com sucesso!" };
}

export async function resendPasswordAction(unitId: string) {
    // Para o MVP, apenas simulamos o disparo. 
    // Em produção, isso chamaria o serviço do Resend com o token salvo ou geraria um novo.
    return { success: true, message: "Código de acesso enviado para o e-mail do morador!" };
}

/**
 * Executes the drawing process for a specific tower.
 */
export async function executeDrawingAction(towerId: string, providedSeed?: string) {
    const supabase = await createClient();

    // 1. Fetch Configs (Priority & Seed)
    const { data: settings } = await supabase.from('app_settings').select('key, value');
    const priorityJson = settings?.find(s => s.key === 'drawing_priority')?.value || '["PCD", "Idoso", "Geral"]';
    const seed = providedSeed || settings?.find(s => s.key === 'drawing_seed')?.value || Math.floor(Math.random() * 100000).toString();
    const priorityOrder = JSON.parse(priorityJson);

    // 2. Fetch Tower for Quotas
    const { data: tower } = await supabase
        .from('towers')
        .select('*')
        .eq('id', towerId)
        .single();

    if (!tower) return { success: false, message: "Torre não encontrada." };

    // 3. Fetch Units with Preferences
    const { data: rawUnits } = await supabase
        .from('units')
        .select(`
            id,
            audit_id,
            category,
            preferences:preferences(spot_id, rank)
        `)
        .eq('tower_id', towerId);

    // 4. Fetch Spots
    const { data: rawSpots } = await supabase
        .from('spots')
        .select('id, spot_number, type')
        .eq('tower_id', towerId);

    if (!rawUnits || !rawSpots || rawUnits.length === 0 || rawSpots.length === 0) {
        return { success: false, message: "Dados insuficientes para o sorteio (unidades ou vagas)." };
    }

    // 5. Map to Algorithm Types
    const algorithmUnits: AlgoUnit[] = rawUnits.map(u => ({
        id: u.id,
        audit_id: u.audit_id || "N/A",
        category: u.category as any,
        preferences: (u.preferences as any[])
            .sort((a, b) => a.rank - b.rank)
            .map(p => p.spot_id)
    }));

    const algorithmSpots: AlgoSpot[] = rawSpots.map(s => ({
        id: s.id,
        number: s.spot_number,
        type: s.type as any
    }));

    // 6. Run Algorithm
    const { results, metaLogs } = executeDrawingCorte(
        Number(seed),
        algorithmUnits,
        algorithmSpots,
        tower.reserved_elderly || 0,
        tower.reserved_pcd || 999,
        priorityOrder[0] as "PCD" | "Idoso" // Take the first from priority list
    );

    // 7. Create Drawing Record
    const { data: drawing, error: drawingError } = await supabase
        .from('drawings')
        .insert({
            tower_id: towerId,
            seed_lottery: seed,
            status: 'Completed',
            processed_at: new Date().toISOString()
        })
        .select()
        .single();

    if (drawingError) return { success: false, message: "Erro ao criar registro do sorteio." };

    // 8. Bulk Insert Results
    const resultsToInsert = results.map(res => ({
        drawing_id: drawing.id,
        unit_id: res.unitId,
        spot_id: res.spotId,
        round: res.round,
        decision_log: res.decisionLog.join(" | ")
    }));

    const { error: resultsError } = await supabase.from('drawing_results').insert(resultsToInsert);
    if (resultsError) return { success: false, message: "Erro ao salvar resultados." };

    // 7. Broadcast real-time event
    await supabase.channel('drawing-live').send({
        type: 'broadcast',
        event: 'drawing_result',
        payload: { results, metaLogs, towerId, seed }
    });

    revalidatePath("/admin/configuracoes");
    revalidatePath("/auditoria");
    return { success: true, message: "Sorteio executado e transmitido com sucesso!" };
}

/**
 * Fetches the latest drawing results for the Audit Portal.
 */
export async function rollbackDrawingAction(towerId: string) {
    try {
        const { verifySession } = await import('@/lib/auth/session');
        const session = await verifySession();
        if (session?.role !== 'admin') {
            return { success: false, message: "Acesso negado. Apenas administradores podem reverter sorteios." };
        }

        const supabase = await createClient();

        let query = supabase.from('drawings').delete();
        
        if (towerId !== 'all') {
            query = query.eq('tower_id', towerId);
        } else {
            // Delete all to reset
            query = query.neq('status', 'placeholder_for_all'); 
        }

        const { error } = await query;

        if (error) {
            console.error("Error rolling back drawing:", error);
            return { success: false, message: `Erro ao reverter: ${error.message}` };
        }

        return { success: true, message: towerId === 'all' ? "Sorteio geral revertido com sucesso!" : "Sorteio da torre revertido com sucesso!" };
    } catch (e: any) {
        return { success: false, message: "Erro interno ao reverter sorteio." };
    }
}

export async function fetchDrawingResultsAction() {
    const supabase = await createClient();
    
    // Fetch latest drawing
    const { data: drawing } = await supabase
        .from('drawings')
        .select(`
            *,
            towers(name),
            results:drawing_results(
                id,
                round,
                decision_log,
                unit:units(audit_id, apartment_number, category),
                spot:spots(spot_number)
            )
        `)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

    if (!drawing) return null;

    return {
        tower: drawing.towers?.name || "N/A",
        date: drawing.processed_at,
        seed: drawing.seed_lottery,
        results: drawing.results.map((r: any) => ({
            auditId: r.unit.audit_id,
            unit: r.unit.apartment_number,
            category: r.unit.category,
            vaga: r.spot.spot_number,
            round: r.round,
            logs: r.decision_log.split(" | ")
        }))
    };
}

/**
 * Saves a resident's parking spot preferences.
 */
export async function savePreferencesAction(unitId: string, spotIds: string[]) {
    const supabase = await createClient();

    // 1. Delete existing preferences for this unit
    await supabase.from('preferences').delete().eq('unit_id', unitId);

    // 2. Prepare new preferences
    const preferencesData = spotIds.map((spotId, index) => ({
        unit_id: unitId,
        spot_id: spotId,
        rank: index + 1
    }));

    // 3. Batch insert
    const { error } = await supabase.from('preferences').insert(preferencesData);

    if (error) {
        console.error("Error saving preferences:", error);
        return { success: false, message: "Erro ao salvar suas escolhas." };
    }

    revalidatePath("/morador/preferencias");
    return { success: true, message: "Preferências salvas com sucesso!" };
}

/**
 * Fetches all units for a specific tower.
 */
export async function fetchUnitsByTowerAction(towerId: string) {
    const supabase = await createClient();
    const { data: units } = await supabase
        .from('units')
        .select('id, apartment_number, category')
        .eq('tower_id', towerId)
        .order('apartment_number');
    
    return units || [];
}

/**
 * Saves a parking spot (create or update).
 */
export async function saveSpotAction(data: {
    id?: string;
    towerId: string;
    spotNumber: string;
    type: "Simples" | "Gaveta";
}) {
    const supabase = await createClient();

    // 1. Capacity Check (only if it's a NEW spot)
    if (!data.id) {
        const { data: tower, error: towerError } = await supabase
            .from('towers')
            .select('total_spots')
            .eq('id', data.towerId)
            .single();

        if (towerError || !tower) {
            return { success: false, message: "Torre não encontrada." };
        }

        const { count: existingCount, error: countError } = await supabase
            .from('spots')
            .select('*', { count: 'exact', head: true })
            .eq('tower_id', data.towerId);

        if (countError) {
            return { success: false, message: "Erro ao verificar capacidade da torre." };
        }

        if (existingCount !== null && existingCount >= (tower.total_spots || 0)) {
            return { 
                success: false, 
                message: `Capacidade de vagas esgotada! Esta torre só permite ${tower.total_spots} vagas.` 
            };
        }
    }

    // 2. Perform Save
    const { error } = await supabase.from('spots').upsert({
        id: data.id,
        tower_id: data.towerId,
        spot_number: data.spotNumber,
        type: data.type
    });

    if (error) {
        console.error("Error saving spot:", error);
        const message = error.code === '23505' ? "Este número de vaga já existe nesta torre." : error.message;
        return { success: false, message: `Erro ao salvar vaga: ${message}` };
    }

    revalidatePath("/admin/vagas");
    revalidatePath("/morador/preferencias");
    return { success: true, message: "Vaga salva com sucesso!" };
}

/**
 * Deletes a parking spot.
 */
export async function deleteSpotAction(spotId: string) {
    const supabase = await createClient();
    const { error } = await supabase.from('spots').delete().eq('id', spotId);
    
    if (error) {
        return { success: false, message: "Erro ao excluir vaga." };
    }

    revalidatePath("/admin/vagas");
    revalidatePath("/morador/preferencias");
    return { success: true, message: "Vaga excluída com sucesso!" };
}
