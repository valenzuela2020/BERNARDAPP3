'use client';
import { IconAlert, IconClock, IconGauge, IconCheckCircle, IconTrendUp, IconWorkOrders, IconEquipment, IconStatusDot } from '@/components/Icons';
// src/app/dashboard/page.tsx
import { useQuery } from '@tanstack/react-query';
import { getDashboardKPIs, getRecentWorkOrders, getDashboardAlerts } from '@/lib/queries';

const STATUS_MAP: Record<string, { label: string; color: string; icon: string }> = {
  disponible:       { label: 'Disponible',    color: '#10B981', icon: '●' },
  en_operacion:     { label: 'En Operación',  color: '#F59E0B', icon: '▶' },
  en_mantenimiento: { label: 'Mantenimiento', color: '#3B82F6', icon: '' },
  averiado:         { label: 'Averiado',       color: '#EF4444', icon: '' },
};

const WO_TYPE_BADGE: Record<string, string> = {
  preventivo: 'badge-green',
  correctivo: 'badge-red',
  predictivo: 'badge-blue',
  inspeccion: 'badge-gray',
};

const PRIORITY_BADGE: Record<string, string> = {
  critica: 'badge-red',
  alta:    'badge-orange',
  normal:  'badge-amber',
  baja:    'badge-gray',
};

