'use client';
// src/app/dashboard/equipos/[id]/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { getEquipmentById, updateEquipment, logHours } from '@/lib/queries';

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  disponible:       { bg: '#ECFDF5', fg: '#065F46' },
  en_operacion:     { bg: '#FFFBEB', fg: '#B45309' },
  en_mantenimiento: { bg: '#EFF6FF', fg: '#1E40AF' },
  averiado:         { bg: '#FEF2F2', fg: '#991B1B' },
  en_transporte:    { bg: '#F5F3FF', fg: '#5B21B6' },
  dado_de_baja:     { bg: '#F5F5F4', fg: '#57534E' },
};

const TABS = [
  { id: 'ficha',     label: ' Ficha Técnica' },
  { id: 'ots',       label: ' Órdenes de Trabajo' },
  { id: 'pm',        label: ' Planes PM' },
  { id: 'docs',      label: ' Documentos' },
  { id: 'horómetro', label: ' Registrar Horas' },
];

export default function EquipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState('ficha');
  const [editMode, setEditMode] = useState(false);

  const { data: equip, isLoading } = useQuery({
    queryKey: ['equipment-detail', id],
    queryFn: () => getEquipmentById(id),
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => updateEquipment(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['equipment-detail', id] }); setEditMode(false); toast.success('Equipo actualizado'); },
    onError: (e: any) => toast.error(e.message),
  });

  const { register: regHours, handleSubmit: handleHours, reset: resetHours, formState: { isSubmitting: logSubmitting } } = useForm<{ hours_reading: number; fuel_liters?: number; notes?: string }>();

  const onLogHours = async (data: any) => {
    try {
      await logHours({ equipment_id: id, ...data, hours_reading: Number(data.hours_reading) });
      qc.invalidateQueries({ queryKey: ['equipment-detail', id] });
      resetHours();
      toast.success('Horómetro registrado. Alertas de PM verificadas.');
    } catch (e: any) { toast.error(e.message); }
  };

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando equipo...</div>;
  if (!equip) return <div style={{ padding: 40, textAlign: 'center', color: '#EF4444' }}>Equipo no encontrado.</div>;

  const sc = STATUS_COLORS[equip.status] || STATUS_COLORS.disponible;
  const pmProgress = equip.pm_interval_hours && equip.next_pm_hours
    ? Math.max(0, Math.min(100, ((equip.pm_interval_hours - (equip.next_pm_hours - equip.hour_meter)) / equip.pm_interval_hours) * 100))
    : null;
  const hrsToNextPM = equip.next_pm_hours ? Math.round(equip.next_pm_hours - equip.hour_meter) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── BREADCRUMB ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
        <button onClick={() => router.push('/dashboard/equipos')} style={{ background: 'none', border: 'none', color: 'var(--stone-500)', cursor: 'pointer', fontFamily: 'var(--font-barlow)', padding: 0 }}>
          ← Equipos
        </button>
        <span style={{ color: 'var(--stone-300)' }}>/</span>
        <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>{equip.internal_code}</span>
      </div>

      {/* ── HERO ── */}
      <div style={{ background: 'var(--stone-900)', padding: 24, display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ width: 72, height: 72, background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, flexShrink: 0 }}>
          {equip.category === 'excavadora' ? '' : equip.category === 'volqueta' ? '' : equip.category === 'grua' ? '' : equip.category === 'bulldozer' ? '' : ''}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--stone-500)' }}>{equip.internal_code}</span>
            <span style={{ background: sc.bg, color: sc.fg, padding: '2px 10px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, borderRadius: 2 }}>
              {equip.status.replace('_', ' ')}
            </span>
            {equip.qr_code && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-600)', background: 'var(--stone-800)', padding: '2px 6px' }}>QR: {equip.qr_code}</span>}
          </div>
          <h1 style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 28, color: 'white', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
            {equip.name}
          </h1>
          <div style={{ color: 'var(--stone-400)', fontSize: 14 }}>
            {[equip.brand, equip.model, equip.year && `· ${equip.year}`].filter(Boolean).join(' ')}
            {equip.serial_number && ` · S/N: ${equip.serial_number}`}
          </div>
        </div>

        {/* KPIs rápidos */}
        <div style={{ display: 'flex', gap: 2 }}>
          {[
            { label: 'Horómetro', value: `${equip.hour_meter?.toLocaleString('es-CO')}h`, color: 'var(--amber-400)' },
            { label: 'Próx. PM', value: hrsToNextPM !== null ? `${hrsToNextPM}h` : '—', color: hrsToNextPM !== null && hrsToNextPM < 0 ? '#EF4444' : hrsToNextPM !== null && hrsToNextPM < 50 ? '#F97316' : '#10B981' },
            { label: 'Costo/Hora', value: equip.cost_per_hour ? `$${equip.cost_per_hour.toLocaleString('es-CO')}` : '—', color: 'var(--stone-300)' },
          ].map(k => (
            <div key={k.label} style={{ textAlign: 'center', padding: '12px 18px', background: 'rgba(255,255,255,0.04)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: k.color, lineHeight: 1 }}>{k.value}</div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 600, fontSize: 9, color: 'var(--stone-500)', textTransform: 'uppercase', letterSpacing: 1.5, marginTop: 4 }}>{k.label}</div>
            </div>
          ))}
        </div>
        <button onClick={() => setEditMode(!editMode)} className="btn btn-secondary btn-sm"> Editar</button>
      </div>

      {/* PM Progress bar */}
      {pmProgress !== null && (
        <div style={{ background: 'white', padding: '12px 20px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: 'var(--stone-600)', flexShrink: 0 }}>
            Progreso PM {equip.pm_interval_hours}h
          </span>
          <div style={{ flex: 1 }}>
            <div className="progress-track">
              <div className={`progress-fill ${hrsToNextPM !== null && hrsToNextPM < 0 ? 'progress-red' : hrsToNextPM !== null && hrsToNextPM < 50 ? 'progress-orange' : 'progress-green'}`}
                style={{ width: `${pmProgress}%` }} />
            </div>
          </div>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 14, color: hrsToNextPM !== null && hrsToNextPM < 0 ? '#EF4444' : 'var(--stone-700)', flexShrink: 0 }}>
            {hrsToNextPM !== null && hrsToNextPM < 0 ? ` VENCIDO ${Math.abs(hrsToNextPM)}h` : `${hrsToNextPM}h restantes`}
          </span>
        </div>
      )}

      {/* ── TABS ── */}
      <div style={{ display: 'flex', background: 'white', borderBottom: '2px solid var(--border)', overflowX: 'auto' }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ padding: '10px 18px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, border: 'none', background: 'none', cursor: 'pointer', borderBottom: `3px solid ${tab === t.id ? 'var(--amber-500)' : 'transparent'}`, color: tab === t.id ? 'var(--amber-600)' : 'var(--stone-500)', whiteSpace: 'nowrap', marginBottom: -2 }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB: FICHA TÉCNICA ── */}
      {tab === 'ficha' && (
        <div className='grid-form-2' style={{ gap: 16 }}>
          {[
            { title: ' Identificación', fields: [
              { l: 'Código Interno', v: equip.internal_code },
              { l: 'Nombre / Descripción', v: equip.name },
              { l: 'Categoría', v: equip.category },
              { l: 'Marca', v: equip.brand },
              { l: 'Modelo', v: equip.model },
              { l: 'Año', v: equip.year },
              { l: 'N° Serie', v: equip.serial_number || '—' },
              { l: 'Placa', v: equip.plate || '—' },
            ]},
            { title: ' Motor', fields: [
              { l: 'Marca Motor', v: equip.engine_brand || '—' },
              { l: 'Modelo Motor', v: equip.engine_model || '—' },
              { l: 'N° Serie Motor', v: equip.engine_serial || '—' },
              { l: 'Potencia (HP)', v: equip.horsepower ? `${equip.horsepower} HP` : '—' },
              { l: 'Combustible', v: equip.fuel_type || '—' },
              { l: 'Capacidad tanque', v: equip.fuel_capacity_l ? `${equip.fuel_capacity_l} L` : '—' },
              { l: 'Peso total (kg)', v: equip.weight_kg ? `${equip.weight_kg.toLocaleString('es-CO')} kg` : '—' },
            ]},
            { title: ' Operación', fields: [
              { l: 'Horómetro actual', v: `${equip.hour_meter?.toLocaleString('es-CO')} h`, highlight: true },
              { l: 'Odómetro (km)', v: equip.odometer_km ? `${equip.odometer_km.toLocaleString('es-CO')} km` : '—' },
              { l: 'Ubicación actual', v: equip.current_location || '—' },
              { l: 'Intervalo PM', v: equip.pm_interval_hours ? `Cada ${equip.pm_interval_hours} h` : '—' },
              { l: 'Próximo PM (horas)', v: equip.next_pm_hours ? `${equip.next_pm_hours.toLocaleString('es-CO')} h` : '—' },
            ]},
            { title: ' Financiero', fields: [
              { l: 'Precio de compra', v: equip.purchase_price ? `$${equip.purchase_price.toLocaleString('es-CO')} COP` : '—' },
              { l: 'Fecha de compra', v: equip.purchase_date || '—' },
              { l: 'Años depreciación', v: equip.depreciation_years ? `${equip.depreciation_years} años` : '—' },
              { l: 'Valor residual', v: equip.residual_value ? `$${equip.residual_value.toLocaleString('es-CO')} COP` : '—' },
              { l: 'Costo por hora', v: equip.cost_per_hour ? `$${equip.cost_per_hour.toLocaleString('es-CO')} COP/h` : '—' },
            ]},
          ].map(section => (
            <div key={section.title} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-700)' }}>
                {section.title}
              </div>
              {section.fields.map((f: any) => (
                <div key={f.l} style={{ display: 'flex', padding: '9px 16px', borderBottom: '1px solid var(--stone-50)' }}>
                  <span style={{ width: 160, fontSize: 11.5, color: 'var(--stone-500)', flexShrink: 0 }}>{f.l}</span>
                  <span style={{ fontSize: 13, fontWeight: f.highlight ? 700 : 500, color: f.highlight ? 'var(--stone-900)' : 'var(--stone-700)', fontFamily: f.highlight ? 'var(--font-barlow-condensed)' : 'var(--font-barlow)' }}>
                    {f.v || '—'}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ── TAB: OTs ── */}
      {tab === 'ots' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title" style={{ marginBottom: 0 }}>Historial de Órdenes de Trabajo</div>
            <button className="btn btn-primary btn-sm" onClick={() => router.push(`/dashboard/ordenes?equipment=${id}`)}>+ Nueva OT</button>
          </div>
          <div className="tbl-wrap" style={{border:"none"}}><table className="tbl">
            <thead><tr><th>N° OT</th><th>Tipo</th><th>Título</th><th>Prioridad</th><th>Estado</th><th>Fecha</th><th>Costo Total</th></tr></thead>
            <tbody>
              {!(equip as any).work_orders?.length ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--stone-400)' }}>Sin órdenes de trabajo registradas</td></tr>
              ) : (equip as any).work_orders.map((wo: any) => (
                <tr key={wo.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/dashboard/ordenes/${wo.id}`)}>
                  <td><span className="tbl-code">{wo.wo_number}</span></td>
                  <td><span className="badge badge-gray">{wo.wo_type}</span></td>
                  <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13 }}>{wo.title}</td>
                  <td><span className={`badge priority-${wo.priority}`}>{wo.priority}</span></td>
                  <td><span className={`badge ${wo.status === 'cerrada' ? 'badge-green' : wo.status === 'abierta' ? 'badge-red' : 'badge-amber'}`}>{wo.status}</span></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>{wo.reported_at ? new Date(wo.reported_at).toLocaleDateString('es-CO') : '—'}</td>
                  <td style={{ fontWeight: 700 }}>{wo.total_cost ? `$${wo.total_cost.toLocaleString('es-CO')}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* ── TAB: PLANES PM ── */}
      {tab === 'pm' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!(equip as any).maintenance_plans?.length ? (
            <div style={{ textAlign: 'center', padding: 40, background: 'white', border: '1px solid var(--border)', color: 'var(--stone-400)' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}></div>
              <div>Sin planes de mantenimiento configurados</div>
            </div>
          ) : (equip as any).maintenance_plans.map((plan: any) => (
            <div key={plan.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 15, textTransform: 'uppercase', letterSpacing: 0.3 }}>{plan.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--stone-500)', marginTop: 2 }}>
                    Cada {plan.trigger_value} {plan.trigger_type} · {plan.plan_type}
                  </div>
                </div>
                <span className={`badge ${plan.is_active ? 'badge-green' : 'badge-gray'}`}>{plan.is_active ? 'Activo' : 'Inactivo'}</span>
              </div>
              <div style={{ padding: 16 }}>
                {plan.maintenance_plan_tasks?.sort((a: any, b: any) => a.order_num - b.order_num).map((task: any) => (
                  <div key={task.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--stone-50)', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-400)', width: 20, textAlign: 'right' }}>{task.order_num}.</span>
                    <span style={{ flex: 1, fontSize: 13, color: 'var(--stone-700)' }}>{task.description}</span>
                    {task.category && <span className="badge badge-gray">{task.category}</span>}
                    {task.estimated_min && <span style={{ fontSize: 11, color: 'var(--stone-400)' }}>{task.estimated_min} min</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB: DOCUMENTOS ── */}
      {tab === 'docs' && (
        <div className='grid-form-3'>
          {!(equip as any).equipment_documents?.length ? (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, background: 'white', border: '1px solid var(--border)', color: 'var(--stone-400)' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}></div>
              <div>Sin documentos adjuntos</div>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => router.push('/dashboard/documentos')}>Subir Documento</button>
            </div>
          ) : (equip as any).equipment_documents.map((doc: any) => {
            const today = new Date();
            const expiry = doc.expiry_date ? new Date(doc.expiry_date) : null;
            const status = !expiry ? 'ok' : expiry < today ? 'vencido' : (expiry.getTime() - today.getTime()) < 30 * 86400000 ? 'por_vencer' : 'ok';
            return (
              <div key={doc.id} style={{ background: 'white', border: `1px solid ${status === 'vencido' ? '#FECACA' : status === 'por_vencer' ? 'var(--amber-200)' : 'var(--border)'}`, padding: 16, borderTop: `3px solid ${status === 'vencido' ? '#EF4444' : status === 'por_vencer' ? 'var(--amber-500)' : '#10B981'}` }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>
                  {doc.doc_type.includes('seguro') ? '' : doc.doc_type.includes('manual') ? '' : doc.doc_type.includes('certificado') ? '' : ''}
                </div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 4 }}>{doc.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--stone-500)', marginBottom: 8 }}>{doc.doc_type.replace('_', ' ')}</div>
                {doc.expiry_date && (
                  <div style={{ fontSize: 12, fontWeight: 600, color: status === 'vencido' ? '#EF4444' : status === 'por_vencer' ? 'var(--amber-600)' : '#10B981' }}>
                    {status === 'vencido' ? ' VENCIDO: ' : status === 'por_vencer' ? ' Vence: ' : ' Vigente hasta: '}
                    {doc.expiry_date}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"> Ver</a>
                  <a href={doc.file_url} download className="btn btn-ghost btn-sm">⬇</a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── TAB: REGISTRAR HORAS ── */}
      {tab === 'horómetro' && (
        <div style={{ maxWidth: 500 }}>
          <div className="card">
            <div className="card-title"> Registrar Lectura de Horómetro</div>
            <div style={{ background: 'var(--stone-50)', border: '1px solid var(--border)', padding: 14, marginBottom: 18, display: 'flex', gap: 20, alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-500)', marginBottom: 3 }}>Lectura actual</div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 32, color: 'var(--stone-900)' }}>{equip.hour_meter?.toLocaleString('es-CO')} h</div>
              </div>
              {equip.next_pm_hours && (
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 20 }}>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-500)', marginBottom: 3 }}>Próximo PM</div>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 32, color: hrsToNextPM && hrsToNextPM < 0 ? '#EF4444' : 'var(--stone-900)' }}>
                    {equip.next_pm_hours?.toLocaleString('es-CO')} h
                  </div>
                </div>
              )}
            </div>
            <form onSubmit={handleHours(onLogHours)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">Nueva Lectura (horas) *</label>
                <input {...regHours('hours_reading', { required: true, valueAsNumber: true, min: equip.hour_meter })}
                  type="number" step="0.1" className="form-input"
                  placeholder={`Mayor a ${equip.hour_meter}`} />
                <div style={{ fontSize: 11, color: 'var(--stone-400)', marginTop: 3 }}>Debe ser mayor a la lectura actual ({equip.hour_meter}h)</div>
              </div>
              <div>
                <label className="form-label">Combustible cargado (litros)</label>
                <input {...regHours('fuel_liters', { valueAsNumber: true })} type="number" step="1" className="form-input" placeholder="Opcional" />
              </div>
              <div>
                <label className="form-label">Notas / Observaciones</label>
                <textarea {...regHours('notes')} className="form-textarea" placeholder="Condiciones de operación, observaciones del operador..." style={{ minHeight: 70 }} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={logSubmitting}>
                {logSubmitting ? 'Guardando...' : ' Registrar Horómetro'}
              </button>
            </form>
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: 'var(--stone-400)', lineHeight: 1.6, padding: '10px 14px', background: 'white', border: '1px solid var(--border)' }}>
            Al registrar el horómetro, el sistema verifica automáticamente si el equipo está próximo o ha vencido su plan de mantenimiento preventivo y genera la alerta correspondiente.
          </div>
        </div>
      )}
    </div>
  );
}
