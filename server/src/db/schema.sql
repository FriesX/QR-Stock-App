-- QR Stock App schema (PostgreSQL 14+)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'TECHNICIAN', 'USER')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Workstation code is unique per location (N001 may exist on several floors)
CREATE TABLE IF NOT EXISTS workstations (
  id SERIAL PRIMARY KEY,
  location_id INT NOT NULL REFERENCES locations(id),
  code TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (location_id, code)
);

CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  asset_code TEXT NOT NULL UNIQUE,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('CPU', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET')),
  seq INT NOT NULL,
  serial_number TEXT NOT NULL UNIQUE,
  location_id INT NOT NULL REFERENCES locations(id),
  workstation_id INT REFERENCES workstations(id),
  status TEXT NOT NULL DEFAULT 'Up Running' CHECK (status IN ('New', 'Up Running', 'Broken', 'Repaired', 'Replaced')),
  replaced_by_id INT REFERENCES assets(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'Replaced' OR replaced_by_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_assets_loc ON assets(location_id);
CREATE INDEX IF NOT EXISTS idx_assets_ws ON assets(workstation_id);

CREATE TABLE IF NOT EXISTS asset_history (
  id SERIAL PRIMARY KEY,
  asset_id INT NOT NULL REFERENCES assets(id),
  event TEXT NOT NULL,
  detail TEXT,
  user_id INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  asset_id INT NOT NULL REFERENCES assets(id),
  issue_notes TEXT NOT NULL,
  resolution TEXT,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
  created_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ticket_attachments (
  id SERIAL PRIMARY KEY,
  ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_sessions (
  id SERIAL PRIMARY KEY,
  location_id INT NOT NULL REFERENCES locations(id),
  status TEXT NOT NULL DEFAULT 'In Progress' CHECK (status IN ('In Progress', 'Completed')),
  started_by INT REFERENCES users(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS audit_scans (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES audit_sessions(id) ON DELETE CASCADE,
  scanned_code TEXT NOT NULL,
  asset_id INT REFERENCES assets(id),
  result TEXT NOT NULL CHECK (result IN ('MATCHED', 'UNKNOWN', 'MISMATCH_LOC', 'DUPLICATE', 'MISSING')),
  scanned_by INT REFERENCES users(id),
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_scans_session ON audit_scans(session_id);
