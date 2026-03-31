import { executeDrawingCorte, type Unit, type Spot } from './corte';

// --- MOCK DATA ---
const mockSpots: Spot[] = Array.from({ length: 15 }, (_, i) => ({
  id: `S${i + 1}`,
  number: `${i + 1}A`,
  type: i % 3 === 0 ? "Gaveta" : "Simples",
}));

const mockUnits: Unit[] = [
  { id: 'u1', audit_id: 'A01', category: 'PCD', preferences: ['S1', 'S2', 'S3'] },
  { id: 'u2', audit_id: 'A02', category: 'Idoso', preferences: ['S5', 'S6'] },
  { id: 'u3', audit_id: 'A03', category: 'Geral', preferences: ['S10'] },
  { id: 'u4', audit_id: 'A04', category: 'Idoso', preferences: ['S5', 'S6', 'S7'] },
  { id: 'u5', audit_id: 'A05', category: 'Geral', preferences: ['S11', 'S12'] },
  { id: 'u6', audit_id: 'A06', category: 'Geral', preferences: ['S2'] }, // Will conflict with PCD if seed favors them
];

// --- TEST EXECUTION ---
console.log("=== INICIANDO TESTE DO ALGORITMO DE CORTE ===");
console.log("Semente da Loteria Federal: 95482");
console.log(`Total de Unidades: ${mockUnits.length}`);

// R = Seed % N
// 95482 % 6 = 4. 
// Starting Index should be 4 (which is 'A05'). Array: A05, A06, A01, A02, A03, A04.

const results = executeDrawingCorte(95482, mockUnits, mockSpots, 1);

console.log("\n--- RESULTADOS DA ALOCAÇÃO ---");
results.forEach(res => {
  console.log(`[Rodada ${res.round}] Unidade ${res.auditId} -> Vaga ${res.spotId}`);
  console.log(`   Histórico: ${res.decisionLog.join(' | ')}`);
});

console.log("\nVerificação:");
if (results.length === mockUnits.length) {
    console.log("✅ Todas as unidades foram alocadas.");
} else {
    console.log(`❌ Erro: ${results.length} alocadas, esperado ${mockUnits.length}.`);
}

const pcdResult = results.find(r => r.auditId === 'A01');
if (pcdResult && pcdResult.spotId === 'S1') {
    console.log("✅ PCD (A01) pegou sua primeira preferência (S1) com sucesso.");
}
