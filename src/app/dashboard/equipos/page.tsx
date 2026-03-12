'use client';
import { IconEquipment, IconPlus, IconSearch, IconClose, IconGauge } from '@/components/Icons';
// src/app/dashboard/equipos/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getEquipmentList, createEquipment, updateEquipmentStatus } from '@/lib/queries';
import type { EquipmentView, EquipmentStatus, CreateEquipmentForm } from '@/types';

const STATUS_OPTS: { value: string; label: string; color: string }[] = [
  { value: 'todos',            label: 'Todos',         color: 'var(--stone-400)' },
  { value: 'disponible',       label: 'Disponible',    color: '#10B981' },
  { value: 'en_operacion',     label: 'En Operación',  color: '#F59E0B' },
  { value: 'en_mantenimiento', label: 'Mantenimiento', color: '#3B82F6' },
  { value: 'averiado',         label: 'Averiado',      color: '#EF4444' },
];

const STATUS_COLORS: Record<string, string> = {
  disponible: '#10B981', en_operacion: '#F59E0B',
  en_mantenimiento: '#3B82F6', averiado: '#EF4444',
  en_transporte: '#8B5CF6', dado_de_baja: '#A8A29E',
};

const newEquipSchema = z.object({
  internal_code: z.string().min(2, 'Mínimo 2 caracteres'),
  name: z.string().min(3, 'Nombre requerido'),
  brand: z.string().min(1, 'Marca requerida'),
  model: z.string().min(1, 'Modelo requerido'),
  category: z.enum(['excavadora','volqueta','compactadora','motoniveladora','cargador','retroexcavadora','grua','concretera','bulldozer','vibrocompactador','trailer','otro']),
  hour_meter: z.number().min(0).default(0),
  pm_interval_hours: z.number().min(1).optional(),
  purchase_price: z.number().min(0).optional(),
  cost_per_hour: z.number().min(0).optional(),
  current_location: z.string().optional(),
});
type NewEquipForm = z.infer<typeof newEquipSchema>;

