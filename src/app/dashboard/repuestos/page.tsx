'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getSpareParts, createSparePart, updateSparePartStock } from '@/lib/queries';
import { IconParts, IconPlus, IconSearch, IconClose, IconAlert } from '@/components/Icons';

const partSchema = z.object({
  code:       z.string().min(1, 'Código requerido'),
  name:       z.string().min(2, 'Nombre requerido'),
  brand:      z.string().optional(),
  part_number:z.string().optional(),
  category:   z.string().optional(),
  unit:       z.string().default('unidad'),
  stock_qty:  z.number().min(0),
  min_stock:  z.number().min(0).default(0),
  unit_cost:  z.number().min(0).optional(),
  location:   z.string().optional(),
  supplier:   z.string().optional(),
  notes:      z.string().optional(),
});
type PartForm = z.infer<typeof partSchema>;

const CATEGORIES = [
  { v:'filtros',      l:'Filtros' },
  { v:'aceites',      l:'Aceites y Lubricantes' },
  { v:'correas',      l:'Correas y Cadenas' },
  { v:'frenos',       l:'Frenos' },
  { v:'electrico',    l:'Eléctrico' },
  { v:'hidraulico',   l:'Hidráulico' },
  { v:'neumatico',    l:'Neumático' },
  { v:'rodamientos',  l:'Rodamientos' },
  { v:'estructura',   l:'Estructura' },
  { v:'otro',         l:'Otro' },
];

