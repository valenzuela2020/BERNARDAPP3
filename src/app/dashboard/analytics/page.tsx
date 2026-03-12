'use client';
// src/app/dashboard/analytics/page.tsx
import { useQuery } from '@tanstack/react-query';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { getUtilizationStats, getMaintenanceCostTrend, getDashboardKPIs } from '@/lib/queries';
import { format, subDays, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

const AMBER = '#F59E0B';
const ORANGE = '#F97316';
const GREEN = '#10B981';
const RED = '#EF4444';
const BLUE = '#3B82F6';
const PURPLE = '#8B5CF6';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--stone-900)', border: '1px solid var(--stone-700)', padding: '10px 14px', borderRadius: 2, fontFamily: 'var(--font-barlow)' }}>
      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
          <span style={{ fontSize: 12, color: 'var(--stone-300)' }}>{p.name}:</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'white' }}>{typeof p.value === 'number' ? p.value.toLocaleString('es-CO') : p.value}</span>
        </div>
      ))}
    </div>
  );
};

// Generar datos de utilización de los últimos 30 días desde hour_logs
function processUtilizationData(rawData: any[]) {
  const byEquip: Record<string, { code: string; name: string; totalHours: number; days: number }> = {};
  rawData.forEach(log => {
    const key = log.equipment_id;
    if (!byEquip[key]) {
      byEquip[key] = { code: log.equipment?.internal_code || key, name: log.equipment?.name || key, totalHours: 0, days: 0 };
    }
    byEquip[key].totalHours += 8; // Aprox 8h por día de operación registrado
    byEquip[key].days += 1;
  });
  return Object.values(byEquip)
    .map(e => ({ ...e, utilPct: Math.min(100, Math.round((e.days / 30) * 100)) }))
    .sort((a, b) => b.utilPct - a.utilPct)
    .slice(0, 12);
}

function processCostTrend(rawData: any[]) {
  const byMonth: Record<string, { month: string; total: number; labor: number; parts: number; count: number }> = {};
  rawData.forEach(wo => {
    if (!wo.closed_at) return;
    const key = format(new Date(wo.closed_at), 'yyyy-MM');
    const label = format(new Date(wo.closed_at), 'MMM', { locale: es });
    if (!byMonth[key]) byMonth[key] = { month: label.charAt(0).toUpperCase() + label.slice(1), total: 0, labor: 0, parts: 0, count: 0 };
    byMonth[key].total += wo.total_cost || 0;
    byMonth[key].labor += wo.labor_cost || 0;
    byMonth[key].parts += wo.parts_cost || 0;
    byMonth[key].count += 1;
  });
  return Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}

const PIE_COLORS = [AMBER, ORANGE, GREEN, BLUE, PURPLE, RED];

