'use client';
import { IconWorkOrders, IconPlus, IconFilter, IconSearch } from '@/components/Icons';
// src/app/dashboard/ordenes/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getWorkOrders, createWorkOrder, getEquipmentList, getOrgProfiles } from '@/lib/queries';
import type { WorkOrder, CreateWorkOrderForm } from '@/types';

const PRIORITY_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  critica: { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA' },
  alta:    { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
  normal:  { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  baja:    { bg: '#F5F5F4', color: '#57534E', border: '#D6D3D1' },
};

const STATUS_STYLE: Record<string, string> = {
  abierta:           'badge-red',
  asignada:          'badge-blue',
  en_proceso:        'badge-amber',
  pausada:           'badge-gray',
  pendiente_repuesto:'badge-orange',
  cerrada:           'badge-green',
  cancelada:         'badge-gray',
};

const WO_TYPE_ICON: Record<string, string> = {
  preventivo: '●', correctivo: '●', predictivo: '●', inspeccion: '●',
};

const createWOSchema = z.object({
  equipment_id: z.string().uuid('Selecciona un equipo'),
  wo_type: z.enum(['preventivo', 'correctivo', 'predictivo', 'inspeccion']),
  priority: z.enum(['baja', 'normal', 'alta', 'critica']),
  title: z.string().min(5, 'Mínimo 5 caracteres'),
  description: z.string().optional(),
  failure_type: z.string().optional(),
  assigned_to: z.string().optional(),
  scheduled_date: z.string().optional(),
  due_date: z.string().optional(),
});
type CreateWOForm = z.infer<typeof createWOSchema>;

export default function OrdenesPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('abiertas');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  const { data: workOrders = [], isLoading } = useQuery({
    queryKey: ['work-orders', statusFilter, typeFilter],
    queryFn: () => getWorkOrders({ status: statusFilter, type: typeFilter }),
    refetchInterval: 30_000,
  });

  const { data: equipment = [] } = useQuery({
    queryKey: ['equipment', 'todos', ''],
    queryFn: () => getEquipmentList(),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles'],
    queryFn: getOrgProfiles,
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateWorkOrderForm) => createWorkOrder(data),
    onSuccess: (wo) => {
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard-kpis'] });
      setShowModal(false);
      reset();
      toast.success(`OT ${wo.wo_number} creada exitosamente`);
    },
    onError: (e: any) => toast.error(e.message || 'Error al crear OT'),
  });

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<CreateWOForm>({
    resolver: zodResolver(createWOSchema),
    defaultValues: { wo_type: 'correctivo', priority: 'normal' },
  });

  const priority = watch('priority');

  const filtered = (workOrders as WorkOrder[]).filter(wo =>
    !search || wo.title.toLowerCase().includes(search.toLowerCase()) ||
    wo.wo_number.toLowerCase().includes(search.toLowerCase())
  );

  const onSubmit = (data: CreateWOForm) => createMutation.mutate(data as CreateWorkOrderForm);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Status filter */}
        <div style={{ display: 'flex', gap: 4 }}>
          {['abiertas', 'cerrada', 'cancelada', 'todas'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className="btn btn-sm"
              style={{
                background: statusFilter === s ? 'var(--stone-900)' : 'white',
                color: statusFilter === s ? 'var(--amber-300)' : 'var(--stone-600)',
                border: '1px solid var(--border)',
              }}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        {/* Type filter */}
        <div style={{ display: 'flex', gap: 4 }}>
          {['todos', 'preventivo', 'correctivo', 'predictivo'].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className="btn btn-sm"
              style={{
                background: typeFilter === t ? 'var(--amber-500)' : 'white',
                color: typeFilter === t ? 'var(--stone-900)' : 'var(--stone-600)',
                border: '1px solid var(--border)',
              }}
            >
              {WO_TYPE_ICON[t] || ''} {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'white', border: '1px solid var(--border)', padding: '6px 12px', maxWidth: 280 }}>
          <span style={{ color: 'var(--stone-400)' }}></span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar OT o título..."
            style={{ border: 'none', outline: 'none', fontSize: 13, color: 'var(--stone-800)', fontFamily: 'var(--font-barlow)' }}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginLeft: 'auto' }}>
          + Nueva OT
        </button>
      </div>

      {/* Table */}
      <div style={{ background: 'white', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div className='tbl-wrap' style={{ border:'none' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>N° OT</th>
                <th>Equipo</th>
                <th>Título</th>
                <th>Tipo</th>
                <th>Prioridad</th>
                <th>Estado</th>
                <th>Técnico</th>
                <th>Vence</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--stone-400)' }}>Cargando órdenes...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--stone-400)' }}>Sin resultados</td></tr>
              ) : filtered.map((wo) => {
                const priorStyle = PRIORITY_COLORS[wo.priority] || PRIORITY_COLORS.baja;
                const isOverdue = wo.due_date && new Date(wo.due_date) < new Date() && !['cerrada', 'cancelada'].includes(wo.status);
                return (
                  <tr key={wo.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => window.location.href = `/dashboard/ordenes/${wo.id}`}
                  >
                    <td>
                      <span className="tbl-code">{wo.wo_number}</span>
                    </td>
                    <td>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                        {(wo.equipment as any)?.internal_code || '—'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--stone-500)' }}>
                        {(wo.equipment as any)?.name?.substring(0, 22)}
                      </div>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                        {wo.title}
                      </div>
                      {wo.failure_type && (
                        <div style={{ fontSize: 11, color: 'var(--stone-500)', marginTop: 1 }}>{wo.failure_type}</div>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>{WO_TYPE_ICON[wo.wo_type]}</span>
                        <span className="badge badge-gray">{wo.wo_type}</span>
                      </span>
                    </td>
                    <td>
                      <span style={{ background: priorStyle.bg, color: priorStyle.color, border: `1px solid ${priorStyle.border}`, padding: '2px 8px', fontSize: 10, fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {wo.priority === 'critica' ? '● ' : wo.priority === 'alta' ? ' ' : ''}{wo.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${STATUS_STYLE[wo.status] || 'badge-gray'}`}>
                        {wo.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--stone-600)' }}>
                      {(wo.technician as any)?.full_name || <span style={{ color: 'var(--stone-300)' }}>—</span>}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                      {wo.due_date ? (
                        <span style={{ color: isOverdue ? '#EF4444' : 'var(--stone-600)', fontWeight: isOverdue ? 700 : 400 }}>
                          {isOverdue ? ' ' : ''}{new Date(wo.due_date).toLocaleDateString('es-CO')}
                        </span>
                      ) : <span style={{ color: 'var(--stone-300)' }}>—</span>}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm" onClick={() => window.location.href = `/dashboard/ordenes/${wo.id}`}>
                        Ver →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NUEVA OT */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' }} className="animate-fadeIn">
            <div style={{ padding: '18px 20px', background: 'var(--stone-900)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--amber-500)' }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 17, color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}>
                Nueva Orden de Trabajo
              </div>
              <button onClick={() => { setShowModal(false); reset(); }} style={{ background: 'none', border: 'none', color: 'var(--stone-400)', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>

            {/* Priority indicator */}
            <div style={{ height: 4, background: PRIORITY_COLORS[priority]?.bg || 'var(--stone-100)', borderBottom: `4px solid ${PRIORITY_COLORS[priority]?.color || 'var(--stone-300)'}` }} />

            <form onSubmit={handleSubmit(onSubmit)} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className='grid-form-2'>
                <div>
                  <label className="form-label">Tipo de OT *</label>
                  <select {...register('wo_type')} className="form-select">
                    <option value="correctivo">● Correctivo</option>
                    <option value="preventivo">● Preventivo</option>
                    <option value="predictivo">● Predictivo</option>
                    <option value="inspeccion">● Inspección</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Prioridad *</label>
                  <select {...register('priority')} className="form-select">
                    <option value="critica">● Crítica</option>
                    <option value="alta"> Alta</option>
                    <option value="normal">● Normal</option>
                    <option value="baja"> Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Equipo *</label>
                <select {...register('equipment_id')} className="form-select">
                  <option value="">— Seleccionar equipo —</option>
                  {(equipment as any[]).map((e: any) => (
                    <option key={e.id} value={e.id}>
                      {e.internal_code} · {e.name} ({e.status.replace('_', ' ')})
                    </option>
                  ))}
                </select>
                {errors.equipment_id && <div className="form-error">{errors.equipment_id.message}</div>}
              </div>

              <div>
                <label className="form-label">Título de la OT *</label>
                <input {...register('title')} className="form-input" placeholder="Ej: Reemplazo manguera hidráulica boom..." />
                {errors.title && <div className="form-error">{errors.title.message}</div>}
              </div>

              <div>
                <label className="form-label">Descripción / Síntomas</label>
                <textarea {...register('description')} className="form-textarea" placeholder="Describe la falla, síntomas observados, condiciones de operación..." />
              </div>

              <div className='grid-form-2'>
                <div>
                  <label className="form-label">Tipo de Falla</label>
                  <select {...register('failure_type')} className="form-select">
                    <option value="">— Sin especificar —</option>
                    <option value="mecanica">Mecánica</option>
                    <option value="hidraulica">Hidráulica</option>
                    <option value="electrica">Eléctrica</option>
                    <option value="neumatica">Neumática</option>
                    <option value="estructura">Estructural</option>
                    <option value="desgaste">Desgaste normal</option>
                    <option value="operacion_incorrecta">Operación incorrecta</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Técnico Asignado</label>
                  <select {...register('assigned_to')} className="form-select">
                    <option value="">— Sin asignar —</option>
                    {(profiles as any[])
                      .filter((p: any) => ['technician', 'manager'].includes(p.role))
                      .map((p: any) => (
                        <option key={p.id} value={p.id}>{p.full_name} · {p.role}</option>
                      ))}
                  </select>
                </div>
              </div>

              <div className='grid-form-2'>
                <div>
                  <label className="form-label">Fecha Programada</label>
                  <input {...register('scheduled_date')} type="date" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Fecha Límite</label>
                  <input {...register('due_date')} type="date" className="form-input" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? ' Creando...' : 'Crear Orden de Trabajo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
