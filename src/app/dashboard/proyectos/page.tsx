'use client';
import { IconProjects, IconPlus, IconClose, IconCalendar, IconUser } from '@/components/Icons';
// src/app/dashboard/proyectos/page.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getProjects, getOrgProfiles } from '@/lib/queries';
import { createClient } from '@/lib/supabase/client';

const STATUS_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  activo:        { bg: '#ECFDF5', fg: '#065F46',  border: '#A7F3D0' },
  planificacion: { bg: '#EFF6FF', fg: '#1E40AF',  border: '#BFDBFE' },
  pausado:       { bg: '#FFFBEB', fg: '#B45309',  border: '#FDE68A' },
  finalizado:    { bg: '#F5F5F4', fg: '#57534E',  border: '#D6D3D1' },
  cancelado:     { bg: '#FEF2F2', fg: '#991B1B',  border: '#FECACA' },
};
const STATUS_ICONS: Record<string, string> = { activo:'●', planificacion:'●', pausado:'●', finalizado:'⬛', cancelado:'●' };

const schema = z.object({
  code:        z.string().min(2),
  name:        z.string().min(3),
  client_name: z.string().optional(),
  location:    z.string().optional(),
  status:      z.enum(['planificacion','activo','pausado','finalizado','cancelado']),
  start_date:  z.string().optional(),
  end_date:    z.string().optional(),
  budget:      z.number().optional(),
  manager_id:  z.string().optional(),
  notes:       z.string().optional(),
});
type ProjForm = z.infer<typeof schema>;

