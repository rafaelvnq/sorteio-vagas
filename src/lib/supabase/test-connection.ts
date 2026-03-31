import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from './client';

async function testConnection() {
  console.log("--- TESTANDO CONEXÃO COM SUPABASE ---");
  console.log("URL:", process.env.NEXT_PUBLIC_SUPABASE_URL);

  const supabase = createClient();

  try {
    // 1. Tentar buscar as tabelas (ou qualquer dado simples)
    // Se o banco estiver vazio, isso pelo menos valida a conectividade e a chave anon
    const { data, error } = await supabase.from('towers').select('count', { count: 'exact', head: true });

    if (error) {
       if (error.code === 'PGRST116' || error.message.includes('not found')) {
           console.log("✅ Conexão estabelecida com sucesso!");
           console.log("⚠️ Nota: A tabela 'towers' ainda não existe no seu banco. Você precisa rodar as migrations.");
       } else {
           console.log("❌ Erro de conexão/autenticação:");
           console.error(error);
       }
    } else {
      console.log("✅ Conexão estabelecida e tabela 'towers' encontrada!");
    }
  } catch (err) {
    console.log("❌ Erro fatal ao tentar conectar:");
    console.error(err);
  }
}

testConnection();
