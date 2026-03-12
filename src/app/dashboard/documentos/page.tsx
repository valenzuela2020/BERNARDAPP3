'use client';
import { IconDocuments, IconUpload, IconDownload, IconAlert, IconCheck } from '@/components/Icons';
// src/app/dashboard/documentos/page.tsx
import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getDocuments, getEquipmentList, uploadDocument } from '@/lib/queries';

const DOC_TYPES = [
  { value: 'soat', label: 'SOAT', icon: '', expira: true },
  { value: 'seguro', label: 'Seguro', icon: '', expira: true },
  { value: 'tecnicomecanica', label: 'Técnico-mecánica', icon: '', expira: true },
  { value: 'permiso_operacion', label: 'Permiso Operación', icon: '', expira: true },
  { value: 'manual_operacion', label: 'Manual Operación', icon: '', expira: false },
  { value: 'manual_mantenimiento', label: 'Manual Mantenimiento', icon: '', expira: false },
  { value: 'ficha_tecnica', label: 'Ficha Técnica', icon: '', expira: false },
  { value: 'certificado', label: 'Certificado', icon: '', expira: true },
  { value: 'factura_compra', label: 'Factura de Compra', icon: '', expira: false },
  { value: 'otro', label: 'Otro', icon: '', expira: false },
];

const STATUS_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  ok:        { label: 'Vigente',    color: '#10B981', icon: '' },
  por_vencer:{ label: 'Por Vencer', color: '#F59E0B', icon: '' },
  vencido:   { label: 'Vencido',    color: '#EF4444', icon: '' },
};

