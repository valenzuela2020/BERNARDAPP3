'use client';
// src/app/dashboard/telemetria/page.tsx
// ─────────────────────────────────────────────────────────────
//  Telemetría GPS en tiempo real · Mapbox GL JS
//  Actualiza posiciones cada 15 segundos via Supabase Realtime
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFleetMap, updateEquipmentLocation } from '@/lib/queries';
import { createClient } from '@/lib/supabase/client';
import Script from 'next/script';

const STATUS_COLORS: Record<string, string> = {
  disponible: '#10B981', en_operacion: '#F59E0B',
  en_mantenimiento: '#3B82F6', averiado: '#EF4444',
  en_transporte: '#8B5CF6', dado_de_baja: '#A8A29E',
};

const STATUS_ICONS: Record<string, string> = {
  disponible: '●', en_operacion: '▶', en_mantenimiento: '',
  averiado: '', en_transporte: '→', dado_de_baja: '',
};

const CAT_ICONS: Record<string, string> = {
  excavadora: '', volqueta: '', motoniveladora: '',
  vibrocompactador: '', bulldozer: '', grua: '',
  cargador: '', retroexcavadora: '', compactadora: '',
};

export default function TelemetriaPage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const [mapReady, setMapReady] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [mapStyle, setMapStyle] = useState<'streets' | 'satellite'>('streets');

  const { data: fleet = [], refetch } = useQuery({
    queryKey: ['fleet-map'],
    queryFn: getFleetMap,
    refetchInterval: 15_000,
  });

  // Inicializar mapa cuando Mapbox carga
  const initMap = useCallback(() => {
    if (!mapRef.current || mapInstance.current) return;
    const mapboxgl = (window as any).mapboxgl;
    if (!mapboxgl) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

    const map = new mapboxgl.Map({
      container: mapRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-75.28, 2.93], // Neiva, Huila
      zoom: 10,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right');
    map.addControl(new mapboxgl.FullscreenControl(), 'bottom-right');

    map.on('load', () => {
      setMapReady(true);
    });

    mapInstance.current = map;
  }, []);

  // Actualizar marcadores cuando cambia la flota
  useEffect(() => {
    if (!mapReady || !fleet.length) return;
    const mapboxgl = (window as any).mapboxgl;
    const map = mapInstance.current;

    (fleet as any[]).forEach((equip: any) => {
      if (!equip.latitude || !equip.longitude) return;

      const color = STATUS_COLORS[equip.status] || '#A8A29E';
      const isMoving = equip.status === 'en_operacion' || equip.status === 'en_transporte';

      // Crear elemento custom del marcador
      const el = document.createElement('div');
      el.style.cssText = `
        width: 36px; height: 36px; border-radius: 50%;
        background: ${color}; border: 3px solid white;
        display: flex; align-items: center; justify-content: center;
        font-size: 14px; cursor: pointer; position: relative;
        box-shadow: 0 2px 10px rgba(0,0,0,0.4);
        transition: transform 0.2s;
      `;
      el.textContent = CAT_ICONS[equip.category] || '';
      el.title = `${equip.internal_code} · ${equip.name}`;

      if (isMoving) {
        // Anillo de pulso para equipos en movimiento
        const pulse = document.createElement('div');
        pulse.style.cssText = `
          position: absolute; inset: -6px; border-radius: 50%;
          border: 2px solid ${color}; opacity: 0.6;
          animation: pulse-map 2s infinite;
        `;
        el.appendChild(pulse);
      }

      el.addEventListener('mouseenter', () => { el.style.transform = 'scale(1.2)'; setSelected(equip); });

      if (markersRef.current[equip.id]) {
        // Actualizar posición
        markersRef.current[equip.id].setLngLat([equip.longitude, equip.latitude]);
      } else {
        // Crear nuevo marcador
        const popup = new mapboxgl.Popup({ offset: 20, closeButton: false, maxWidth: '280px' }).setHTML(`
          <div style="font-family:'Barlow Condensed',sans-serif; padding: 4px;">
            <div style="font-size:9px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#78716C;margin-bottom:4px;">${equip.internal_code} · ${equip.category}</div>
            <div style="font-size:16px;font-weight:900;text-transform:uppercase;margin-bottom:4px;">${equip.name}</div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
              <span style="width:8px;height:8px;border-radius:50%;background:${color};display:inline-block;"></span>
              <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:${color};">${equip.status?.replace('_',' ')}</span>
            </div>
            <div style="font-size:12px;color:#78716C;">
               ${equip.hour_meter?.toLocaleString('es-CO')} h acumuladas
            </div>
            ${equip.current_location ? `<div style="font-size:12px;color:#78716C;margin-top:2px;"> ${equip.current_location}</div>` : ''}
          </div>
        `);

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([equip.longitude, equip.latitude])
          .setPopup(popup)
          .addTo(map);

        markersRef.current[equip.id] = marker;
      }
    });
  }, [mapReady, fleet]);

  // Suscripción Realtime de Supabase para actualizaciones de posición
  useEffect(() => {
    const sb = createClient();
    const channel = sb
      .channel('equipment-locations')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'equipment', filter: 'is_active=eq.true' },
        (payload: any) => {
          const updated = payload.new;
          if (updated.latitude && updated.longitude && markersRef.current[updated.id]) {
            markersRef.current[updated.id].setLngLat([updated.longitude, updated.latitude]);
          }
          refetch();
        }
      )
      .subscribe();

    return () => { sb.removeChannel(channel); };
  }, [refetch]);

  // Cambiar estilo del mapa
  useEffect(() => {
    if (!mapInstance.current || !mapReady) return;
    const style = mapStyle === 'satellite'
      ? 'mapbox://styles/mapbox/satellite-streets-v12'
      : 'mapbox://styles/mapbox/dark-v11';
    mapInstance.current.setStyle(style);
  }, [mapStyle, mapReady]);

  const flyTo = (equip: any) => {
    if (!mapInstance.current || !equip.latitude) return;
    mapInstance.current.flyTo({ center: [equip.longitude, equip.latitude], zoom: 14, speed: 1.4 });
    setSelected(equip);
    markersRef.current[equip.id]?.togglePopup();
  };

  const onlineCount = (fleet as any[]).filter((e: any) => e.status === 'en_operacion').length;

  return (
    <>
      {/* Cargar Mapbox GL JS */}
      <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet" />
      <Script
        src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"
        onLoad={initMap}
        strategy="afterInteractive"
      />
      <style>{`
        @keyframes pulse-map { 0%,100%{transform:scale(1);opacity:0.6} 50%{transform:scale(1.5);opacity:0} }
      `}</style>

      {/* KPIs */}
      <div className='grid-kpi' style={{ marginBottom: 14 }}>
        <div className="kpi-card kpi-amber"><div className="kpi-label">Equipos con GPS</div><div className="kpi-value">{fleet.length}</div><div className="kpi-sub">Con coordenadas activas</div></div>
        <div className="kpi-card kpi-green"><div className="kpi-label">En Operación</div><div className="kpi-value" style={{ color: '#10B981' }}>{onlineCount}</div><div className="kpi-sub">Trabajando ahora</div></div>
        <div className="kpi-card kpi-orange"><div className="kpi-label">Averiados</div><div className="kpi-value" style={{ color: '#EF4444' }}>{(fleet as any[]).filter((e: any) => e.status === 'averiado').length}</div><div className="kpi-sub">Requieren atención</div></div>
        <div className="kpi-card kpi-blue"><div className="kpi-label">Actualización</div><div className="kpi-value" style={{ fontSize: 24 }}>Vivo</div><div className="kpi-sub">Supabase Realtime</div></div>
      </div>

      {/* Map + Panel */}
      <div className='grid-telemetria' style={{ height: 'calc(100vh - 280px)', minHeight: 320, background: 'white', border: '1px solid var(--border)', overflow: 'hidden' }}>

        {/* Map area */}
        <div style={{ position: 'relative' }}>
          <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

          {!mapReady && (
            <div style={{ position: 'absolute', inset: 0, background: 'var(--stone-900)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <div style={{ fontSize: 36 }}></div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 2 }}>Cargando mapa...</div>
              <div style={{ fontSize: 12, color: 'var(--stone-600)', textAlign: 'center', maxWidth: 260 }}>
                Configura NEXT_PUBLIC_MAPBOX_TOKEN en .env.local para ver el mapa GPS en tiempo real.
              </div>
            </div>
          )}

          {/* Map controls */}
          <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
            <button onClick={() => setMapStyle(mapStyle === 'streets' ? 'satellite' : 'streets')}
              className="btn btn-secondary btn-sm" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)', background: 'white' }}>
              {mapStyle === 'streets' ? ' Satélite' : ' Mapa'}
            </button>
            <button onClick={() => {
              if (!mapInstance.current) return;
              mapInstance.current.flyTo({ center: [-75.28, 2.93], zoom: 10, speed: 1.2 });
            }} className="btn btn-secondary btn-sm" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)', background: 'white' }}>
              ⊙ Centrar
            </button>
          </div>

          {/* Selected equip info bubble */}
          {selected && (
            <div style={{ position: 'absolute', bottom: 16, left: 16, background: 'var(--stone-900)', padding: '12px 16px', maxWidth: 300, boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }}>
              <button onClick={() => setSelected(null)} style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', color: 'var(--stone-500)', cursor: 'pointer', fontSize: 14 }}>×</button>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--stone-500)', marginBottom: 2 }}>{selected.internal_code}</div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 16, color: 'white', textTransform: 'uppercase', marginBottom: 4 }}>{selected.name}</div>
              <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--stone-400)' }}>
                <span> {selected.hour_meter?.toLocaleString('es-CO')}h</span>
                {selected.current_location && <span> {selected.current_location}</span>}
              </div>
            </div>
          )}
        </div>

        {/* Right panel */}
        <div style={{ borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--stone-50)' }}>
          <div style={{ padding: '14px 16px', background: 'var(--stone-900)', color: 'white', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1.5 }}>
             Flota Activa
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {(fleet as any[]).map((equip: any) => {
              const color = STATUS_COLORS[equip.status] || 'var(--stone-400)';
              const hasGPS = !!equip.latitude;
              return (
                <div key={equip.id}
                  style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', cursor: hasGPS ? 'pointer' : 'default', background: selected?.id === equip.id ? 'var(--amber-50)' : 'white', borderLeft: `3px solid ${selected?.id === equip.id ? 'var(--amber-500)' : 'transparent'}`, transition: 'background 0.1s' }}
                  onClick={() => hasGPS && flyTo(equip)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {CAT_ICONS[equip.category] || ''} {equip.internal_code}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--stone-500)', marginTop: 1 }}>{equip.name}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: color + '18', border: `1px solid ${color}44`, padding: '2px 7px', borderRadius: 2 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
                      <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 9, color, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {equip.status?.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 11, color: 'var(--stone-400)' }}>
                    <span> {equip.hour_meter?.toLocaleString('es-CO')}h</span>
                    {equip.current_location && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}> {equip.current_location}</span>}
                  </div>
                  {!hasGPS && <div style={{ fontSize: 10, color: 'var(--stone-300)', marginTop: 4, fontFamily: 'var(--font-barlow-condensed)', letterSpacing: 0.5 }}>Sin coordenadas GPS</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
