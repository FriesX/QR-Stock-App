CREATE TABLE repair_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    asset_id UUID REFERENCES assets(id) NOT NULL,
    reported_by UUID NOT NULL, -- Di produksi ini reference ke tabel users
    assigned_to UUID NULL,
    issue_notes TEXT NOT NULL,
    diagnosis_notes TEXT NULL,
    resolution_notes TEXT NULL,
    status VARCHAR(20) NOT NULL,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);