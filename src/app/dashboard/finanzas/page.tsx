'use client';
// src/app/dashboard/finanzas/page.tsx
import { useQuery } from '@tanstack/react-query';
import { getMaintenanceCostTrend, getDashboardKPIs, getEquipmentList } from '@/lib/queries';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

function processCostData(rawData: any[]) {
  const byMonth: Record<string, { month: string; total: number; labor: number; parts: number; correctivo: number; preventivo: number; count: number }> = {};
  rawData.forEach(wo => {
    if (!wo.closed_at) return;
    const key = format(new Date(wo.closed_at), 'yyyy-MM');
    const label = format(new Date(wo.closed_at), 'MMM yy', { locale: es });
    if (!byMonth[key]) byMonth[key] = { month: label.charAt(0).toUpperCase() + label.slice(1), total: 0, labor: 0, parts: 0, correctivo: 0, preventivo: 0, count: 0 };
    byMonth[key].total += wo.total_cost || 0;
    byMonth[key].labor += wo.labor_cost || 0;
    byMonth[key].parts += wo.parts_cost || 0;
    byMonth[key].count += 1;
    if (wo.wo_type === 'correctivo') byMonth[key].correctivo += wo.total_cost || 0;
    if (wo.wo_type === 'preventivo') byMonth[key].preventivo += wo.total_cost || 0;
  });
  return Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--stone-900)', border: '1px solid var(--stone-700)', padding: '10px 14px' }}>
      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ display: 'flex', gap: 8, marginBottom: 2, alignItems: 'center' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
          <span style={{ fontSize: 12, color: 'var(--stone-300)' }}>{p.name}:</span>
          <span style={{ fontWeight: 700, color: 'white', fontSize: 13 }}>${(p.value / 1000000).toFixed(2)}M</span>
        </div>
      ))}
    </div>
  );
};

