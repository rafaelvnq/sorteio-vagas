-- 1. Add total_units to towers and make total_spots optional/nullable if not provided during setup
ALTER TABLE towers ADD COLUMN IF NOT EXISTS total_units INTEGER DEFAULT 0;
ALTER TABLE towers ALTER COLUMN total_spots DROP NOT NULL;

-- 2. Add an 'app_settings' table for the Condominium Name
CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- 3. Ensure audit_id and auth_code_hash can be null or handled by the action
ALTER TABLE units ALTER COLUMN audit_id DROP NOT NULL;

-- 4. Unique constraint for tower name to support upsert by name
ALTER TABLE towers ADD CONSTRAINT towers_name_key UNIQUE (name);