export default function DashboardPage() {
  const { data: kpis, isLoading: kpisLoading } = useQuery({
    queryKey: ['dashboard-kpis'],
    queryFn: getDashboardKPIs,
    refetchInterval: 30_000,
  });

  const { data: recentWOs = [], isLoading: wosLoading } = useQuery({
    queryKey: ['recent-work-orders'],
    queryFn: () => getRecentWorkOrders(),
    refetchInterval: 60_000,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => getDashboardAlerts(5),
    refetchInterval: 60_000,
  });

  if (kpisLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontSize: 14, color: 'var(--stone-500)', letterSpacing: 2, textTransform: 'uppercase' }}>
          Cargando dashboard...
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── KPI GRID ── */}
      <div className='grid-kpi'>
        <div className="kpi-card kpi-amber">
          <div className="kpi-label">Flota Total</div>
          <div className="kpi-value">{kpis?.total_equipment ?? '—'}</div>
          <div className="kpi-sub">Equipos registrados</div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-label">Disponibles</div>
          <div className="kpi-value" style={{ color: '#10B981' }}>{kpis?.available ?? '—'}</div>
          <div className="kpi-sub">Listos para operar</div>
        </div>
        <div className="kpi-card kpi-orange">
          <div className="kpi-label">En Operación</div>
          <div className="kpi-value" style={{ color: '#F97316' }}>{kpis?.in_operation ?? '—'}</div>
          <div className="kpi-sub">Trabajando ahora</div>
        </div>
        <div className="kpi-card kpi-blue">
          <div className="kpi-label">Mantenimiento</div>
          <div className="kpi-value" style={{ color: '#3B82F6' }}>{kpis?.in_maintenance ?? '—'}</div>
          <div className="kpi-sub">En intervención</div>
        </div>
        <div className="kpi-card kpi-red">
          <div className="kpi-label">Averiados</div>
          <div className="kpi-value" style={{ color: '#EF4444' }}>{kpis?.broken_down ?? '—'}</div>
          <div className="kpi-sub">Fuera de servicio</div>
        </div>
      </div>

      {/* ── FLEET STATUS + ALERTS ── */}
      <div className='grid-main-dash'>

        {/* Fleet status bar */}
        <div className="card">
          <div className="card-title">Estado de la Flota</div>
          {kpis && (
            <>
              <div style={{ display: 'flex', height: 24, borderRadius: 2, overflow: 'hidden', marginBottom: 14 }}>
                {[
                  { key: 'available',       color: '#10B981', val: kpis.available },
                  { key: 'in_operation',    color: '#F59E0B', val: kpis.in_operation },
                  { key: 'in_maintenance',  color: '#3B82F6', val: kpis.in_maintenance },
                  { key: 'broken_down',     color: '#EF4444', val: kpis.broken_down },
                ].filter(s => s.val > 0).map(s => (
                  <div key={s.key}
                    style={{ flex: s.val, background: s.color, transition: 'flex 0.4s ease' }}
                    title={`${s.val} equipo(s)`}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 20 }}>
                {[
                  { label: 'Disponible',    color: '#10B981', val: kpis.available },
                  { label: 'En Operación',  color: '#F59E0B', val: kpis.in_operation },
                  { label: 'Mantenimiento', color: '#3B82F6', val: kpis.in_maintenance },
                  { label: 'Averiado',      color: '#EF4444', val: kpis.broken_down },
                ].map(s => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: 'var(--stone-600)' }}>{s.label}</span>
                    <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 14, color: 'var(--stone-900)' }}>{s.val}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--stone-500)' }}>Utilización de la flota</span>
                  <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 15, color: 'var(--stone-900)' }}>
                    {kpis.utilization_pct?.toFixed(0) ?? 0}%
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill progress-amber" style={{ width: `${kpis.utilization_pct ?? 0}%` }} />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Alertas */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
               Alertas Activas
              {alerts.length > 0 && (
                <span className="badge badge-red" style={{ marginLeft: 8 }}>{alerts.length}</span>
              )}
            </div>
          </div>
          <div style={{ overflowY: 'auto', maxHeight: 280 }}>
            {alerts.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--stone-400)', fontSize: 13 }}>
                Sin alertas activas 
              </div>
            ) : alerts.map((alert: any) => (
              <div key={alert.id} style={{ padding: '11px 16px', borderBottom: '1px solid var(--stone-100)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>
                  {alert.severity === 'critical' || alert.severity === 'error' ? '●' :
                   alert.severity === 'warning' ? '●' : 'ℹ'}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 2 }}>
                    {alert.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--stone-500)', lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {alert.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RECENT WORK ORDERS ── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Órdenes de Trabajo Recientes</div>
          <a href="/dashboard/ordenes" className="btn btn-ghost btn-sm">Ver todas →</a>
        </div>
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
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
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {wosLoading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--stone-400)' }}>Cargando...</td></tr>
              ) : recentWOs.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--stone-400)' }}>Sin órdenes de trabajo</td></tr>
              ) : (recentWOs as any[]).map((wo: any) => (
                <tr key={wo.id} style={{ cursor: 'pointer' }} onClick={() => window.location.href = `/dashboard/ordenes/${wo.id}`}>
                  <td><span className="tbl-code">{wo.wo_number}</span></td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                      {wo.equipment_code || wo.equipment?.internal_code}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--stone-500)' }}>{wo.equipment_name || wo.equipment?.name}</div>
                  </td>
                  <td style={{ maxWidth: 200 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13 }}>{wo.title}</div>
                  </td>
                  <td><span className={`badge ${WO_TYPE_BADGE[wo.wo_type] || 'badge-gray'}`}>{wo.wo_type}</span></td>
                  <td>
                    <span className={`badge priority-${wo.priority}`} style={{ fontSize: 9.5 }}>
                      {wo.priority === 'critica' ? '●' : wo.priority === 'alta' ? '' : wo.priority === 'normal' ? '●' : ''} {wo.priority}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${wo.status === 'cerrada' ? 'badge-green' : wo.status === 'en_proceso' ? 'badge-amber' : wo.status === 'abierta' ? 'badge-red' : 'badge-gray'}`}>
                      {wo.status?.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--stone-600)' }}>
                    {wo.technician_name || wo.technician?.full_name || '—'}
                  </td>
                  <td style={{ fontSize: 11.5, color: 'var(--stone-500)', fontFamily: 'var(--font-mono)' }}>
                    {wo.reported_at ? new Date(wo.reported_at).toLocaleDateString('es-CO') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
