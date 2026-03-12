// src/lib/queries.ts
// ─────────────────────────────────────────────────────────────
//  Bernardapp · Capa de datos
//  Todas las consultas a Supabase están aquí centralizadas.
//  Usadas por React Query hooks en src/hooks/
// ─────────────────────────────────────────────────────────────
import { createClient } from './supabase/client';
import type {
  Equipment, EquipmentView, WorkOrder, Project,
  MaintenancePlan, EquipmentDocument, HourLog, Alert,
  DashboardKPIs, CreateEquipmentForm, CreateWorkOrderForm,
} from '../types';

// ── DASHBOARD ─────────────────────────────────────────────────

export async function getDashboardKPIs(): Promise<DashboardKPIs | null> {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;

  const { data } = await sb
    .from('v_dashboard_kpis')
    .select('*')
    .single();
  return data;
}

export async function getDashboardAlerts(limit = 8) {
  const sb = createClient();
  const { data, error } = await sb
    .from('alerts')
    .select('*')
    .eq('is_resolved', false)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Alert[];
}

export async function getRecentWorkOrders(limit = 10) {
  const sb = createClient();
  const { data, error } = await sb
    .from('v_open_work_orders')
    .select('*')
    .order('reported_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

// ── EQUIPOS ───────────────────────────────────────────────────

export async function getEquipmentList(filters?: {
  status?: string;
  category?: string;
  search?: string;
}) {
  const sb = createClient();
  let query = sb
    .from('v_equipment_status')
    .select('*')
    .eq('is_active', true)
    .order('internal_code', { ascending: true });

  if (filters?.status && filters.status !== 'todos')
    query = query.eq('status', filters.status);
  if (filters?.category && filters.category !== 'todas')
    query = query.eq('category', filters.category);
  if (filters?.search)
    query = query.or(`name.ilike.%${filters.search}%,internal_code.ilike.%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data as EquipmentView[];
}

export async function getEquipmentById(id: string) {
  const sb = createClient();
  const { data, error } = await sb
    .from('equipment')
    .select(`
      *,
      work_orders(id, wo_number, wo_type, priority, status, title, reported_at, closed_at),
      maintenance_plans(id, name, plan_type, trigger_type, trigger_value, is_active,
        maintenance_plan_tasks(id, order_num, description, category, estimated_min)
      ),
      equipment_documents(id, doc_type, name, file_url, expiry_date, issue_date),
      equipment_photos(id, photo_url, caption, taken_at)
    `)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getEquipmentByQR(qrCode: string) {
  const sb = createClient();
  const { data, error } = await sb
    .from('equipment')
    .select('*')
    .eq('qr_code', qrCode)
    .single();
  if (error) throw error;
  return data as Equipment;
}

export async function createEquipment(form: CreateEquipmentForm) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();

  const { data, error } = await sb
    .from('equipment')
    .insert({ ...form, created_by: user?.id })
    .select()
    .single();
  if (error) throw error;
  return data as Equipment;
}

export async function updateEquipment(id: string, updates: Partial<Equipment>) {
  const sb = createClient();
  const { data, error } = await sb
    .from('equipment')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Equipment;
}

export async function updateEquipmentStatus(id: string, status: Equipment['status']) {
  return updateEquipment(id, { status });
}

// ── ÓRDENES DE TRABAJO ────────────────────────────────────────

export async function getWorkOrders(filters?: {
  status?: string;
  type?: string;
  assigned_to?: string;
  equipment_id?: string;
}) {
  const sb = createClient();
  let query = sb
    .from('work_orders')
    .select(`
      *,
      equipment:equipment_id(id, internal_code, name, category, main_photo_url),
      technician:assigned_to(id, full_name, email, avatar_url)
    `)
    .order('reported_at', { ascending: false });

  if (filters?.status && !['todas', 'abiertas'].includes(filters.status))
    query = query.eq('status', filters.status);
  if (filters?.status === 'abiertas')
    query = query.not('status', 'in', '(cerrada,cancelada)');
  if (filters?.type && filters.type !== 'todos')
    query = query.eq('wo_type', filters.type);
  if (filters?.assigned_to)
    query = query.eq('assigned_to', filters.assigned_to);
  if (filters?.equipment_id)
    query = query.eq('equipment_id', filters.equipment_id);

  const { data, error } = await query;
  if (error) throw error;
  return data as WorkOrder[];
}

export async function getWorkOrderById(id: string) {
  const sb = createClient();
  const { data, error } = await sb
    .from('work_orders')
    .select(`
      *,
      equipment:equipment_id(*),
      technician:assigned_to(id, full_name, email, phone, avatar_url),
      project:project_id(id, code, name),
      work_order_tasks(id, order_num, description, is_completed, completed_at, notes),
      work_order_photos(id, photo_url, photo_type, caption, created_at)
    `)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function createWorkOrder(form: CreateWorkOrderForm) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Sesión expirada. Inicia sesión nuevamente.');

  // Generar número de OT
  const { data: orgData } = await sb
    .from('profiles')
    .select('org_id')
    .eq('id', user!.id)
    .single();

  const { data: woNum } = await sb.rpc('generate_wo_number', { p_org_id: orgData?.org_id });

  const { data, error } = await sb
    .from('work_orders')
    .insert({ ...form, wo_number: woNum, reported_by: user?.id, org_id: orgData?.org_id })
    .select()
    .single();
  if (error) throw error;

  // Crear log de auditoría
  await sb.from('audit_log').insert({
    org_id: orgData?.org_id,
    user_id: user?.id,
    action: 'CREATE',
    entity: 'work_orders',
    entity_id: data.id,
    new_data: data,
  });

  return data as WorkOrder;
}

export async function updateWorkOrder(id: string, updates: Partial<WorkOrder>) {
  const sb = createClient();
  const { data, error } = await sb
    .from('work_orders')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as WorkOrder;
}

export async function closeWorkOrder(id: string, payload: {
  work_performed: string;
  labor_hours: number;
  labor_cost?: number;
  root_cause?: string;
  recommendations?: string;
  technician_signature?: string;
  close_hours?: number;
}) {
  return updateWorkOrder(id, {
    ...payload,
    status: 'cerrada',
    closed_at: new Date().toISOString(),
    signed_at: new Date().toISOString(),
  });
}

export async function completeWOTask(taskId: string, completed: boolean) {
  const sb = createClient();
  const { data, error } = await sb
    .from('work_order_tasks')
    .update({ is_completed: completed, completed_at: completed ? new Date().toISOString() : null })
    .eq('id', taskId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── PROYECTOS ─────────────────────────────────────────────────

export async function getProjects(status?: string) {
  const sb = createClient();
  let query = sb
    .from('projects')
    .select(`
      *,
      manager:manager_id(id, full_name),
      equipment_assignments(
        id, status, equipment:equipment_id(id, internal_code, name, category, status)
      )
    `)
    .order('created_at', { ascending: false });

  if (status && status !== 'todos') query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw error;
  return data as (Project & { equipment_assignments: any[] })[];
}

export async function assignEquipmentToProject(
  equipmentId: string,
  projectId: string,
  operatorId?: string,
  dailyRate?: number,
) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Sesión expirada.');
  const { data: profile } = await sb.from('profiles').select('org_id').eq('id', user!.id).single();

  // Cerrar asignación activa previa si existe
  await sb.from('equipment_assignments')
    .update({ status: 'finalizado', actual_return: new Date().toISOString().split('T')[0] })
    .eq('equipment_id', equipmentId)
    .eq('status', 'activo');

  const { data, error } = await sb
    .from('equipment_assignments')
    .insert({
      equipment_id: equipmentId,
      project_id: projectId,
      operator_id: operatorId,
      daily_rate: dailyRate,
      status: 'activo',
      assigned_date: new Date().toISOString().split('T')[0],
      assigned_by: user?.id,
      org_id: profile?.org_id,
    })
    .select()
    .single();
  if (error) throw error;

  // Actualizar estado del equipo
  await updateEquipmentStatus(equipmentId, 'en_operacion');

  return data;
}

// ── PLANES DE MANTENIMIENTO ───────────────────────────────────

export async function getMaintenancePlans(equipmentId?: string) {
  const sb = createClient();
  let query = sb
    .from('maintenance_plans')
    .select(`*, maintenance_plan_tasks(*), equipment:equipment_id(internal_code, name)`)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (equipmentId) query = query.eq('equipment_id', equipmentId);

  const { data, error } = await query;
  if (error) throw error;
  return data as MaintenancePlan[];
}

// ── REGISTRO DE HORAS ─────────────────────────────────────────

export async function logHours(payload: {
  equipment_id: string;
  hours_reading: number;
  fuel_liters?: number;
  km_reading?: number;
  project_id?: string;
  notes?: string;
}) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Sesión expirada.');
  const { data: profile } = await sb.from('profiles').select('org_id').eq('id', user!.id).single();

  const { data, error } = await sb
    .from('hour_logs')
    .insert({
      ...payload,
      log_date: new Date().toISOString().split('T')[0],
      created_by: user?.id,
      org_id: profile?.org_id,
    })
    .select()
    .single();
  if (error) throw error;

  // Actualizar horómetro del equipo (solo si la lectura es MAYOR a la actual)
  const { data: currentEquip } = await sb.from('equipment')
    .select('hour_meter')
    .eq('id', payload.equipment_id)
    .single();
  if (currentEquip && payload.hours_reading > (currentEquip.hour_meter ?? 0)) {
    await sb.from('equipment')
      .update({ hour_meter: payload.hours_reading })
      .eq('id', payload.equipment_id);
  }

  // Generar alerta si PM próximo
  const { data: equip } = await sb.from('equipment')
    .select('next_pm_hours, internal_code, name, org_id')
    .eq('id', payload.equipment_id)
    .single();

  if (equip?.next_pm_hours) {
    const hrsLeft = equip.next_pm_hours - payload.hours_reading;
    if (hrsLeft <= 20) {
      const alertType = hrsLeft <= 0 ? 'pm_vencido' : 'pm_proximo';
      // Dedup: solo crear alerta si no existe una activa del mismo tipo para este equipo
      const { data: existing } = await sb.from('alerts')
        .select('id')
        .eq('equipment_id', payload.equipment_id)
        .eq('alert_type', alertType)
        .eq('is_resolved', false)
        .limit(1);
      if (!existing || existing.length === 0) {
        await sb.from('alerts').insert({
          org_id: equip.org_id,
          equipment_id: payload.equipment_id,
          alert_type: alertType,
          severity: hrsLeft <= 0 ? 'error' : 'warning',
          title: hrsLeft <= 0
            ? `PM VENCIDO: \${equip.internal_code}`
            : `PM próximo: \${equip.internal_code}`,
          message: hrsLeft <= 0
            ? `\${equip.name} superó las horas del mantenimiento preventivo. Atención inmediata requerida.`
            : `\${equip.name} tiene \${Math.round(hrsLeft)} horas para el próximo mantenimiento preventivo.`,
        });
      }
    }
  }

  return data as HourLog;
}

// ── DOCUMENTOS ────────────────────────────────────────────────

export async function getDocuments(filters?: { equipment_id?: string; status?: string }) {
  const sb = createClient();
  let query = sb
    .from('equipment_documents')
    .select(`*, equipment:equipment_id(internal_code, name)`)
    .order('expiry_date', { ascending: true, nullsFirst: false });

  if (filters?.equipment_id) query = query.eq('equipment_id', filters.equipment_id);

  const { data, error } = await query;
  if (error) throw error;

  const today = new Date();
  const in30 = new Date(today); in30.setDate(today.getDate() + 30);

  return (data as any[]).map(doc => ({
    ...doc,
    doc_status: !doc.expiry_date ? 'ok'
      : new Date(doc.expiry_date) < today ? 'vencido'
      : new Date(doc.expiry_date) < in30 ? 'por_vencer'
      : 'ok',
  }));
}

export async function uploadDocument(
  equipmentId: string,
  file: File,
  metadata: { doc_type: string; name: string; expiry_date?: string; issue_date?: string }
) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Sesión expirada.');
  // Validar tipo y tamaño de archivo
  const ALLOWED = ['application/pdf','image/jpeg','image/png','image/webp','application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!ALLOWED.includes(file.type)) throw new Error('Tipo de archivo no permitido. Solo PDF, imágenes y documentos Word.');
  if (file.size > 20 * 1024 * 1024) throw new Error('El archivo supera el límite de 20 MB.');

  // Subir archivo a Supabase Storage
  const path = `documents/${equipmentId}/${Date.now()}-${file.name}`;
  const { data: upload, error: uploadErr } = await sb.storage
    .from('bernardapp-docs')
    .upload(path, file, { cacheControl: '3600', upsert: false });
  if (uploadErr) throw uploadErr;

  const { data: { publicUrl } } = sb.storage.from('bernardapp-docs').getPublicUrl(path);

  // Guardar registro en BD
  const { data: profile } = await sb.from('profiles').select('org_id').eq('id', user!.id).single();
  const { data, error } = await sb.from('equipment_documents').insert({
    equipment_id: equipmentId,
    file_url: publicUrl,
    file_size_kb: Math.round(file.size / 1024),
    uploaded_by: user?.id,
    org_id: profile?.org_id,
    ...metadata,
  }).select().single();
  if (error) throw error;
  return data;
}

// ── TELEMETRÍA ────────────────────────────────────────────────

export async function getFleetMap() {
  const sb = createClient();
  const { data, error } = await sb
    .from('equipment')
    .select('id, internal_code, name, category, status, latitude, longitude, hour_meter, current_location')
    .eq('is_active', true)
    .not('latitude', 'is', null);
  if (error) throw error;
  return data;
}

export async function updateEquipmentLocation(
  equipmentId: string,
  lat: number,
  lng: number,
  location?: string
) {
  const sb = createClient();
  const { error } = await sb.from('equipment')
    .update({ latitude: lat, longitude: lng, current_location: location })
    .eq('id', equipmentId);
  if (error) throw error;
}

// ── ANALÍTICA ─────────────────────────────────────────────────

export async function getUtilizationStats(days = 30) {
  const sb = createClient();
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await sb
    .from('hour_logs')
    .select('equipment_id, hours_reading, log_date, equipment:equipment_id(internal_code, name, category)')
    .gte('log_date', since.toISOString().split('T')[0])
    .order('log_date', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getMaintenanceCostTrend(months = 6) {
  const sb = createClient();
  const since = new Date();
  since.setMonth(since.getMonth() - months);

  const { data, error } = await sb
    .from('work_orders')
    .select('total_cost, labor_cost, parts_cost, closed_at, wo_type')
    .eq('status', 'cerrada')
    .gte('closed_at', since.toISOString())
    .order('closed_at', { ascending: true });
  if (error) throw error;
  return data;
}

// ── USUARIOS ──────────────────────────────────────────────────

export async function getOrgProfiles() {
  const sb = createClient();
  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .eq('is_active', true)
    .order('full_name', { ascending: true });
  if (error) throw error;
  return data as any[];
}

export async function getCurrentProfile() {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from('profiles').select('*, organization:org_id(*)').eq('id', user.id).single();
  if (error) return null;
  return data;
}

// ── AUTH ──────────────────────────────────────────────────────

export async function signIn(email: string, password: string) {
  const sb = createClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;

  // Actualizar last_login_at
  if (data.user) {
    await sb.from('profiles').update({ last_login_at: new Date().toISOString() }).eq('id', data.user.id);
  }
  return data;
}

export async function signOut() {
  const sb = createClient();
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const sb = createClient();
  const { data: { session } } = await sb.auth.getSession();
  return session;
}

// ── REPUESTOS ─────────────────────────────────────────────────

export async function getSpareParts(search?: string) {
  const sb = createClient();
  let query = sb
    .from('spare_parts')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (search) query = query.or(`name.ilike.%${search}%,code.ilike.%${search}%,part_number.ilike.%${search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createSparePart(form: {
  code: string; name: string; brand?: string; part_number?: string;
  category?: string; unit?: string; stock_qty: number; min_stock?: number;
  unit_cost?: number; location?: string; supplier?: string; notes?: string;
}) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error('Sesión expirada.');
  const { data: profile } = await sb.from('profiles').select('org_id').eq('id', user.id).single();

  const { data, error } = await sb.from('spare_parts')
    .insert({ ...form, org_id: profile?.org_id, created_by: user.id })
    .select().single();
  if (error) throw error;
  return data;
}

export async function updateSparePartStock(id: string, qty: number) {
  const sb = createClient();
  const { data, error } = await sb.from('spare_parts')
    .update({ stock_qty: qty, updated_at: new Date().toISOString() })
    .eq('id', id).select().single();
  if (error) throw error;
  return data;
}
