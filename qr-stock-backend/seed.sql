-- 1. Masukkan 1 Lokasi (Lantai 2)
INSERT INTO locations (code, name) VALUES ('LT-02', 'Lantai 2');

-- 2. Masukkan 1 Workstation (N001) di Lantai 2
INSERT INTO workstations (location_id, code, name) 
SELECT id, 'N001', 'Workstation N001' FROM locations WHERE code = 'LT-02';

-- 3. Masukkan 1 Aset CPU ke N001 dengan Unique ID "AST-CPU-000001"
INSERT INTO assets (workstation_id, unique_asset_id, asset_type, device_status)
SELECT id, 'AST-CPU-000001', 'CPU', 'Up Running' FROM workstations WHERE code = 'N001';