export default function FinanzasPage() {
  const { data: kpis } = useQuery({ queryKey: ['dashboard-kpis'], queryFn: getDashboardKPIs });
  const { data: costRaw = [] } = useQuery({ queryKey: ['cost-trend'], queryFn: () => getMaintenanceCostTrend(12) });
  const { data: equipment = [] } = useQuery({ queryKey: ['equipment', 'todos', ''], queryFn: () => getEquipmentList() });

  const costData = processCostData(costRaw as any[]);
  const totalCosto = (costRaw as any[]).reduce((acc: number, wo: any) => acc + (wo.total_cost || 0), 0);
  const totalLabor = (costRaw as any[]).reduce((acc: number, wo: any) => acc + (wo.labor_cost || 0), 0);
  const totalParts = (costRaw as any[]).reduce((acc: number, wo: any) => acc + (wo.parts_cost || 0), 0);
  const totalEquip = (equipment as any[]).length;
  const totalValorFlota = (equipment as any[]).reduce((acc: number, e: any) => acc + (e.purchase_price || 0), 0);

  const pieDist = [
    { name: 'Mano de obra', value: totalLabor, color: '#F59E0B' },
    { name: 'Repuestos', value: totalParts, color: '#F97316' },
    { name: 'Otros', value: Math.max(0, totalCosto - totalLabor - totalParts), color: '#78716C' },
  ].filter(d => d.value > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPIs */}
      <div className='grid-kpi'>
        <div className="kpi-card kpi-amber">
          <div className="kpi-label">Costo Mantenimiento</div>
          <div className="kpi-value" style={{ fontSize: 26 }}>${(totalCosto / 1_000_000).toFixed(1)}M</div>
          <div className="kpi-sub">Últimos 12 meses · COP</div>
        </div>
        <div className="kpi-card kpi-orange">
          <div className="kpi-label">Mano de Obra</div>
          <div className="kpi-value" style={{ fontSize: 26, color: '#F97316' }}>${(totalLabor / 1_000_000).toFixed(1)}M</div>
          <div className="kpi-sub">{totalCosto > 0 ? Math.round((totalLabor / totalCosto) * 100) : 0}% del total</div>
        </div>
        <div className="kpi-card kpi-blue">
          <div className="kpi-label">Repuestos</div>
          <div className="kpi-value" style={{ fontSize: 26, color: '#3B82F6' }}>${(totalParts / 1_000_000).toFixed(1)}M</div>
          <div className="kpi-sub">{totalCosto > 0 ? Math.round((totalParts / totalCosto) * 100) : 0}% del total</div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-label">Costo / Equipo</div>
          <div className="kpi-value" style={{ fontSize: 26, color: '#10B981' }}>${totalEquip > 0 ? ((totalCosto / totalEquip) / 1_000_000).toFixed(1) : '0'}M</div>
          <div className="kpi-sub">Promedio por unidad/año</div>
        </div>
        <div className="kpi-card kpi-purple">
          <div className="kpi-label">Valor Flota</div>
          <div className="kpi-value" style={{ fontSize: 22, color: '#8B5CF6' }}>${(totalValorFlota / 1_000_000_000).toFixed(2)}B</div>
          <div className="kpi-sub">COP valor de compra</div>
        </div>
      </div>

      {/* Gráficas */}
      <div className='grid-analytics-2fr'>
        <div className="card">
          <div className="card-title"> Costo de Mantenimiento por Mes</div>
          {costData.length === 0 ? (
            <div style={{ height: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)', gap: 10 }}>
              <div style={{ fontSize: 32 }}></div>
              <div style={{ fontSize: 13 }}>Sin órdenes de trabajo cerradas aún.</div>
              <div style={{ fontSize: 11, color: 'var(--stone-400)', textAlign: 'center', maxWidth: 280 }}>
                Cuando se cierren OTs con costos registrados, aparecerá el historial aquí.
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={costData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--stone-100)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fontFamily: 'var(--font-barlow-condensed)', fill: 'var(--stone-500)' }} />
                <YAxis tickFormatter={v => `$${(v / 1_000_000).toFixed(0)}M`} tick={{ fontSize: 9, fill: 'var(--stone-400)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="labor" name="Mano de obra" stackId="a" fill="#F59E0B" />
                <Bar dataKey="parts" name="Repuestos" stackId="a" fill="#F97316" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="card-title"> Distribución de Costos</div>
          {pieDist.length === 0 ? (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--stone-300)', fontSize: 13 }}>Sin datos</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie data={pieDist} cx="50%" cy="50%" outerRadius={80} dataKey="value" stroke="none">
                    {pieDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => [`$${(v / 1_000_000).toFixed(2)}M`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pieDist.map(s => (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                      <span style={{ fontSize: 12, color: 'var(--stone-600)' }}>{s.name}</span>
                    </div>
                    <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14 }}>${(s.value / 1_000_000).toFixed(2)}M</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tabla por equipo */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <div className="card-title" style={{ marginBottom: 0 }}> Costo por Equipo · Año en curso</div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead>
            <tr><th>Equipo</th><th>Marca / Modelo</th><th>Horómetro</th><th>Precio Compra</th><th>Costo/Hora Est.</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {(equipment as any[]).length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--stone-400)' }}>Sin equipos registrados</td></tr>
            ) : (equipment as any[]).map((equip: any) => (
              <tr key={equip.id}>
                <td>
                  <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, textTransform: 'uppercase' }}>{equip.internal_code}</div>
                  <div style={{ fontSize: 11, color: 'var(--stone-500)' }}>{equip.name.substring(0, 25)}</div>
                </td>
                <td style={{ fontSize: 12, color: 'var(--stone-600)' }}>{[equip.brand, equip.model].filter(Boolean).join(' ')}</td>
                <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14 }}>{equip.hour_meter?.toLocaleString('es-CO')}h</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
                  {equip.purchase_price ? `$${(equip.purchase_price / 1_000_000).toFixed(0)}M` : '—'}
                </td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
                  {equip.cost_per_hour ? `$${equip.cost_per_hour.toLocaleString('es-CO')}/h` : '—'}
                </td>
                <td>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 7, height: 7, borderRadius: '50%', background: equip.status === 'disponible' ? '#10B981' : equip.status === 'en_operacion' ? '#F59E0B' : equip.status === 'averiado' ? '#EF4444' : '#3B82F6' }} />
                    <span style={{ fontSize: 11.5 }}>{equip.status?.replace('_', ' ')}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </div>
  );
}