export default function ProyectosPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [statusF, setStatusF] = useState('todos');

  const { data: projects = [], isLoading } = useQuery({ queryKey: ['projects', statusF], queryFn: () => getProjects(statusF === 'todos' ? undefined : statusF) });
  const { data: profiles = [] } = useQuery({ queryKey: ['profiles'], queryFn: getOrgProfiles });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProjForm>({
    resolver: zodResolver(schema),
    defaultValues: { status: 'planificacion' },
  });

  const createMut = useMutation({
    mutationFn: async (data: ProjForm) => {
      const sb = createClient();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) throw new Error('Sesión expirada');
      const { data: prof } = await sb.from('profiles').select('org_id').eq('id', user!.id).single();
      const { data: proj, error } = await sb.from('projects').insert({ ...data, org_id: prof?.org_id, created_by: user?.id }).select().single();
      if (error) throw error;
      return proj;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); setShowModal(false); reset(); toast.success('Proyecto creado'); },
    onError: (e: any) => toast.error(e.message),
  });

  const onSubmit = (d: ProjForm) => createMut.mutate({ ...d, budget: d.budget ? Number(d.budget) : undefined });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {['todos','activo','planificacion','pausado','finalizado'].map(s => (
          <button key={s} className={`btn btn-sm ${statusF === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setStatusF(s)}>
            {STATUS_ICONS[s] || ''} {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginLeft: 'auto' }}>+ Nuevo Proyecto</button>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando...</div>
      ) : projects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, background: 'white', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}></div>
          <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Sin proyectos</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Crear primer proyecto</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 14 }}>
          {(projects as any[]).map((proj: any) => {
            const sc = STATUS_COLORS[proj.status] || STATUS_COLORS.activo;
            const equips = proj.equipment_assignments?.filter((a: any) => a.status === 'activo') || [];
            return (
              <div key={proj.id} style={{ background: 'white', border: `1px solid ${sc.border}`, overflow: 'hidden' }}>
                <div style={{ height: 4, background: sc.fg }} />
                <div style={{ padding: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span className="tbl-code">{proj.code}</span>
                    <span style={{ background: sc.bg, color: sc.fg, border: `1px solid ${sc.border}`, padding: '2px 8px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {STATUS_ICONS[proj.status]} {proj.status}
                    </span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 20, textTransform: 'uppercase', letterSpacing: 0.3, lineHeight: 1.2, marginBottom: 4 }}>{proj.name}</div>
                  {proj.client_name && <div style={{ fontSize: 12, color: 'var(--stone-500)', marginBottom: 10 }}>Cliente: {proj.client_name}</div>}
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 10 }}>
                    {proj.location && <div style={{ fontSize: 12, color: 'var(--stone-600)', display: 'flex', gap: 4 }}> {proj.location}</div>}
                    {proj.start_date && <div style={{ fontSize: 12, color: 'var(--stone-600)' }}> {proj.start_date}{proj.end_date && ` → ${proj.end_date}`}</div>}
                  </div>
                  {proj.budget && (
                    <div style={{ padding: '8px 12px', background: 'var(--stone-50)', border: '1px solid var(--border)', marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, color: 'var(--stone-500)' }}>Presupuesto</span>
                      <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16 }}>${proj.budget.toLocaleString('es-CO')} COP</span>
                    </div>
                  )}
                  {equips.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: 'var(--stone-400)', marginBottom: 6 }}>Equipos ({equips.length})</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {equips.map((a: any) => (
                          <span key={a.id} style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, background: 'var(--stone-900)', color: 'var(--amber-300)', padding: '3px 8px', borderRadius: 2 }}>
                            {a.equipment?.internal_code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {proj.manager && (
                    <div style={{ paddingTop: 10, borderTop: '1px solid var(--stone-100)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--amber-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--stone-900)' }}>
                        {proj.manager?.full_name?.[0]}
                      </div>
                      <div>
                        <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>{proj.manager?.full_name}</div>
                        <div style={{ fontSize: 10, color: 'var(--stone-400)' }}>Director de Proyecto</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' }} className="animate-fadeIn">
            <div style={{ padding: '18px 20px', background: 'var(--stone-900)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--amber-500)' }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 17, color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}> Nuevo Proyecto</div>
              <button onClick={() => { setShowModal(false); reset(); }} style={{ background: 'none', border: 'none', color: 'var(--stone-400)', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(100px,140px) 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Código *</label>
                  <input {...register('code')} className="form-input" placeholder="OBR-001" />
                  {errors.code && <div className="form-error">Requerido</div>}
                </div>
                <div>
                  <label className="form-label">Nombre del Proyecto *</label>
                  <input {...register('name')} className="form-input" placeholder="Doble calzada Neiva-Palermo" />
                  {errors.name && <div className="form-error">Mínimo 3 caracteres</div>}
                </div>
              </div>
              <div className='grid-form-2'>
                <div>
                  <label className="form-label">Cliente</label>
                  <input {...register('client_name')} className="form-input" placeholder="Invías / Gobernación..." />
                </div>
                <div>
                  <label className="form-label">Estado</label>
                  <select {...register('status')} className="form-select">
                    <option value="planificacion">● Planificación</option>
                    <option value="activo">● Activo</option>
                    <option value="pausado">● Pausado</option>
                    <option value="finalizado">⬛ Finalizado</option>
                    <option value="cancelado">● Cancelado</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Ubicación</label>
                <input {...register('location')} className="form-input" placeholder="Neiva, Huila" />
              </div>
              <div className='grid-form-3'>
                <div>
                  <label className="form-label">Fecha inicio</label>
                  <input {...register('start_date')} type="date" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Fecha fin estimada</label>
                  <input {...register('end_date')} type="date" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Presupuesto (COP)</label>
                  <input {...register('budget', { valueAsNumber: true })} type="number" className="form-input" placeholder="500000000" />
                </div>
              </div>
              <div>
                <label className="form-label">Director del Proyecto</label>
                <select {...register('manager_id')} className="form-select">
                  <option value="">— Sin asignar —</option>
                  {(profiles as any[]).map((p: any) => <option key={p.id} value={p.id}>{p.full_name} · {p.role}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Notas</label>
                <textarea {...register('notes')} className="form-textarea" placeholder="Descripción del alcance..." style={{ minHeight: 70 }} />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={createMut.isPending}>
                  {createMut.isPending ? ' Creando...' : ' Crear Proyecto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
