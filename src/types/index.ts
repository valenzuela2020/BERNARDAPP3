// src/types/index.ts
// ─────────────────────────────────────────────────────────────
//  Bernardapp · Tipos TypeScript globales
//  Coinciden exactamente con el schema.sql de la Fase 1
// ─────────────────────────────────────────────────────────────

// ── ORGANIZACIÓN ─────────────────────────────────────────────
export type Plan = 'starter' | 'professional' | 'enterprise';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  nit?: string;
  country: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  plan: Plan;
  max_equipment: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ── USUARIOS ──────────────────────────────────────────────────
export type UserRole = 'owner' | 'admin' | 'manager' | 'technician' | 'operator' | 'viewer';

export interface Profile {
  id: string;
  org_id: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  role: UserRole;
  is_active: boolean;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

// ── EQUIPO ────────────────────────────────────────────────────
export type EquipmentCategory =
  | 'excavadora' | 'volqueta' | 'compactadora' | 'motoniveladora'
  | 'cargador' | 'retroexcavadora' | 'grua' | 'concretera'
  | 'bulldozer' | 'vibrocompactador' | 'trailer' | 'otro';

export type EquipmentStatus =
  | 'disponible' | 'en_operacion' | 'en_mantenimiento'
  | 'averiado' | 'en_transporte' | 'dado_de_baja';

export type FuelType = 'diesel' | 'gasolina' | 'electrico' | 'gas' | 'hibrido';

export interface Equipment {
  id: string;
  org_id: string;
  internal_code: string;
  name: string;
  brand?: string;
  model?: string;
  serial_number?: string;
  year?: number;
  plate?: string;
  category: EquipmentCategory;
  subcategory?: string;
  status: EquipmentStatus;
  engine_brand?: string;
  engine_model?: string;
  engine_serial?: string;
  horsepower?: number;
  weight_kg?: number;
  fuel_type?: FuelType;
  fuel_capacity_l?: number;
  hour_meter: number;
  odometer_km: number;
  current_location?: string;
  latitude?: number;
  longitude?: number;
  purchase_price?: number;
  purchase_date?: string;
  depreciation_years?: number;
  residual_value?: number;
  cost_per_hour?: number;
  next_pm_date?: string;
  next_pm_hours?: number;
  pm_interval_hours?: number;
  main_photo_url?: string;
  qr_code?: string;
  notes?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// Vista enriquecida para listados
export interface EquipmentView extends Equipment {
  pm_status: 'AL_DIA' | 'PROXIMO' | 'VENCIDO';
  current_project?: string;
  project_id?: string;
}

// ── PROYECTO ──────────────────────────────────────────────────
export type ProjectStatus = 'planificacion' | 'activo' | 'pausado' | 'finalizado' | 'cancelado';

export interface Project {
  id: string;
  org_id: string;
  code: string;
  name: string;
  client_name?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  status: ProjectStatus;
  start_date?: string;
  end_date?: string;
  budget?: number;
  manager_id?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// ── ÓRDENES DE TRABAJO ────────────────────────────────────────
export type WOType = 'preventivo' | 'correctivo' | 'predictivo' | 'inspeccion';
export type WOPriority = 'baja' | 'normal' | 'alta' | 'critica';
export type WOStatus =
  | 'abierta' | 'asignada' | 'en_proceso'
  | 'pausada' | 'pendiente_repuesto' | 'cerrada' | 'cancelada';

export type FailureType =
  | 'mecanica' | 'electrica' | 'hidraulica' | 'neumatica'
  | 'estructura' | 'desgaste' | 'operacion_incorrecta' | 'otro';

export interface WorkOrder {
  id: string;
  org_id: string;
  wo_number: string;
  equipment_id: string;
  project_id?: string;
  plan_id?: string;
  wo_type: WOType;
  priority: WOPriority;
  status: WOStatus;
  title: string;
  description?: string;
  failure_cause?: string;
  failure_type?: FailureType;
  assigned_to?: string;
  reported_hours?: number;
  start_hours?: number;
  close_hours?: number;
  reported_at: string;
  scheduled_date?: string;
  started_at?: string;
  closed_at?: string;
  due_date?: string;
  work_performed?: string;
  root_cause?: string;
  recommendations?: string;
  labor_hours: number;
  labor_cost: number;
  parts_cost: number;
  total_cost: number;
  technician_signature?: string;
  supervisor_signature?: string;
  signed_at?: string;
  reported_by?: string;
  created_at: string;
  updated_at: string;
  // Joins
  equipment?: Pick<Equipment, 'id' | 'internal_code' | 'name' | 'category'>;
  technician?: Pick<Profile, 'id' | 'full_name' | 'email'>;
}

// ── PLAN DE MANTENIMIENTO ─────────────────────────────────────
export type PlanType = 'preventivo' | 'predictivo' | 'legal';
export type TriggerType = 'horas' | 'dias' | 'km' | 'calendario';

export interface MaintenancePlan {
  id: string;
  org_id: string;
  equipment_id: string;
  name: string;
  plan_type: PlanType;
  trigger_type: TriggerType;
  trigger_value: number;
  estimated_hours?: number;
  is_active: boolean;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  tasks?: MaintenancePlanTask[];
}

export interface MaintenancePlanTask {
  id: string;
  plan_id: string;
  org_id: string;
  order_num: number;
  description: string;
  category?: string;
  estimated_min?: number;
  requires_part: boolean;
  part_id?: string;
  part_qty: number;
}

// ── DOCUMENTOS ────────────────────────────────────────────────
export type DocType =
  | 'manual_operacion' | 'manual_mantenimiento' | 'ficha_tecnica'
  | 'soat' | 'seguro' | 'tecnicomecanica' | 'permiso_operacion'
  | 'certificado' | 'factura_compra' | 'otro';

export interface EquipmentDocument {
  id: string;
  org_id: string;
  equipment_id: string;
  doc_type: DocType;
  name: string;
  file_url: string;
  file_size_kb?: number;
  issue_date?: string;
  expiry_date?: string;
  notes?: string;
  uploaded_by?: string;
  created_at: string;
}

// ── REGISTRO DE HORAS ─────────────────────────────────────────
export interface HourLog {
  id: string;
  org_id: string;
  equipment_id: string;
  project_id?: string;
  log_date: string;
  hours_reading: number;
  km_reading?: number;
  fuel_liters?: number;
  operator_id?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
}

// ── ALERTAS ───────────────────────────────────────────────────
export type AlertType =
  | 'pm_proximo' | 'pm_vencido' | 'documento_por_vencer'
  | 'documento_vencido' | 'averia_critica' | 'combustible_alto'
  | 'wo_vencida' | 'sin_operador';

export type AlertSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface Alert {
  id: string;
  org_id: string;
  equipment_id?: string;
  work_order_id?: string;
  document_id?: string;
  alert_type: AlertType;
  severity: AlertSeverity;
  title: string;
  message?: string;
  is_read: boolean;
  is_resolved: boolean;
  resolved_by?: string;
  resolved_at?: string;
  due_date?: string;
  created_at: string;
}

// ── DASHBOARD KPIs ────────────────────────────────────────────
export interface DashboardKPIs {
  org_id: string;
  total_equipment: number;
  available: number;
  in_operation: number;
  in_maintenance: number;
  broken_down: number;
  utilization_pct: number;
}

// ── FORMULARIOS ───────────────────────────────────────────────
export interface CreateEquipmentForm {
  internal_code: string;
  name: string;
  brand: string;
  model: string;
  serial_number?: string;
  year?: number;
  plate?: string;
  category: EquipmentCategory;
  fuel_type?: FuelType;
  horsepower?: number;
  weight_kg?: number;
  hour_meter?: number;
  pm_interval_hours?: number;
  purchase_price?: number;
  purchase_date?: string;
  cost_per_hour?: number;
  current_location?: string;
  notes?: string;
}

export interface CreateWorkOrderForm {
  equipment_id: string;
  project_id?: string;
  wo_type: WOType;
  priority: WOPriority;
  title: string;
  description?: string;
  failure_type?: FailureType;
  assigned_to?: string;
  scheduled_date?: string;
  due_date?: string;
  reported_hours?: number;
}

// ── MISC ──────────────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: unknown;
}

// ── REPUESTOS ─────────────────────────────────────────────────
export type SparePartCategory =
  | 'filtros' | 'aceites' | 'correas' | 'frenos' | 'electrico'
  | 'hidraulico' | 'neumatico' | 'rodamientos' | 'estructura' | 'otro';

export interface SparePart {
  id: string;
  org_id: string;
  code: string;
  name: string;
  brand?: string;
  part_number?: string;
  category?: SparePartCategory;
  unit: string;
  stock_qty: number;
  min_stock: number;
  unit_cost?: number;
  location?: string;
  supplier?: string;
  notes?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSparePartForm {
  code: string;
  name: string;
  brand?: string;
  part_number?: string;
  category?: SparePartCategory;
  unit?: string;
  stock_qty: number;
  min_stock?: number;
  unit_cost?: number;
  location?: string;
  supplier?: string;
  notes?: string;
}
