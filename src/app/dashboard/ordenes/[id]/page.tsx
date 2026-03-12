'use client';
// src/app/dashboard/ordenes/[id]/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { getWorkOrderById, updateWorkOrder, completeWOTask, closeWorkOrder } from '@/lib/queries';

const PRIORITY_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  critica: { bg: '#FEF2F2', fg: '#991B1B', border: '#FECACA' },
  alta:    { bg: '#FFF7ED', fg: '#C2410C', border: '#FED7AA' },
  normal:  { bg: '#FFFBEB', fg: '#B45309', border: '#FDE68A' },
  baja:    { bg: '#F5F5F4', fg: '#57534E', border: '#D6D3D1' },
};

const STATUS_NEXT: Record<string, { label: string; next: string }[]> = {
  abierta:   [{ label: 'Asignar', next: 'asignada' }, { label: 'Iniciar', next: 'en_proceso' }],
  asignada:  [{ label: 'Iniciar trabajo', next: 'en_proceso' }],
  en_proceso:[{ label: 'Pausar', next: 'pausada' }],
  pausada:   [{ label: 'Reanudar', next: 'en_proceso' }],
};

const TABS = ['info', 'tareas', 'trabajos', 'cierre'];
const TAB_LABELS: Record<string, string> = { info: ' Información', tareas: ' Tareas', trabajos: ' Fotos/Trabajo', cierre: ' Cerrar OT' };