export default function DocumentosPage() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [docFilter, setDocFilter] = useState('todos');
  const [equipFilter, setEquipFilter] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ equipment_id: '', doc_type: 'soat', name: '', expiry_date: '', issue_date: '' });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['documents', equipFilter],
    queryFn: () => getDocuments({ equipment_id: equipFilter === 'todos' ? undefined : equipFilter }),
  });

  const { data: equipment = [] } = useQuery({
    queryKey: ['equipment', 'todos', ''],
    queryFn: () => getEquipmentList(),
  });

  const filtered = (docs as any[]).filter(doc => {
    if (docFilter === 'todos') return true;
    if (docFilter === 'por_vencer') return doc.doc_status === 'por_vencer';
    if (docFilter === 'vencido') return doc.doc_status === 'vencido';
    return doc.doc_type === docFilter;
  });

  const vencidos = (docs as any[]).filter(d => d.doc_status === 'vencido').length;
  const porVencer = (docs as any[]).filter(d => d.doc_status === 'por_vencer').length;

  const handleUpload = async () => {
    if (!selectedFile || !form.equipment_id || !form.doc_type || !form.name) {
      toast.error('Completa todos los campos obligatorios y selecciona un archivo.');
      return;
    }
    setUploading(true);
    try {
      await uploadDocument(form.equipment_id, selectedFile, {
        doc_type: form.doc_type,
        name: form.name,
        expiry_date: form.expiry_date || undefined,
        issue_date: form.issue_date || undefined,
      });
      qc.invalidateQueries({ queryKey: ['documents'] });
      setShowModal(false);
      setSelectedFile(null);
      setForm({ equipment_id: '', doc_type: 'soat', name: '', expiry_date: '', issue_date: '' });
      toast.success('Documento subido exitosamente');
    } catch (e: any) {
      toast.error(e.message || 'Error al subir documento. Verifica que el Storage bucket "bernardapp-docs" exista en Supabase.');
    } finally {
      setUploading(false);
    }
  };

  const docType = DOC_TYPES.find(d => d.value === form.doc_type);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Alertas de vencimiento */}
      {(vencidos > 0 || porVencer > 0) && (
        <div style={{ display: 'flex', gap: 10 }}>
          {vencidos > 0 && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderLeft: '4px solid #EF4444', padding: '10px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 18 }}></span>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 13, color: '#991B1B', textTransform: 'uppercase' }}>{vencidos} documento{vencidos > 1 ? 's' : ''} vencido{vencidos > 1 ? 's' : ''}</div>
                <div style={{ fontSize: 12, color: '#B91C1C' }}>Requieren renovación inmediata</div>
              </div>
              <button className="btn btn-sm" style={{ background: '#EF4444', color: 'white', marginLeft: 10 }} onClick={() => setDocFilter('vencido')}>Ver</button>
            </div>
          )}
          {porVencer > 0 && (
            <div style={{ background: '#FFFBEB', border: '1px solid var(--amber-200)', borderLeft: '4px solid var(--amber-500)', padding: '10px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 18 }}></span>
              <div>
                <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 13, color: '#B45309', textTransform: 'uppercase' }}>{porVencer} próximo{porVencer > 1 ? 's' : ''} a vencer</div>
                <div style={{ fontSize: 12, color: '#92400E' }}>Vencen en menos de 30 días</div>
              </div>
              <button className="btn btn-sm" style={{ background: 'var(--amber-500)', color: 'var(--stone-900)', marginLeft: 10 }} onClick={() => setDocFilter('por_vencer')}>Ver</button>
            </div>
          )}
        </div>
      )}

      {/* Filtros */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <select className="form-select" style={{ maxWidth: 240, fontSize: 13 }} value={equipFilter} onChange={e => setEquipFilter(e.target.value)}>
          <option value="todos">Todos los equipos</option>
          {(equipment as any[]).map((e: any) => (
            <option key={e.id} value={e.id}>{e.internal_code} · {e.name}</option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {[{ v: 'todos', l: 'Todos' }, { v: 'vencido', l: ' Vencidos' }, { v: 'por_vencer', l: ' Por vencer' }, ...DOC_TYPES.slice(0, 5).map(d => ({ v: d.value, l: `${d.icon} ${d.label}` }))].map(f => (
            <button key={f.v} className={`btn btn-sm ${docFilter === f.v ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setDocFilter(f.v)}>
              {f.l}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginLeft: 'auto' }}>
          + Subir Documento
        </button>
      </div>

      {/* Documentos grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--stone-400)', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 50, background: 'white', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}></div>
          <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 18, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Sin documentos</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Subir primer documento</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {filtered.map((doc: any) => {
            const st = STATUS_LABELS[doc.doc_status] || STATUS_LABELS.ok;
            const docT = DOC_TYPES.find(d => d.value === doc.doc_type);
            return (
              <div key={doc.id} style={{ background: 'white', border: `1px solid ${doc.doc_status === 'vencido' ? '#FECACA' : doc.doc_status === 'por_vencer' ? 'var(--amber-200)' : 'var(--border)'}`, padding: 0, overflow: 'hidden' }}>
                <div style={{ height: 4, background: doc.doc_status === 'vencido' ? '#EF4444' : doc.doc_status === 'por_vencer' ? '#F59E0B' : '#10B981' }} />
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                    <span style={{ fontSize: 28 }}>{docT?.icon || ''}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.3, lineHeight: 1.3, marginBottom: 2 }}>{doc.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--stone-500)' }}>{docT?.label || doc.doc_type}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: st.color, whiteSpace: 'nowrap' }}>{st.icon} {st.label}</span>
                  </div>

                  {doc.equipment && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, padding: '5px 8px', background: 'var(--stone-50)', border: '1px solid var(--stone-100)' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-500)' }}>{doc.equipment?.internal_code}</span>
                      <span style={{ fontSize: 11.5, color: 'var(--stone-600)' }}>{doc.equipment?.name?.substring(0, 25)}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
                    {doc.issue_date && (
                      <div>
                        <div style={{ fontSize: 9.5, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Emisión</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{doc.issue_date}</div>
                      </div>
                    )}
                    {doc.expiry_date && (
                      <div>
                        <div style={{ fontSize: 9.5, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Vencimiento</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: st.color }}>{doc.expiry_date}</div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}> Ver</a>
                    <a href={doc.file_url} download className="btn btn-ghost btn-sm">⬇</a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL SUBIR DOCUMENTO */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 500 }} className="animate-fadeIn">
            <div style={{ padding: '18px 20px', background: 'var(--stone-900)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--amber-500)' }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 17, color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}>
                 Subir Documento
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--stone-400)', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">Equipo *</label>
                <select className="form-select" value={form.equipment_id} onChange={e => setForm(p => ({ ...p, equipment_id: e.target.value }))}>
                  <option value="">— Seleccionar equipo —</option>
                  {(equipment as any[]).map((e: any) => (
                    <option key={e.id} value={e.id}>{e.internal_code} · {e.name}</option>
                  ))}
                </select>
              </div>
              <div className='grid-form-2'>
                <div>
                  <label className="form-label">Tipo de Documento *</label>
                  <select className="form-select" value={form.doc_type} onChange={e => setForm(p => ({ ...p, doc_type: e.target.value }))}>
                    {DOC_TYPES.map(d => <option key={d.value} value={d.value}>{d.icon} {d.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Nombre del Documento *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder={`Ej: SOAT 2025-2026`} />
                </div>
              </div>
              {docType?.expira && (
                <div className='grid-form-2'>
                  <div>
                    <label className="form-label">Fecha de Emisión</label>
                    <input type="date" className="form-input" value={form.issue_date} onChange={e => setForm(p => ({ ...p, issue_date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="form-label">Fecha de Vencimiento</label>
                    <input type="date" className="form-input" value={form.expiry_date} onChange={e => setForm(p => ({ ...p, expiry_date: e.target.value }))} />
                  </div>
                </div>
              )}
              <div>
                <label className="form-label">Archivo (PDF, imágenes) *</label>
                <div style={{ border: '2px dashed var(--border)', padding: 20, textAlign: 'center', cursor: 'pointer', background: 'var(--stone-50)' }} onClick={() => fileInputRef.current?.click()}>
                  {selectedFile ? (
                    <div>
                      <div style={{ fontSize: 20, marginBottom: 4 }}></div>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13 }}>{selectedFile.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--stone-400)', marginTop: 2 }}>{(selectedFile.size / 1024).toFixed(0)} KB</div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 28, marginBottom: 6 }}>⬆</div>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13, color: 'var(--stone-600)' }}>Haz clic para seleccionar</div>
                      <div style={{ fontSize: 11.5, color: 'var(--stone-400)', marginTop: 2 }}>PDF, JPG, PNG · Máx. 10 MB</div>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button className="btn btn-primary" onClick={handleUpload} disabled={uploading}>
                  {uploading ? ' Subiendo...' : '⬆ Subir Documento'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