export default function EquiposPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedEquip, setSelectedEquip] = useState<EquipmentView | null>(null);

  const { data: equipment = [], isLoading } = useQuery({
    queryKey: ['equipment', statusFilter, search],
    queryFn: () => getEquipmentList({ status: statusFilter, search }),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateEquipmentForm) => createEquipment(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['equipment'] });
      qc.invalidateQueries({ queryKey: ['dashboard-kpis'] });
      setShowModal(false);
      toast.success('Equipo creado exitosamente');
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Error al crear equipo'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EquipmentStatus }) =>
      updateEquipmentStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['equipment'] });
      qc.invalidateQueries({ queryKey: ['dashboard-kpis'] });
      toast.success('Estado actualizado');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<NewEquipForm>({
    resolver: zodResolver(newEquipSchema),
    defaultValues: { hour_meter: 0 },
  });

  const onSubmit = (data: NewEquipForm) => createMutation.mutate(data as CreateEquipmentForm);

  const pmProgress = (e: EquipmentView) => {
    if (!e.pm_interval_hours || !e.next_pm_hours) return null;
    const done = e.pm_interval_hours - (e.next_pm_hours - e.hour_meter);
    return Math.max(0, Math.min(100, (done / e.pm_interval_hours) * 100));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Topbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {STATUS_OPTS.map(s => (
            <button
              key={s.value}
              onClick={() => setStatusFilter(s.value)}
              className="btn btn-sm"
              style={{
                background: statusFilter === s.value ? s.color : 'white',
                color: statusFilter === s.value ? (s.value === 'todos' ? 'var(--stone-900)' : 'white') : 'var(--stone-600)',
                border: `1px solid ${statusFilter === s.value ? s.color : 'var(--border)'}`,
                borderRadius: 2,
              }}
            >
              {s.label}
              <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800 }}>
                ({s.value === 'todos' ? equipment.length :
                  equipment.filter((e: any) => e.status === s.value).length})
              </span>
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'white', border: '1px solid var(--border)', padding: '6px 12px', flex: 1, minWidth: 200, maxWidth: 320 }}>
          <span style={{ color: 'var(--stone-400)', fontSize: 14 }}></span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar equipo..."
            style={{ border: 'none', outline: 'none', fontSize: 13, color: 'var(--stone-800)', width: '100%', fontFamily: 'var(--font-barlow)' }}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginLeft: 'auto' }}>
          + Agregar Equipo
        </button>
      </div>

      {/* Equipment Grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--stone-400)', fontSize: 13, fontFamily: 'var(--font-barlow-condensed)', letterSpacing: 2, textTransform: 'uppercase' }}>
          Cargando equipos...
        </div>
      ) : equipment.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, background: 'white', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}></div>
          <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--stone-700)', marginBottom: 8 }}>
            Sin equipos registrados
          </div>
          <div style={{ color: 'var(--stone-400)', fontSize: 13, marginBottom: 20 }}>
            Agrega tu primer equipo para comenzar a gestionar la flota.
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Agregar Primer Equipo</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {(equipment as EquipmentView[]).map(equip => {
            const prog = pmProgress(equip);
            const statusColor = STATUS_COLORS[equip.status] || 'var(--stone-400)';
            return (
              <div
                key={equip.id}
                style={{ background: 'white', border: '1px solid var(--border)', cursor: 'pointer', transition: 'border-color 0.15s, box-shadow 0.15s', position: 'relative', overflow: 'hidden' }}
                onClick={() => window.location.href = `/dashboard/equipos/${equip.id}`}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--amber-300)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.06)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none'; }}
              >
                {/* Status bar top */}
                <div style={{ height: 3, background: statusColor }} />
                <div style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <span className="tbl-code">{equip.internal_code}</span>
                        <span style={{ fontSize: 10, color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          {equip.category}
                        </span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: 0.3, color: 'var(--stone-900)', lineHeight: 1.2 }}>
                        {equip.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--stone-500)', marginTop: 2 }}>
                        {[equip.brand, equip.model, equip.year].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: statusColor + '18', border: `1px solid ${statusColor}44`, padding: '3px 8px', borderRadius: 2 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }} />
                      <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, color: statusColor, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {equip.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Stats row */}
                  <div style={{ display: 'flex', gap: 16, padding: '8px 0', borderTop: '1px solid var(--stone-100)', borderBottom: '1px solid var(--stone-100)', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, color: 'var(--stone-900)', lineHeight: 1 }}>
                        {equip.hour_meter?.toLocaleString('es-CO')}h
                      </div>
                      <div style={{ fontSize: 9.5, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1 }}>Horómetro</div>
                    </div>
                    {equip.current_location && (
                      <div style={{ borderLeft: '1px solid var(--stone-100)', paddingLeft: 16 }}>
                        <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, color: 'var(--stone-700)', lineHeight: 1.2 }}>
                           {equip.current_location}
                        </div>
                        <div style={{ fontSize: 9.5, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }}>Ubicación</div>
                      </div>
                    )}
                  </div>

                  {/* PM Progress */}
                  {prog !== null && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: 'var(--stone-500)' }}>
                          Próximo PM
                          {equip.pm_status === 'VENCIDO' && <span style={{ color: '#EF4444', fontWeight: 700 }}> · VENCIDO</span>}
                          {equip.pm_status === 'PROXIMO' && <span style={{ color: '#F59E0B', fontWeight: 700 }}> · Próximo</span>}
                        </span>
                        <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, color: equip.pm_status === 'VENCIDO' ? '#EF4444' : equip.pm_status === 'PROXIMO' ? '#F59E0B' : '#10B981' }}>
                          {equip.next_pm_hours ? `${Math.round(equip.next_pm_hours - equip.hour_meter)}h` : '—'}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${equip.pm_status === 'VENCIDO' ? 'progress-red' : equip.pm_status === 'PROXIMO' ? 'progress-orange' : 'progress-green'}`}
                          style={{ width: `${prog}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Quick status change */}
                  <div style={{ marginTop: 10, display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                    {(['disponible', 'en_mantenimiento', 'averiado'] as EquipmentStatus[])
                      .filter(s => s !== equip.status)
                      .slice(0, 2)
                      .map(s => (
                        <button
                          key={s}
                          className="btn btn-ghost btn-sm"
                          style={{ fontSize: 10, padding: '3px 8px', color: STATUS_COLORS[s], border: `1px solid ${STATUS_COLORS[s]}44` }}
                          onClick={() => statusMutation.mutate({ id: equip.id, status: s })}
                          title={`Cambiar a ${s.replace('_', ' ')}`}
                        >
                          → {s.replace('_', ' ')}
                        </button>
                      ))
                    }
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MODAL NUEVO EQUIPO ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }} className="animate-fadeIn">
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--stone-900)' }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16, color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}>
                + Agregar Nuevo Equipo
              </div>
              <button onClick={() => { setShowModal(false); reset(); }} className="btn btn-ghost btn-sm" style={{ color: 'var(--stone-400)', fontSize: 16 }}>×</button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gap: 12 }} className='grid-form-2'>
                <div>
                  <label className="form-label">Código Interno *</label>
                  <input {...register('internal_code')} className="form-input" placeholder="EXC-004" />
                  {errors.internal_code && <div className="form-error">{errors.internal_code.message}</div>}
                </div>
                <div>
                  <label className="form-label">Categoría *</label>
                  <select {...register('category')} className="form-select">
                    <option value="excavadora">Excavadora</option>
                    <option value="volqueta">Volqueta</option>
                    <option value="motoniveladora">Motoniveladora</option>
                    <option value="compactadora">Compactadora</option>
                    <option value="vibrocompactador">Vibrocompactador</option>
                    <option value="bulldozer">Bulldózer</option>
                    <option value="cargador">Cargador</option>
                    <option value="retroexcavadora">Retroexcavadora</option>
                    <option value="grua">Grúa</option>
                    <option value="trailer">Trailer</option>
                    <option value="otro">Otro</option>
                  </select>
                  {errors.category && <div className="form-error">{errors.category.message}</div>}
                </div>
              </div>
              <div>
                <label className="form-label">Nombre / Descripción *</label>
                <input {...register('name')} className="form-input" placeholder="Excavadora de orugas grande" />
                {errors.name && <div className="form-error">{errors.name.message}</div>}
              </div>
              <div style={{ display: 'grid', gap: 12 }} className='grid-form-2'>
                <div>
                  <label className="form-label">Marca *</label>
                  <input {...register('brand')} className="form-input" placeholder="Caterpillar" />
                  {errors.brand && <div className="form-error">{errors.brand.message}</div>}
                </div>
                <div>
                  <label className="form-label">Modelo *</label>
                  <input {...register('model')} className="form-input" placeholder="320 GC" />
                  {errors.model && <div className="form-error">{errors.model.message}</div>}
                </div>
              </div>
              <div style={{ display: 'grid', gap: 12 }} className='grid-form-3'>
                <div>
                  <label className="form-label">Horómetro actual (h)</label>
                  <input {...register('hour_meter', { valueAsNumber: true })} type="number" step="0.1" className="form-input" placeholder="0" />
                </div>
                <div>
                  <label className="form-label">Intervalo PM (h)</label>
                  <input {...register('pm_interval_hours', { valueAsNumber: true })} type="number" className="form-input" placeholder="250" />
                </div>
                <div>
                  <label className="form-label">Costo/Hora (COP)</label>
                  <input {...register('cost_per_hour', { valueAsNumber: true })} type="number" className="form-input" placeholder="180000" />
                </div>
              </div>
              <div style={{ display: 'grid', gap: 12 }} className='grid-form-2'>
                <div>
                  <label className="form-label">Precio de compra (COP)</label>
                  <input {...register('purchase_price', { valueAsNumber: true })} type="number" className="form-input" placeholder="650000000" />
                </div>
                <div>
                  <label className="form-label">Ubicación actual</label>
                  <input {...register('current_location')} className="form-input" placeholder="Proyecto Vía Norte" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting || createMutation.isPending}>
                  {createMutation.isPending ? 'Guardando...' : '+ Crear Equipo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
