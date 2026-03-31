"use server";

import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";
import { generateAuthCode, hashAuthCode } from "@/lib/auth/utils";

const resend = new Resend(process.env.RESEND_API_KEY);

interface GenerateCodesResult {
  success: boolean;
  message: string;
  processedCount: number;
}

/**
 * Admin Action: Generates new authentication codes for all units in a given tower,
 * hashes them, saves them to the database, and emails the plain codes to the residents.
 */
export async function generateAndSendCodes(towerId: string): Promise<GenerateCodesResult> {
  const supabase = await createClient();
  
  // 1. Verify Admin Auth / Roles here (assuming we add role checks later)
  // For now, we trust the caller (would need RLS or server-side admin check in production)

  // 2. Fetch all units for this tower
  const { data: units, error: fetchError } = await supabase
    .from("units")
    .select("id, apartment_number, email")
    .eq("tower_id", towerId);

  if (fetchError) {
    console.error("Error fetching units:", fetchError);
    return { success: false, message: "Erro ao buscar unidades.", processedCount: 0 };
  }

  if (!units || units.length === 0) {
    return { success: false, message: "Nenhuma unidade encontrada para esta torre.", processedCount: 0 };
  }

  let processedCount = 0;

  // 3. Process each unit: generate code, hash, update DB, send email
  // In a real high-volume production scenario, we'd batch these operations and use a worker queue.
  for (const unit of units) {
    if (!unit.email) continue; // Skip units without email

    const plainCode = generateAuthCode();
    const hashedCode = await hashAuthCode(plainCode);

    // Update DB
    const { error: updateError } = await supabase
      .from("units")
      .update({ auth_code_hash: hashedCode })
      .eq("id", unit.id);

    if (updateError) {
      console.error(`Error updating auth code for unit ${unit.id}:`, updateError);
      continue;
    }

    // Send Email via Resend
    try {
      await resend.emails.send({
        from: "Sorteio de Vagas <nao-responda@sorteiodevagas.com.br>", // Keep this general or update with verified domain later
        to: unit.email,
        subject: "Sua Senha de Acesso ao Sorteio de Vagas",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2>Sorteio de Vagas de Garagem</h2>
            <p>Olá,</p>
            <p>Este é o seu código de acesso intransferível para acessar a plataforma de sorteio de vagas do condomínio, representando o apartamento <strong>${unit.apartment_number}</strong>.</p>
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; text-align: center; margin: 24px 0; border: 1px solid #e2e8f0;">
              <span style="font-size: 28px; font-weight: bold; letter-spacing: 4px; color: #2563eb;">${plainCode}</span>
            </div>
            <p><strong>ATENÇÃO:</strong> Não compartilhe este código com ninguém.</p>
            <p>Acesse o sistema no horário marcado pelo administrador para escolher suas vagas de preferência e acompanhar o sorteio.</p>
          </div>
        `,
      });
      processedCount++;
    } catch (emailError) {
      console.error(`Failed to send email to ${unit.email}:`, emailError);
    }
  }

  return { 
    success: true, 
    message: `Códigos gerados e enviados para ${processedCount} unidades com sucesso.`, 
    processedCount 
  };
}