export default function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState('info');

  const { data: wo, isLoading } = useQuery({
    queryKey: ['wo-detail', id],
    queryFn: () => getWorkOrderById(id),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => updateWorkOrder(id, { status } as any),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wo-detail', id] }); toast.success('Estado actualizado'); },
    onError: (e: any) => toast.error(e.message),
  });

  const taskMutation = useMutation({
    mutationFn: ({ taskId, done }: { taskId: string; done: boolean }) => completeWOTask(taskId, done),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wo-detail', id] }),
    onError: (e: any) => toast.error(e.message),
  });

  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{
    work_performed: string; labor_hours: number; root_cause?: string; recommendations?: string;
  }>();

  const onClose = async (data: any) => {
    try {
      await closeWorkOrder(id, { ...data, labor_hours: Number(data.labor_hours) });
      qc.invalidateQueries({ queryKey: ['wo-detail', id] });
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      toast.success(' Orden de trabajo cerrada exitosamente');
      setTab('info');
    } catch (e: any) { toast.error(e.message); }
  };

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando OT...</div>;
  if (!wo) return <div style={{ padding: 40, textAlign: 'center', color: '#EF4444' }}>Orden de trabajo no encontrada.</div>;

  const pc = PRIORITY_COLORS[wo.priority] || PRIORITY_COLORS.baja;
  const tasks = (wo as any).work_order_tasks || [];
  const completedTasks = tasks.filter((t: any) => t.is_completed).length;
  const progress = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;
  const isClosed = ['cerrada', 'cancelada'].includes(wo.status);
  const nextActions = STATUS_NEXT[wo.status] || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 14 }}>
        <button onClick={() => router.push('/dashboard/ordenes')} style={{ background: 'none', border: 'none', color: 'var(--stone-500)', cursor: 'pointer', fontFamily: 'var(--font-barlow)', padding: 0 }}>
          ← Órdenes de Trabajo
        </button>
        <span style={{ color: 'var(--stone-300)' }}>/</span>
        <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, textTransform: 'uppercase' }}>{wo.wo_number}</span>
      </div>

      {/* Header */}
      <div style={{ background: 'var(--stone-900)', padding: 22, marginBottom: 0 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--stone-500)' }}>{wo.wo_number}</span>
              <span style={{ background: pc.bg, color: pc.fg, border: `1px solid ${pc.border}`, padding: '2px 10px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
                {wo.priority === 'critica' ? '● ' : wo.priority === 'alta' ? ' ' : ''}{wo.priority}
              </span>
              <span style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--stone-300)', padding: '2px 10px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
                {wo.wo_type}
              </span>
              <span style={{ background: wo.status === 'cerrada' ? '#ECFDF5' : wo.status === 'en_proceso' ? '#FFFBEB' : '#FEF2F2', color: wo.status === 'cerrada' ? '#065F46' : wo.status === 'en_proceso' ? '#B45309' : '#991B1B', padding: '2px 10px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
                {wo.status.replace('_', ' ')}
              </span>
            </div>
            <h1 style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 24, color: 'white', textTransform: 'uppercase', letterSpacing: 0.3, lineHeight: 1.2 }}>
              {wo.title}
            </h1>
          </div>

          {/* Acciones de estado */}
          {!isClosed && nextActions.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              {nextActions.map(a => (
                <button key={a.next} className="btn btn-primary btn-sm"
                  onClick={() => statusMutation.mutate(a.next)}>
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Equipo + Técnico */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.06)', padding: '8px 14px' }}>
            <span style={{ fontSize: 18 }}></span>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-500)' }}>{(wo.equipment as any)?.internal_code}</div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14, color: 'white', textTransform: 'uppercase', letterSpacing: 0.3 }}>{(wo.equipment as any)?.name}</div>
            </div>
          </div>
          {wo.technician && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.06)', padding: '8px 14px' }}>
              <span style={{ fontSize: 18 }}></span>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, color: 'var(--stone-500)', textTransform: 'uppercase', letterSpacing: 1 }}>Técnico asignado</div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14, color: 'white' }}>{(wo.technician as any)?.full_name}</div>
              </div>
            </div>
          )}
          {wo.due_date && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: new Date(wo.due_date) < new Date() && !isClosed ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.06)', padding: '8px 14px' }}>
              <span style={{ fontSize: 18 }}></span>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, color: 'var(--stone-500)', textTransform: 'uppercase', letterSpacing: 1 }}>Fecha límite</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: new Date(wo.due_date) < new Date() && !isClosed ? '#FCA5A5' : 'white' }}>{wo.due_date}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {tasks.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'white', padding: '10px 20px', border: '1px solid var(--border)', borderTop: 'none' }}>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-500)', flexShrink: 0 }}>
            Checklist {completedTasks}/{tasks.length}
          </span>
          <div style={{ flex: 1 }}>
            <div className="progress-track">
              <div className={`progress-fill ${progress === 100 ? 'progress-green' : progress > 50 ? 'progress-amber' : 'progress-orange'}`} style={{ width: `${progress}%` }} />
            </div>
          </div>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 13, color: 'var(--stone-700)', flexShrink: 0 }}>{Math.round(progress)}%</span>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', background: 'white', borderBottom: '2px solid var(--border)', border: '1px solid var(--border)', borderTop: 'none', overflowX: 'auto' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: '10px 20px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, border: 'none', background: 'none', cursor: 'pointer', borderBottom: `3px solid ${tab === t ? 'var(--amber-500)' : 'transparent'}`, color: tab === t ? 'var(--amber-600)' : 'var(--stone-500)', whiteSpace: 'nowrap', marginBottom: -2 }}>
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {/* TAB: INFO */}
      {tab === 'info' && (
        <div className='grid-form-2' style={{ gap: 16, paddingTop: 16 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)' }}> Descripción</div>
            <div style={{ padding: 16 }}>
              <p style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--stone-700)' }}>{wo.description || 'Sin descripción adicional.'}</p>
              {wo.failure_type && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--stone-100)' }}>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-400)', marginBottom: 4 }}>Tipo de falla</div>
                  <span className="badge badge-red">{wo.failure_type.replace('_', ' ')}</span>
                </div>
              )}
            </div>
          </div>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)' }}> Cronología</div>
            {[
              { l: 'Reportado', v: wo.reported_at },
              { l: 'Programado', v: wo.scheduled_date },
              { l: 'Iniciado', v: wo.started_at },
              { l: 'Cerrado', v: wo.closed_at },
            ].map(r => (
              <div key={r.l} style={{ display: 'flex', padding: '9px 16px', borderBottom: '1px solid var(--stone-50)' }}>
                <span style={{ width: 110, fontSize: 11.5, color: 'var(--stone-500)' }}>{r.l}</span>
                <span style={{ fontFamily: r.v ? 'var(--font-mono)' : 'var(--font-barlow)', fontSize: 12.5, color: r.v ? 'var(--stone-800)' : 'var(--stone-300)' }}>
                  {r.v ? new Date(r.v).toLocaleString('es-CO') : '—'}
                </span>
              </div>
            ))}
            {isClosed && (
              <div style={{ padding: 14 }}>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-500)', marginBottom: 8 }}> Costos Registrados</div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ textAlign: 'center', flex: 1, background: 'var(--stone-50)', padding: 10 }}>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, color: 'var(--stone-900)' }}>{wo.labor_hours}h</div>
                    <div style={{ fontSize: 10, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1 }}>Mano de obra</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1, background: 'var(--stone-50)', padding: 10 }}>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, color: 'var(--stone-900)' }}>${wo.total_cost?.toLocaleString('es-CO')}</div>
                    <div style={{ fontSize: 10, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1 }}>Costo total</div>
                  </div>
                </div>
                {wo.work_performed && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--stone-100)' }}>
                    <div style={{ fontSize: 10, color: 'var(--stone-500)', textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, marginBottom: 6 }}>Trabajo realizado</div>
                    <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--stone-700)' }}>{wo.work_performed}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: TAREAS */}
      {tab === 'tareas' && (
        <div style={{ paddingTop: 16 }}>
          {tasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, background: 'white', border: '1px solid var(--border)', color: 'var(--stone-400)' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}></div>
              <div>Sin tareas definidas para esta OT</div>
            </div>
          ) : (
            <div style={{ background: 'white', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: 'var(--stone-50)', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)' }}>
                Checklist · {completedTasks} de {tasks.length} completadas
              </div>
              {tasks.sort((a: any, b: any) => a.order_num - b.order_num).map((task: any) => (
                <div key={task.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px', borderBottom: '1px solid var(--stone-100)', background: task.is_completed ? '#ECFDF5' : 'white', cursor: isClosed ? 'default' : 'pointer' }}
                  onClick={() => !isClosed && taskMutation.mutate({ taskId: task.id, done: !task.is_completed })}>
                  <div style={{ width: 22, height: 22, borderRadius: 4, border: `2px solid ${task.is_completed ? '#10B981' : 'var(--stone-300)'}`, background: task.is_completed ? '#10B981' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                    {task.is_completed && <span style={{ color: 'white', fontSize: 13, fontWeight: 900, lineHeight: 1 }}></span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, color: task.is_completed ? 'var(--stone-400)' : 'var(--stone-800)', textDecoration: task.is_completed ? 'line-through' : 'none', lineHeight: 1.4 }}>
                      {task.description}
                    </div>
                    {task.is_completed && task.completed_at && (
                      <div style={{ fontSize: 11, color: '#10B981', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                         {new Date(task.completed_at).toLocaleString('es-CO')}
                        {task.notes && ` · ${task.notes}`}
                      </div>
                    )}
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-300)', marginTop: 3 }}>#{task.order_num}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: TRABAJO / FOTOS */}
      {tab === 'trabajos' && (
        <div style={{ paddingTop: 16 }}>
          {(wo as any).work_order_photos?.length > 0 ? (
            <div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-600)', marginBottom: 12 }}>
                Fotos registradas ({(wo as any).work_order_photos.length})
              </div>
              <div className='grid-kpi' style={{ gap: 10 }}>
                {(wo as any).work_order_photos.map((photo: any) => (
                  <div key={photo.id} style={{ position: 'relative', aspectRatio: '4/3', background: 'var(--stone-200)', overflow: 'hidden' }}>
                    <img src={photo.photo_url} alt={photo.caption || photo.photo_type} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', padding: '4px 8px', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 9.5, color: 'white', textTransform: 'uppercase', letterSpacing: 0.5 }}>{photo.photo_type}</span>
                      {photo.caption && <span style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.7)' }}>{photo.caption}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, background: 'white', border: '1px solid var(--border)', color: 'var(--stone-400)' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}></div>
              <div>Sin fotos registradas. Las fotos se suben desde la app móvil.</div>
            </div>
          )}
        </div>
      )}

      {/* TAB: CIERRE */}
      {tab === 'cierre' && (
        <div style={{ paddingTop: 16, maxWidth: 600 }}>
          {isClosed ? (
            <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: 20 }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16, color: '#065F46', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                 OT Cerrada
              </div>
              <p style={{ fontSize: 13, color: '#047857' }}>Esta orden fue cerrada el {wo.closed_at ? new Date(wo.closed_at).toLocaleString('es-CO') : '—'}.</p>
              {wo.work_performed && <p style={{ fontSize: 13, color: '#065F46', marginTop: 10, lineHeight: 1.6 }}><strong>Trabajo realizado:</strong> {wo.work_performed}</p>}
              {wo.root_cause && <p style={{ fontSize: 13, color: '#065F46', marginTop: 8 }}><strong>Causa raíz:</strong> {wo.root_cause}</p>}
              {wo.recommendations && <p style={{ fontSize: 13, color: '#065F46', marginTop: 8 }}><strong>Recomendaciones:</strong> {wo.recommendations}</p>}
            </div>
          ) : (
            <div className="card">
              <div className="card-title"> Cerrar Orden de Trabajo</div>
              <div style={{ background: 'var(--amber-50)', border: '1px solid var(--amber-200)', padding: 12, marginBottom: 18, fontSize: 12.5, color: 'var(--amber-700)', lineHeight: 1.5 }}>
                 Esta acción es <strong>irreversible</strong>. Una vez cerrada la OT no podrá ser reabierta. Asegúrate de completar todas las tareas y registrar el trabajo correctamente.
              </div>
              <form onSubmit={handleSubmit(onClose)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="form-label">Trabajo Realizado *</label>
                  <textarea {...register('work_performed', { required: true })} className="form-textarea" placeholder="Describe en detalle el trabajo ejecutado: componentes reemplazados, procedimientos realizados, mediciones tomadas..." style={{ minHeight: 110 }} />
                </div>
                <div className='grid-form-2'>
                  <div>
                    <label className="form-label">Horas de Mano de Obra *</label>
                    <input {...register('labor_hours', { required: true, valueAsNumber: true, min: 0.1 })} type="number" step="0.5" className="form-input" placeholder="Ej: 4.5" />
                  </div>
                </div>
                <div>
                  <label className="form-label">Causa Raíz de la Falla</label>
                  <textarea {...register('root_cause')} className="form-textarea" placeholder="¿Por qué ocurrió? Ej: Desgaste por vida útil excedida, falta de lubricación, operación incorrecta..." style={{ minHeight: 70 }} />
                </div>
                <div>
                  <label className="form-label">Recomendaciones / Seguimiento</label>
                  <textarea {...register('recommendations')} className="form-textarea" placeholder="Acciones futuras recomendadas: reemplazar en X horas, programar inspección, ajustar PM..." style={{ minHeight: 70 }} />
                </div>
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }} disabled={isSubmitting}>
                    {isSubmitting ? ' Cerrando...' : ' Cerrar Orden de Trabajo'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