export default function RepuestosPage() {
  const qc = useQueryClient();
  const [search, setSearch]   = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStock, setEditingStock] = useState<{ id:string; qty:number } | null>(null);

  const { data: parts = [], isLoading, isError } = useQuery({
    queryKey: ['spare-parts', search],
    queryFn:  () => getSpareParts(search || undefined),
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PartForm>({
    resolver: zodResolver(partSchema),
    defaultValues: { stock_qty: 0, min_stock: 0, unit: 'unidad' },
  });

  const createMut = useMutation({
    mutationFn: createSparePart,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['spare-parts'] });
      toast.success('Repuesto creado');
      setShowModal(false); reset();
    },
    onError: (e:any) => toast.error(e.message),
  });

  const stockMut = useMutation({
    mutationFn: ({ id, qty }: { id:string; qty:number }) => updateSparePartStock(id, qty),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spare-parts'] }); toast.success('Stock actualizado'); setEditingStock(null); },
    onError: (e:any) => toast.error(e.message),
  });

  const lowStock = (parts as any[]).filter((p:any) => p.stock_qty <= p.min_stock && p.min_stock > 0);
  const totalValue = (parts as any[]).reduce((a:number, p:any) => a + (p.stock_qty * (p.unit_cost||0)), 0);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* KPIs */}
      <div className='grid-kpi'>
        <div className="kpi-card kpi-amber"><div className="kpi-label">Ítems en inventario</div><div className="kpi-value">{parts.length}</div></div>
        <div className="kpi-card kpi-red"><div className="kpi-label">Stock bajo</div><div className="kpi-value">{lowStock.length}</div><div className="kpi-sub">Por reponer</div></div>
        <div className="kpi-card kpi-green"><div className="kpi-label">Valor en inventario</div><div className="kpi-value" style={{ fontSize:22 }}>${(totalValue/1_000_000).toFixed(1)}M</div><div className="kpi-sub">COP estimado</div></div>
        <div className="kpi-card kpi-blue"><div className="kpi-label">Categorías</div><div className="kpi-value">{new Set((parts as any[]).map((p:any)=>p.category)).size}</div></div>
      </div>

      {/* Alertas de stock bajo */}
      {lowStock.length > 0 && (
        <div style={{ background:'#FEF3C7', border:'1px solid #F59E0B', padding:'10px 16px', display:'flex', alignItems:'center', gap:10 }}>
          <IconAlert size={16} color="#D97706" />
          <span style={{ fontSize:13, color:'#92400E' }}>
            <strong>{lowStock.length} repuesto{lowStock.length>1?'s':''}</strong> con stock bajo o agotado: {lowStock.map((p:any)=>p.name).join(', ')}
          </span>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
        <div style={{ position:'relative', flex:1, maxWidth:340 }}>
          <IconSearch size={14} color="var(--stone-400)" style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)' }} />
          <input
            className="form-input"
            placeholder="Buscar por nombre, código o referencia..."
            style={{ paddingLeft:32 }}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ marginLeft:'auto' }}>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <IconPlus size={14} /> Nuevo Repuesto
          </button>
        </div>
      </div>

      {/* Tabla */}
      {isLoading ? (
        <div style={{ textAlign:'center', padding:40, color:'var(--stone-400)', fontFamily:'var(--font-barlow-condensed)', textTransform:'uppercase', letterSpacing:2 }}>Cargando inventario...</div>
      ) : isError ? (
        <div style={{ textAlign:'center', padding:40, color:'#EF4444', fontSize:13 }}>Error al cargar repuestos. Verifica la conexión.</div>
      ) : parts.length === 0 ? (
        <div style={{ textAlign:'center', padding:60, background:'white', border:'1px solid var(--border)' }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom:12 }}><IconParts size={36} color="var(--stone-300)" /></div>
          <div style={{ fontFamily:'var(--font-barlow-condensed)', fontWeight:800, fontSize:18, textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>Sin repuestos registrados</div>
          <div style={{ color:'var(--stone-400)', fontSize:13, marginBottom:16 }}>Registra filtros, aceites, correas y demás repuestos para controlar tu inventario.</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Agregar primer repuesto</button>
        </div>
      ) : (
        <div className="tbl-wrap" style={{ border:"none" }}><table className="tbl">
          <thead>
            <tr>
              <th>Código</th><th>Nombre</th><th>Categoría</th>
              <th>Referencia</th><th>Stock</th><th>Mín.</th>
              <th>Costo Unit.</th><th>Valor total</th><th>Ubicación</th><th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {(parts as any[]).map((p:any) => {
              const low = p.min_stock > 0 && p.stock_qty <= p.min_stock;
              return (
                <tr key={p.id} style={{ background: low ? '#FEF9EC' : undefined }}>
                  <td><span className="tbl-code">{p.code}</span></td>
                  <td style={{ fontWeight:600, fontSize:13 }}>{p.name}{p.brand && <span style={{ fontSize:11, color:'var(--stone-400)', marginLeft:6 }}>{p.brand}</span>}</td>
                  <td><span className="badge badge-gray">{p.category || 'otro'}</span></td>
                  <td style={{ fontFamily:'var(--font-mono)', fontSize:11 }}>{p.part_number || '—'}</td>
                  <td>
                    {editingStock?.id === p.id ? (
                      <div style={{ display:'flex', gap:4 }}>
                        <input type="number" className="form-input" style={{ width:70, padding:'3px 6px', fontSize:12 }}
                          value={editingStock!.qty} onChange={e => setEditingStock({ id:p.id, qty:Number(e.target.value) })} />
                        <button className="btn btn-primary btn-sm" style={{ padding:'2px 8px', fontSize:11 }}
                          onClick={() => stockMut.mutate({ id:p.id, qty:editingStock!.qty })}>OK</button>
                        <button className="btn btn-secondary btn-sm" style={{ padding:'2px 6px' }}
                          onClick={() => setEditingStock(null)}><IconClose size={10}/></button>
                      </div>
                    ) : (
                      <span style={{ fontFamily:'var(--font-barlow-condensed)', fontWeight:800, fontSize:16, color: low ? '#EF4444' : 'var(--stone-900)', cursor:'pointer' }}
                        onClick={() => setEditingStock({ id:p.id, qty:p.stock_qty })} title="Clic para editar stock">
                        {p.stock_qty} {p.unit}
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize:12, color:'var(--stone-500)' }}>{p.min_stock} {p.unit}</td>
                  <td style={{ fontFamily:'var(--font-mono)', fontSize:12 }}>{p.unit_cost ? `$${p.unit_cost.toLocaleString('es-CO')}` : '—'}</td>
                  <td style={{ fontFamily:'var(--font-barlow-condensed)', fontWeight:700, fontSize:13 }}>
                    {p.unit_cost ? `$${(p.stock_qty * p.unit_cost).toLocaleString('es-CO')}` : '—'}
                  </td>
                  <td style={{ fontSize:12 }}>{p.location || '—'}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" style={{ fontSize:11 }}
                      onClick={() => setEditingStock({ id:p.id, qty:p.stock_qty })}>
                      Ajustar stock
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>)}

      {/* Modal nuevo repuesto */}
      {showModal && (
        <div className='modal-overlay'>
          <div className='modal-box animate-fadeIn'>
            <div style={{ padding:'16px 20px', background:'var(--stone-900)', display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'3px solid var(--amber-500)' }}>
              <span style={{ fontFamily:'var(--font-barlow-condensed)', fontWeight:900, fontSize:16, color:'white', textTransform:'uppercase', letterSpacing:1 }}>
                Nuevo Repuesto
              </span>
              <button onClick={() => { setShowModal(false); reset(); }} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--stone-400)', display:'flex' }}><IconClose size={16}/></button>
            </div>
            <form onSubmit={handleSubmit(d => createMut.mutate(d as any))}>
              <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:12 }}>
                <div className='grid-form-2'>
                  <div><label className="form-label">Código *</label>
                    <input {...register('code')} className="form-input" placeholder="FLT-001" />
                    {errors.code && <div className="form-error">{errors.code.message}</div>}</div>
                  <div><label className="form-label">Nombre *</label>
                    <input {...register('name')} className="form-input" placeholder="Filtro de aceite..." />
                    {errors.name && <div className="form-error">{errors.name.message}</div>}</div>
                </div>
                <div className='grid-form-3'>
                  <div><label className="form-label">Marca</label>
                    <input {...register('brand')} className="form-input" placeholder="Fleetguard..." /></div>
                  <div><label className="form-label">Referencia / Part#</label>
                    <input {...register('part_number')} className="form-input" /></div>
                  <div><label className="form-label">Categoría</label>
                    <select {...register('category')} className="form-select">
                      {CATEGORIES.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}
                    </select></div>
                </div>
                <div className='grid-form-4'>
                  <div><label className="form-label">Stock inicial</label>
                    <input {...register('stock_qty', { valueAsNumber:true })} type="number" className="form-input" /></div>
                  <div><label className="form-label">Stock mínimo</label>
                    <input {...register('min_stock', { valueAsNumber:true })} type="number" className="form-input" /></div>
                  <div><label className="form-label">Unidad</label>
                    <select {...register('unit')} className="form-select">
                      {['unidad','par','juego','litro','metro','kg','caja'].map(u => <option key={u} value={u}>{u}</option>)}
                    </select></div>
                  <div><label className="form-label">Costo unitario ($)</label>
                    <input {...register('unit_cost', { valueAsNumber:true })} type="number" className="form-input" /></div>
                </div>
                <div className='grid-form-2'>
                  <div><label className="form-label">Ubicación en bodega</label>
                    <input {...register('location')} className="form-input" placeholder="Estante A-3..." /></div>
                  <div><label className="form-label">Proveedor</label>
                    <input {...register('supplier')} className="form-input" /></div>
                </div>
                <div><label className="form-label">Notas</label>
                  <textarea {...register('notes')} className="form-textarea" style={{ minHeight:50 }} /></div>
              </div>
              <div style={{ padding:'12px 20px', display:'flex', gap:8, justifyContent:'flex-end', borderTop:'1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting || createMut.isPending}>
                  {createMut.isPending ? 'Guardando...' : 'Crear Repuesto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
