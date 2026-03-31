-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Towers table
CREATE TABLE towers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    total_spots INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Units table (Custom Auth & Domain Data)
CREATE TABLE units (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    apartment_number TEXT NOT NULL,
    email TEXT,
    category TEXT NOT NULL CHECK (category IN ('PCD', 'Idoso', 'Geral')),
    audit_id VARCHAR(3) UNIQUE NOT NULL, -- Generated 3-digit alfanum
    auth_code_hash TEXT, -- Hashed 6-digit alfanum
    status_priority BOOLEAN DEFAULT FALSE, -- Set by Admin manually
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tower_id, apartment_number)
);

-- Parking Spots table
CREATE TABLE spots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    spot_number TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Simples', 'Gaveta')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tower_id, spot_number)
);

-- Resident Preferences
CREATE TABLE preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    spot_id UUID REFERENCES spots(id) ON DELETE CASCADE,
    rank INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(unit_id, spot_id),
    UNIQUE(unit_id, rank)
);

-- Drawing Execution
CREATE TABLE drawings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tower_id UUID REFERENCES towers(id) ON DELETE CASCADE,
    seed_lottery TEXT, -- Federal Lottery 5-digit number
    status TEXT NOT NULL CHECK (status IN ('Open', 'Processing', 'Completed')) DEFAULT 'Open',
    processed_at TIMESTAMP WITH TIME ZONE,
    result_json JSONB, -- Final snapshot
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Results (Audit Log)
CREATE TABLE drawing_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    drawing_id UUID REFERENCES drawings(id) ON DELETE CASCADE,
    unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
    spot_id UUID REFERENCES spots(id) ON DELETE CASCADE,
    round INTEGER NOT NULL,
    decision_log TEXT NOT NULL, -- Step by step for this unit
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE towers ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawings ENABLE ROW LEVEL SECURITY;
ALTER TABLE drawing_results ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- Basic RLS Policies (Will be refined via Supabase Dashboard / Admin APIs)
-- These are placeholder policies to ensure default secure posture.
-- --------------------------------------------------------

-- Towers: Public read access
CREATE POLICY "Towers are viewable by everyone" ON towers FOR SELECT USING (true);

-- Units: Read access for their own record (to be implemented with custom auth later)
CREATE POLICY "Units are readable by everyone temporarily" ON units FOR SELECT USING (true);

-- Spots: Public read access
CREATE POLICY "Spots are viewable by everyone" ON spots FOR SELECT USING (true);

-- Preferences: Residents can read/write their own (to be linked to custom auth)
CREATE POLICY "Preferences are readable by everyone temporarily" ON preferences FOR SELECT USING (true);
CREATE POLICY "Preferences are insertable temporarily" ON preferences FOR INSERT WITH CHECK (true);
CREATE POLICY "Preferences are updatable temporarily" ON preferences FOR UPDATE USING (true);
CREATE POLICY "Preferences are deletable temporarily" ON preferences FOR DELETE USING (true);

-- Drawings: Public read
CREATE POLICY "Drawings are viewable by everyone" ON drawings FOR SELECT USING (true);

-- Drawing Results: Public read
CREATE POLICY "Results are viewable by everyone" ON drawing_results FOR SELECT USING (true);
