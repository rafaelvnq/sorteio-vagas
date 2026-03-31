"use server";

import { createClient } from "@/lib/supabase/server";
import { verifyAuthCode } from "@/lib/auth/utils";
import { createSession } from "@/lib/auth/session";

export interface LoginResult {
  success: boolean;
  message: string;
}

/**
 * Server action to authenticate a resident.
 * Checks the tower name, apartment number, and plaintext access code.
 */
export async function residentLogin(
  towerName: string,
  apartmentNumber: string,
  plainCode: string
): Promise<LoginResult> {
  const supabase = await createClient();

  // 1. Find the Tower
  const { data: tower, error: towerError } = await supabase
    .from("towers")
    .select("id")
    .eq("name", towerName)
    .single();

  if (towerError || !tower) {
    return { success: false, message: "Torre não encontrada." };
  }

  // 2. Find the Unit
  const { data: unit, error: unitError } = await supabase
    .from("units")
    .select("id, auth_code_hash")
    .eq("tower_id", tower.id)
    .eq("apartment_number", apartmentNumber)
    .single();

  if (unitError || !unit) {
    return { success: false, message: "Unidade não encontrada." };
  }

  // 3. Verify Code
  if (!unit.auth_code_hash) {
     return { success: false, message: "Código de acesso não configurado para esta unidade." };
  }

  const isValid = await verifyAuthCode(plainCode, unit.auth_code_hash);

  if (!isValid) {
    return { success: false, message: "Código de acesso incorreto." };
  }

  // 4. Update last_login_at
  await supabase
    .from("units")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", unit.id);

  // 5. Create Session (Cookie)
  await createSession({
    unitId: unit.id,
    towerId: tower.id,
    apartmentNumber,
    role: "resident",
  });

  return { success: true, message: "Login realizado com sucesso." };
}

export async function adminLogin(password: string): Promise<LoginResult> {
    // Implement admin login (e.g. against a fixed env var or separate admins table)
    // For now, using a simple environment variable check for MVP
    const adminPass = process.env.ADMIN_PASSWORD;
    if (!adminPass) {
        return { success: false, message: "Sistema Administrativo não configurado." };
    }

    if (password === adminPass) {
        await createSession({
            unitId: 'admin',
            towerId: 'all',
            apartmentNumber: 'admin',
            role: "admin",
        });
        return { success: true, message: "Acesso administrativo concedido." };
    }

    return { success: false, message: "Senha incorreta." };
}