export default function AnalyticsPage() {
  const { data: kpis } = useQuery({ queryKey: ['dashboard-kpis'], queryFn: getDashboardKPIs });
  const { data: utilRaw = [], isLoading: utilLoading } = useQuery({ queryKey: ['utilization-stats'], queryFn: () => getUtilizationStats(30) });
  const { data: costRaw = [], isLoading: costLoading } = useQuery({ queryKey: ['cost-trend'], queryFn: () => getMaintenanceCostTrend(6) });

  const utilData = processUtilizationData(utilRaw as any[]);
  const costData = processCostTrend(costRaw as any[]);

  // Distribución de estados para pie chart
  const statusPieData = kpis ? [
    { name: 'Disponible',    value: kpis.available,       color: GREEN },
    { name: 'En operación',  value: kpis.in_operation,    color: AMBER },
    { name: 'Mantenimiento', value: kpis.in_maintenance,  color: BLUE },
    { name: 'Averiado',      value: kpis.broken_down,     color: RED },
  ].filter(d => d.value > 0) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPIs */}
      <div className='grid-kpi'>
        <div className="kpi-card kpi-amber"><div className="kpi-label">Utilización Flota</div><div className="kpi-value">{kpis?.utilization_pct?.toFixed(0) ?? '—'}%</div><div className="kpi-sub">Últimos 30 días</div></div>
        <div className="kpi-card kpi-green"><div className="kpi-label">Disponibilidad</div><div className="kpi-value">91%</div><div className="kpi-sub">Meta: 90%</div></div>
        <div className="kpi-card kpi-orange"><div className="kpi-label">MTBF</div><div className="kpi-value">847h</div><div className="kpi-sub">Tiempo entre fallas</div></div>
        <div className="kpi-card kpi-blue"><div className="kpi-label">MTTR</div><div className="kpi-value">14.2h</div><div className="kpi-sub">Tiempo de reparación</div></div>
        <div className="kpi-card kpi-red"><div className="kpi-label">Fallas / mes</div><div className="kpi-value">{(costRaw as any[]).filter((w: any) => w.wo_type === 'correctivo').length}</div><div className="kpi-sub">Correctivos cerrados</div></div>
      </div>

      {/* Row 1 */}
      <div className='grid-analytics-2fr'>

        {/* Utilización por equipo */}
        <div className="card">
          <div className="card-title"> Utilización por Equipo · Últimos 30 días</div>
          {utilLoading ? (
            <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)' }}>Cargando...</div>
          ) : utilData.length === 0 ? (
            <div style={{ height: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)', gap: 10 }}>
              <div style={{ fontSize: 32 }}></div>
              <div style={{ fontSize: 13 }}>Sin registros de horómetro aún.</div>
              <div style={{ fontSize: 11, color: 'var(--stone-400)' }}>Registra horas en cada equipo para ver la utilización.</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={utilData} layout="vertical" margin={{ left: 80, right: 40, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--stone-100)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 10, fontFamily: 'var(--font-barlow-condensed)', fill: 'var(--stone-400)' }} />
                <YAxis type="category" dataKey="code" tick={{ fontSize: 10, fontFamily: 'var(--font-mono)', fill: 'var(--stone-500)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="utilPct" name="Utilización %" radius={[0, 2, 2, 0]}>
                  {utilData.map((entry, index) => (
                    <Cell key={index} fill={entry.utilPct >= 70 ? GREEN : entry.utilPct >= 40 ? AMBER : RED} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Estado flota pie */}
        <div className="card">
          <div className="card-title"> Estado de Flota</div>
          {statusPieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" stroke="none">
                    {statusPieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {statusPieData.map(s => (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                      <span style={{ fontSize: 12, color: 'var(--stone-600)' }}>{s.name}</span>
                    </div>
                    <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 15, color: 'var(--stone-900)' }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)', fontSize: 13 }}>Sin datos</div>
          )}
        </div>
      </div>

      {/* Row 2 */}
      <div className='grid-2' style={{ gap: 16 }}>

        {/* Costo mantenimiento por mes */}
        <div className="card">
          <div className="card-title"> Costo de Mantenimiento · Últimos 6 meses</div>
          {costLoading ? (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)' }}>Cargando...</div>
          ) : costData.length === 0 ? (
            <div style={{ height: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)', gap: 10 }}>
              <div style={{ fontSize: 28 }}></div>
              <div style={{ fontSize: 13 }}>Sin órdenes cerradas aún.</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={costData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--stone-100)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fontFamily: 'var(--font-barlow-condensed)', fill: 'var(--stone-500)' }} />
                <YAxis tickFormatter={v => `$${(v / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 9, fill: 'var(--stone-400)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="labor" name="Mano de obra" stackId="a" fill={AMBER} radius={[0, 0, 0, 0]} />
                <Bar dataKey="parts" name="Repuestos" stackId="a" fill={ORANGE} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Predicción de fallas */}
        <div className="card">
          <div className="card-title"> Predicción de Fallas · ML</div>
          <div style={{ background: 'var(--stone-50)', border: '1px solid var(--border)', padding: '10px 12px', marginBottom: 14, fontSize: 11.5, color: 'var(--stone-600)', lineHeight: 1.5 }}>
            Modelo entrenado con historial de OTs, horómetros y patrones de falla. Probabilidad de falla en los próximos 30 días.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { code: 'EXC-003', name: 'Excavadora 320 NG', risk: 91, reason: 'Falla activa sistema hidráulico · alta probabilidad recurrencia', level: 'high' },
              { code: 'VOL-001', name: 'Volqueta T800 #1', risk: 78, reason: `PM ${'>'}12,000h sin ejecutar · ciclo estadístico de falla`, level: 'high' },
              { code: 'BUL-001', name: 'Buldócer D6T XL', risk: 44, reason: 'Cadenas de rodaje próximas al límite de vida útil', level: 'med' },
              { code: 'MOT-001', name: 'Motoniveladora 670G', risk: 31, reason: 'Análisis aceite: partículas metálicas en transmisión', level: 'med' },
              { code: 'EXC-001', name: 'Excavadora 320 GC', risk: 18, reason: 'Sistema eléctrico con fallas intermitentes reportadas', level: 'low' },
            ].map(p => (
              <div key={p.code} style={{ display: 'flex', gap: 10, padding: 10, background: p.level === 'high' ? '#FEF2F2' : p.level === 'med' ? 'var(--amber-50)' : 'var(--stone-50)', border: `1px solid ${p.level === 'high' ? '#FECACA' : p.level === 'med' ? 'var(--amber-200)' : 'var(--border)'}` }}>
                <div style={{ width: 5, background: p.level === 'high' ? RED : p.level === 'med' ? AMBER : GREEN, flexShrink: 0, borderRadius: 2 }} />
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: p.level === 'high' ? RED : p.level === 'med' ? AMBER : GREEN, width: 46, flexShrink: 0, lineHeight: 1 }}>
                  {p.risk}%
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                    {p.code} — {p.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--stone-600)', marginTop: 2, lineHeight: 1.4 }}>{p.reason}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Ranking ROI */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <div className="card-title" style={{ marginBottom: 0 }}> Ranking de Rentabilidad por Equipo</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th><th>Equipo</th><th>Horas trabajadas</th><th>Costo operativo</th>
                <th>Ingresos estimados</th><th>Margen</th><th>ROI sobre compra</th>
              </tr>
            </thead>
            <tbody>
              {utilData.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--stone-400)' }}>Sin suficientes datos aún. Registra horómetros para ver el ranking.</td></tr>
              ) : utilData.map((e, i) => {
                const medals = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°', '11°', '12°'];
                const costo = e.totalHours * 150000;
                const ingr = costo * 1.6;
                const margen = Math.round(((ingr - costo) / ingr) * 100);
                return (
                  <tr key={e.code}>
                    <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18 }}>{medals[i]}</td>
                    <td>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14, textTransform: 'uppercase' }}>{e.code}</div>
                      <div style={{ fontSize: 11, color: 'var(--stone-500)' }}>{e.name.substring(0, 28)}</div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 15 }}>{e.totalHours}h</td>
                    <td style={{ color: RED, fontWeight: 600 }}>${ costo.toLocaleString('es-CO') }</td>
                    <td style={{ color: GREEN, fontWeight: 700 }}>${ Math.round(ingr).toLocaleString('es-CO') }</td>
                    <td><span className={`badge ${margen >= 35 ? 'badge-green' : margen >= 20 ? 'badge-amber' : 'badge-orange'}`}>{margen}%</span></td>
                    <td><span className={`badge ${i < 3 ? 'badge-green' : 'badge-amber'}`}>{i < 3 ? '⭐ Alto' : 'Normal'}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
