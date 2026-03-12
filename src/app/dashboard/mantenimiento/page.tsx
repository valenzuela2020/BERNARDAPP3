'use client';
import { IconMaintenance, IconPlus, IconClock, IconClose, IconCheck } from '@/components/Icons';
// src/app/dashboard/mantenimiento/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getMaintenancePlans, getEquipmentList } from '@/lib/queries';
import { createClient } from '@/lib/supabase/client';

// ── SCHEMA ────────────────────────────────────────────────────
const taskSchema = z.object({
  description: z.string().min(3, 'Describe la tarea'),
  category:    z.enum(['lubricacion','inspeccion','reemplazo','ajuste','limpieza','medicion','otro']).optional(),
  estimated_min: z.number().optional(),
  is_mandatory: z.boolean().default(true),
});

const planSchema = z.object({
  equipment_id:  z.string().min(1, 'Selecciona un equipo'),
  name:          z.string().min(3, 'Nombre del plan requerido'),
  plan_type:     z.enum(['preventivo','predictivo','legal']),
  trigger_type:  z.enum(['horas','dias','km','calendario']),
  trigger_value: z.number().min(1, 'Valor requerido'),
  description:   z.string().optional(),
  tasks:         z.array(taskSchema).min(1, 'Agrega al menos una tarea'),
});
type PlanForm = z.infer<typeof planSchema>;

// ── CONSTANTES ────────────────────────────────────────────────
const TRIGGER_ICONS: Record<string, string> = { horas: '', dias: '', km: '', calendario: '' };
const TYPE_COLORS: Record<string, string> = { preventivo: '#10B981', predictivo: '#3B82F6', legal: '#8B5CF6' };
const TASK_CATS = [
  { v: 'lubricacion',  l: '● Lubricación' },
  { v: 'inspeccion',   l: ' Inspección' },
  { v: 'reemplazo',    l: ' Reemplazo' },
  { v: 'ajuste',       l: ' Ajuste / Calibración' },
  { v: 'limpieza',     l: ' Limpieza' },
  { v: 'medicion',     l: ' Medición' },
  { v: 'otro',         l: ' Otro' },
];

// Plantillas de tareas por plan estándar
const TEMPLATES: Record<string, Array<{ description: string; category: string; estimated_min: number }>> = {
  'PM 250h': [
    { description: 'Cambio de aceite motor y filtro', category: 'reemplazo', estimated_min: 45 },
    { description: 'Cambio filtro de combustible primario', category: 'reemplazo', estimated_min: 20 },
    { description: 'Inspección y engrase de pines y bujes', category: 'lubricacion', estimated_min: 60 },
    { description: 'Revisión nivel fluido hidráulico', category: 'inspeccion', estimated_min: 15 },
    { description: 'Inspección mangueras y conexiones hidráulicas', category: 'inspeccion', estimated_min: 30 },
    { description: 'Revisión sistema eléctrico y batería', category: 'inspeccion', estimated_min: 20 },
  ],
  'PM 500h': [
    { description: 'Cambio de aceite motor y filtros completos', category: 'reemplazo', estimated_min: 60 },
    { description: 'Cambio filtro hidráulico de retorno', category: 'reemplazo', estimated_min: 30 },
    { description: 'Cambio filtro de aire primario y secundario', category: 'reemplazo', estimated_min: 25 },
    { description: 'Cambio aceite transmisión y diferencial', category: 'reemplazo', estimated_min: 90 },
    { description: 'Inspección completa sistema de frenos', category: 'inspeccion', estimated_min: 45 },
    { description: 'Ajuste y calibración de válvulas de motor', category: 'ajuste', estimated_min: 120 },
    { description: 'Inspección y tensión de correas', category: 'ajuste', estimated_min: 30 },
    { description: 'Engrase general de todos los puntos', category: 'lubricacion', estimated_min: 60 },
  ],
  'PM 1000h': [
    { description: 'Cambio aceite motor, transmisión e hidráulico', category: 'reemplazo', estimated_min: 120 },
    { description: 'Cambio todos los filtros del sistema', category: 'reemplazo', estimated_min: 60 },
    { description: 'Inspección y ajuste de holguras de motor', category: 'ajuste', estimated_min: 180 },
    { description: 'Revisión completa sistema de enfriamiento', category: 'inspeccion', estimated_min: 60 },
    { description: 'Inspección rodamientos y ejes', category: 'inspeccion', estimated_min: 90 },
    { description: 'Medición de presiones hidráulicas', category: 'medicion', estimated_min: 60 },
    { description: 'Cambio fluido de frenos', category: 'reemplazo', estimated_min: 45 },
    { description: 'Calibración de sistemas electrónicos', category: 'ajuste', estimated_min: 60 },
  ],
  'Inspección Diaria': [
    { description: 'Verificar niveles de aceite motor y fluidos', category: 'inspeccion', estimated_min: 10 },
    { description: 'Inspección visual de mangueras y fugas', category: 'inspeccion', estimated_min: 10 },
    { description: 'Revisión presión de llantas', category: 'inspeccion', estimated_min: 10 },
    { description: 'Prueba de luces y señales', category: 'inspeccion', estimated_min: 5 },
    { description: 'Revisión frenos y control de mando', category: 'inspeccion', estimated_min: 10 },
  ],
};

