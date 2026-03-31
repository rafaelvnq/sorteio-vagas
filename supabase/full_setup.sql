-- ==========================================
-- Sorteio de Vagas - Script Completo de Inicialização
-- ==========================================

-- 1. Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Tabela de Configurações Globais (NOVO)
CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- 3. Tabela de Torres
CREATE TABLE IF NOT EXISTS towers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    total_units INTEGER DEFAULT 0,
    total_spots INTEGER, -- Pode ser nulo no início
    reserved_pcd INTEGER DEFAULT 0,
    reserved_elderly INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Tabela de Unidades (Moradores)
CREATE TABLE IF NOT EXISTS units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    apartment_number TEXT NOT NULL,
    email TEXT,
    category TEXT NOT NULL CHECK (category IN ('PCD', 'Idoso', 'Geral')),
    audit_id VARCHAR(3) UNIQUE, -- Gerado no cadastro
    auth_code_hash TEXT, -- Gerado no disparo de senhas
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tower_id, apartment_number)
);

-- 5. Tabela de Vagas
CREATE TABLE IF NOT EXISTS spots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    spot_number TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Simples', 'Gaveta')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tower_id, spot_number)
);

-- 6. Tabela de Preferências (Ranking)
CREATE TABLE IF NOT EXISTS preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    spot_id UUID REFERENCES spots(id) ON DELETE CASCADE,
    rank INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(unit_id, spot_id),
    UNIQUE(unit_id, rank)
);

-- 7. Tabela de Sorteios (Execução)
CREATE TABLE IF NOT EXISTS drawings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    seed_lottery TEXT,
    status TEXT NOT NULL CHECK (status IN ('Open', 'Processing', 'Completed')) DEFAULT 'Open',
    processed_at TIMESTAMP WITH TIME ZONE,
    result_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Tabela de Resultados (Log de Auditoria)
CREATE TABLE IF NOT EXISTS drawing_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    drawing_id UUID REFERENCES drawings(id) ON DELETE CASCADE,
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    spot_id UUID REFERENCES spots(id) ON DELETE CASCADE,
    round INTEGER NOT NULL,
    decision_log TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Segurança (RLS) - Liberando para o MVP
-- Nota: Em produção, estas políticas devem ser restritas.
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE towers ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawings ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawing_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público temporário" ON app_settings FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON towers FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON units FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON spots FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON preferences FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON drawings FOR ALL USING (true);
CREATE POLICY "Acesso público temporário" ON drawing_results FOR ALL USING (true);
