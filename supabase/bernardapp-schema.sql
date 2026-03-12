
-- ── REPUESTOS / SPARE PARTS ─────────────────────────────────────
-- Añadido en revisión de arquitectura v1.1
CREATE TABLE spare_parts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code          VARCHAR(30) NOT NULL,
  name          VARCHAR(150) NOT NULL,
  brand         VARCHAR(80),
  part_number   VARCHAR(80),
  category      VARCHAR(50) CHECK (category IN (
    'filtros','aceites','correas','frenos','electrico',
    'hidraulico','neumatico','rodamientos','estructura','otro'
  )) DEFAULT 'otro',
  unit          VARCHAR(20) DEFAULT 'unidad',
  stock_qty     NUMERIC(10,2) NOT NULL DEFAULT 0,
  min_stock     NUMERIC(10,2) DEFAULT 0,
  unit_cost     NUMERIC(12,2),
  location      VARCHAR(100),
  supplier      VARCHAR(100),
  notes         TEXT,
  is_active     BOOLEAN DEFAULT TRUE,
  created_by    UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (org_id, code)
);

ALTER TABLE spare_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY spare_parts_org ON spare_parts USING (org_id = current_org_id());