// ── MAIN COMPONENT ────────────────────────────────────────────
export default function MantenimientoPage() {
  const qc = useQueryClient();
  const [equipFilter, setEquipFilter] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['maintenance-plans', equipFilter],
    queryFn: () => getMaintenancePlans(equipFilter === 'todos' ? undefined : equipFilter),
  });

  const { data: equipment = [] } = useQuery({
    queryKey: ['equipment', 'todos', ''],
    queryFn: () => getEquipmentList(),
  });

  const { register, handleSubmit, control, reset, watch, setValue, formState: { errors } } = useForm<PlanForm>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      plan_type: 'preventivo',
      trigger_type: 'horas',
      trigger_value: 250,
      tasks: [{ description: '', category: 'inspeccion', estimated_min: undefined, is_mandatory: true }],
    },
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: 'tasks' });

  const applyTemplate = (templateName: string) => {
    const tasks = TEMPLATES[templateName];
    if (!tasks) return;
    setValue('tasks', tasks.map(t => ({ ...t, is_mandatory: true, category: t.category as any })));
    setValue('name', templateName);
    toast.success(`Plantilla "${templateName}" aplicada · ${tasks.length} tareas`);
  };

  const onSubmit = async (data: PlanForm) => {
    setSavingPlan(true);
    try {
      const sb = createClient();
      const { data: { user } } = await sb.auth.getUser();
      const { data: prof } = await sb.from('profiles').select('org_id').eq('id', user!.id).single();

      // 1. Crear plan
      const { data: plan, error: planErr } = await sb.from('maintenance_plans').insert({
        org_id: prof?.org_id,
        equipment_id: data.equipment_id,
        name: data.name,
        plan_type: data.plan_type,
        trigger_type: data.trigger_type,
        trigger_value: data.trigger_value,
        description: data.description,
        is_active: true,
        created_by: user?.id,
      }).select().single();
      if (planErr) throw planErr;

      // 2. Insertar tareas
      const tasks = data.tasks.map((t, i) => ({
        plan_id: plan.id,
        order_num: i + 1,
        description: t.description,
        category: t.category,
        estimated_min: t.estimated_min,
        is_mandatory: t.is_mandatory,
      }));
      const { error: tasksErr } = await sb.from('maintenance_plan_tasks').insert(tasks);
      if (tasksErr) throw tasksErr;

      // 3. Si es por horas, actualizar next_pm_hours del equipo
      if (data.trigger_type === 'horas') {
        const equip = (equipment as any[]).find((e: any) => e.id === data.equipment_id);
        if (equip) {
          await sb.from('equipment').update({
            pm_interval_hours: data.trigger_value,
            next_pm_hours: (equip.hour_meter || 0) + data.trigger_value,
          }).eq('id', data.equipment_id);
        }
      }

      qc.invalidateQueries({ queryKey: ['maintenance-plans'] });
      qc.invalidateQueries({ queryKey: ['equipment'] });
      setShowModal(false);
      reset();
      toast.success(`Plan "${data.name}" creado con ${data.tasks.length} tareas`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSavingPlan(false);
    }
  };

  const watchedTasks = watch('tasks');
  const totalMinutes = watchedTasks?.reduce((acc, t) => acc + (t.estimated_min || 0), 0) || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Filtros + Botón */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <select className="form-select" style={{ maxWidth: 280, fontSize: 13 }} value={equipFilter} onChange={e => setEquipFilter(e.target.value)}>
          <option value="todos">Todos los equipos</option>
          {(equipment as any[]).map((e: any) => (
            <option key={e.id} value={e.id}>{e.internal_code} · {e.name}</option>
          ))}
        </select>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, color: 'var(--stone-500)', textTransform: 'uppercase', letterSpacing: 1 }}>
            {plans.length} plan{plans.length !== 1 ? 'es' : ''}
          </span>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Crear Plan PM</button>
        </div>
      </div>

      {/* Lista de planes */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando planes...</div>
      ) : plans.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, background: 'white', border: '1px solid var(--border)' }}>
          <div style={{ marginBottom: 12, display:"flex", justifyContent:"center" }}><IconMaintenance size={36} color="var(--stone-300)" /></div>
          <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Sin planes de mantenimiento</div>
          <div style={{ color: 'var(--stone-400)', fontSize: 13, marginBottom: 16 }}>Crea tu primer plan preventivo para comenzar a gestionar el mantenimiento.</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Crear Plan PM</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(plans as any[]).map((plan: any) => {
            const color = TYPE_COLORS[plan.plan_type] || '#10B981';
            const totalMin = plan.maintenance_plan_tasks?.reduce((a: number, t: any) => a + (t.estimated_min || 0), 0) || 0;
            return (
              <div key={plan.id} style={{ background: 'white', border: '1px solid var(--border)', borderLeft: `4px solid ${color}`, overflow: 'hidden' }}>
                <div style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--stone-100)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span className="tbl-code">{plan.equipment?.internal_code}</span>
                      <span style={{ color: 'var(--stone-500)', fontSize: 13 }}>{plan.equipment?.name}</span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: 0.3 }}>{plan.name}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <div style={{ textAlign: 'center', padding: '8px 14px', background: 'var(--stone-50)', border: '1px solid var(--border)' }}>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: 'var(--stone-900)' }}>
                        {plan.trigger_value}
                      </div>
                      <div style={{ fontSize: 9.5, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1 }}>
                        {TRIGGER_ICONS[plan.trigger_type]} {plan.trigger_type}
                      </div>
                    </div>
                    <span style={{ background: color + '18', color, border: `1px solid ${color}44`, padding: '3px 10px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
                      {plan.plan_type}
                    </span>
                    <span className={`badge ${plan.is_active ? 'badge-green' : 'badge-gray'}`}>{plan.is_active ? 'Activo' : 'Inactivo'}</span>
                    {totalMin > 0 && (
                      <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, color: 'var(--stone-500)', background: 'var(--stone-50)', padding: '3px 8px', border: '1px solid var(--border)' }}>
                         {totalMin >= 60 ? `${Math.floor(totalMin/60)}h ${totalMin%60}min` : `${totalMin}min`}
                      </span>
                    )}
                  </div>
                </div>
                {plan.maintenance_plan_tasks?.length > 0 && (
                  <div style={{ padding: '10px 20px 14px' }}>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-400)', marginBottom: 8 }}>
                      {plan.maintenance_plan_tasks.length} tareas
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 4 }}>
                      {plan.maintenance_plan_tasks.sort((a: any, b: any) => a.order_num - b.order_num).map((task: any) => (
                        <div key={task.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '5px 0' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--stone-400)', width: 18, textAlign: 'right', flexShrink: 0, marginTop: 2 }}>{task.order_num}.</span>
                          <span style={{ fontSize: 12.5, color: 'var(--stone-700)', lineHeight: 1.4 }}>{task.description}</span>
                          {task.estimated_min && <span style={{ fontSize: 10, color: 'var(--stone-400)', flexShrink: 0 }}>{task.estimated_min}m</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── MODAL CREAR PLAN PM ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '20px', overflowY: 'auto' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 700, marginTop: 20, marginBottom: 20 }} className="animate-fadeIn">

            {/* Modal header */}
            <div style={{ padding: '18px 22px', background: 'var(--stone-900)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--amber-500)', position: 'sticky', top: 0, zIndex: 10 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 18, color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}> Nuevo Plan de Mantenimiento</div>
                <div style={{ fontSize: 11.5, color: 'var(--stone-500)', marginTop: 2 }}>Configura el plan y su checklist de tareas</div>
              </div>
              <button onClick={() => { setShowModal(false); reset(); }} style={{ background: 'none', border: 'none', color: 'var(--stone-500)', fontSize: 20, cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>

              {/* ── Sección 1: Datos del plan ── */}
              <div style={{ padding: '20px 22px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)', marginBottom: 14 }}>1 · Configuración General</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label className="form-label">Equipo *</label>
                    <select {...register('equipment_id')} className="form-select">
                      <option value="">— Selecciona el equipo —</option>
                      {(equipment as any[]).map((e: any) => (
                        <option key={e.id} value={e.id}>{e.internal_code} · {e.name}</option>
                      ))}
                    </select>
                    {errors.equipment_id && <div className="form-error">{errors.equipment_id.message}</div>}
                  </div>
                  <div className='grid-form-2'>
                    <div>
                      <label className="form-label">Nombre del Plan *</label>
                      <input {...register('name')} className="form-input" placeholder="PM 250h · PM 500h · Inspección diaria..." />
                      {errors.name && <div className="form-error">{errors.name.message}</div>}
                    </div>
                    <div>
                      <label className="form-label">Tipo de Mantenimiento</label>
                      <select {...register('plan_type')} className="form-select">
                        <option value="preventivo">● Preventivo</option>
                        <option value="predictivo">● Predictivo</option>
                        <option value="legal"> Legal / Reglamentario</option>
                      </select>
                    </div>
                  </div>
                  <div className='grid-form-2'>
                    <div>
                      <label className="form-label">Disparador (trigger)</label>
                      <select {...register('trigger_type')} className="form-select">
                        <option value="horas"> Horas de operación</option>
                        <option value="dias"> Días calendario</option>
                        <option value="km"> Kilómetros</option>
                        <option value="calendario"> Fecha fija</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Valor del intervalo *</label>
                      <input {...register('trigger_value', { valueAsNumber: true })} type="number" className="form-input" placeholder="Ej: 250" />
                      {errors.trigger_value && <div className="form-error">{errors.trigger_value.message}</div>}
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Descripción / Notas</label>
                    <textarea {...register('description')} className="form-textarea" placeholder="Descripción adicional del plan de mantenimiento..." style={{ minHeight: 55 }} />
                  </div>
                </div>
              </div>

              {/* ── Sección 2: Plantillas ── */}
              <div style={{ padding: '16px 22px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)', flexShrink: 0 }}>
                    2 · Plantillas de Tareas
                  </span>
                  {Object.keys(TEMPLATES).map(t => (
                    <button key={t} type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => applyTemplate(t)}
                      style={{ fontSize: 11 }}>
                      {t}
                    </button>
                  ))}
                  <span style={{ fontSize: 11.5, color: 'var(--stone-400)', fontStyle: 'italic' }}>o agrega tareas manualmente ↓</span>
                </div>
              </div>

              {/* ── Sección 3: Tareas ── */}
              <div style={{ padding: '20px 22px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)' }}>3 · Checklist de Tareas</span>
                    <span style={{ marginLeft: 10, fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, color: 'var(--amber-600)', background: 'var(--amber-50)', border: '1px solid var(--amber-200)', padding: '2px 8px' }}>
                      {fields.length} tareas · {totalMinutes >= 60 ? `${Math.floor(totalMinutes/60)}h ${totalMinutes%60}min` : `${totalMinutes}min`}
                    </span>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm"
                    onClick={() => append({ description: '', category: 'inspeccion', estimated_min: undefined, is_mandatory: true })}>
                    + Agregar tarea
                  </button>
                </div>

                {errors.tasks && !Array.isArray(errors.tasks) && (
                  <div style={{ color: '#EF4444', fontSize: 12, marginBottom: 10 }}>Agrega al menos una tarea al plan.</div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {fields.map((field, index) => (
                    <div key={field.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', background: 'var(--stone-50)', border: '1px solid var(--border)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--stone-400)', width: 20, textAlign: 'right', marginTop: 10, flexShrink: 0 }}>
                        {index + 1}.
                      </div>
                      <div style={{ flex: 1, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <input
                          {...register(`tasks.${index}.description`)}
                          className="form-input"
                          placeholder="Descripción de la tarea..."
                          style={{ flex: '1 1 200px', fontSize: 13 }}
                        />
                        <select
                          {...register(`tasks.${index}.category`)}
                          className="form-select"
                          style={{ flex: '0 1 170px', fontSize: 12 }}>
                          {TASK_CATS.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}
                        </select>
                        <input
                          {...register(`tasks.${index}.estimated_min`, { valueAsNumber: true })}
                          type="number"
                          className="form-input"
                          placeholder="min"
                          style={{ flex: '0 0 68px', fontSize: 12, textAlign: 'center' }}
                          title="Tiempo estimado en minutos"
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        {index > 0 && (
                          <button type="button" onClick={() => move(index, index - 1)}
                            style={{ background: 'none', border: '1px solid var(--border)', width: 28, height: 28, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Subir">↑</button>
                        )}
                        {index < fields.length - 1 && (
                          <button type="button" onClick={() => move(index, index + 1)}
                            style={{ background: 'none', border: '1px solid var(--border)', width: 28, height: 28, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Bajar">↓</button>
                        )}
                        <button type="button" onClick={() => remove(index)}
                          style={{ background: 'none', border: '1px solid #FECACA', color: '#EF4444', width: 28, height: 28, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Eliminar">×</button>
                      </div>
                    </div>
                  ))}
                </div>

                <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                  onClick={() => append({ description: '', category: 'inspeccion', estimated_min: undefined, is_mandatory: true })}>
                  + Agregar otra tarea
                </button>
              </div>

              {/* Footer */}
              <div style={{ padding: '16px 22px', display: 'flex', gap: 10, justifyContent: 'flex-end', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--stone-400)', marginRight: 'auto' }}>
                  El horómetro del equipo se actualizará automáticamente con el intervalo configurado.
                </span>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={savingPlan}>
                  {savingPlan ? 'Guardando...' : ` Crear Plan · ${fields.length} tareas`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
