'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getCurrentProfile, getDashboardAlerts, signOut } from '@/lib/queries';
import {
  IconBrandHex, IconDashboard, IconEquipment, IconWorkOrders,
  IconMaintenance, IconProjects, IconParts, IconFinance,
  IconDocuments, IconTelemetry, IconAnalytics, IconReports,
  IconAlerts, IconMenu, IconLogout, IconClose, IconStatusDot,
} from '@/components/Icons';

const NAV = [
  { group: 'Principal', items: [
    { href: '/dashboard',               Icon: IconDashboard,   label: 'Dashboard' },
    { href: '/dashboard/equipos',       Icon: IconEquipment,   label: 'Equipos' },
    { href: '/dashboard/ordenes',       Icon: IconWorkOrders,  label: 'Órdenes de Trabajo' },
    { href: '/dashboard/mantenimiento', Icon: IconMaintenance, label: 'Mantenimiento' },
    { href: '/dashboard/proyectos',     Icon: IconProjects,    label: 'Proyectos' },
  ]},
  { group: 'Gestión', items: [
    { href: '/dashboard/repuestos',  Icon: IconParts,     label: 'Repuestos' },
    { href: '/dashboard/finanzas',   Icon: IconFinance,   label: 'Finanzas' },
    { href: '/dashboard/documentos', Icon: IconDocuments, label: 'Documentos' },
  ]},
  { group: 'Inteligencia', items: [
    { href: '/dashboard/telemetria', Icon: IconTelemetry, label: 'Telemetría GPS' },
    { href: '/dashboard/analytics',  Icon: IconAnalytics, label: 'Analytics BI' },
    { href: '/dashboard/reportes',   Icon: IconReports,   label: 'Reportes' },
  ]},
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard', '/dashboard/equipos': 'Equipos',
  '/dashboard/ordenes': 'Órdenes de Trabajo', '/dashboard/mantenimiento': 'Mantenimiento',
  '/dashboard/proyectos': 'Proyectos', '/dashboard/repuestos': 'Repuestos',
  '/dashboard/finanzas': 'Finanzas', '/dashboard/documentos': 'Documentos',
  '/dashboard/telemetria': 'Telemetría GPS', '/dashboard/analytics': 'Analytics BI',
  '/dashboard/reportes': 'Reportes',
};

const SEV: Record<string, string> = { critical: '#EF4444', error: '#EF4444', warning: '#F59E0B', info: '#3B82F6' };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const [open, setOpen]         = useState(true);
  const [mobileOpen, setMobile] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [notif, setNotif]       = useState(false);

  const checkMobile = useCallback(() => {
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    if (!mobile) setMobile(false);
  }, []);

  useEffect(() => {
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [checkMobile]);

  useEffect(() => { setMobile(false); setNotif(false); }, [pathname]);

  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: getCurrentProfile });
  const { data: alerts = [] } = useQuery({
    queryKey: ['alerts'], queryFn: () => getDashboardAlerts(6), refetchInterval: 60_000,
  });

  const unread = (alerts as any[]).filter((a: any) => !a.is_read).length;
  const prof   = profile as any;

  const handleToggle = () => isMobile ? setMobile(o => !o) : setOpen(o => !o);

  const SidebarInner = () => (
    <>
      <div style={{ height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <IconBrandHex size={28} />
        {(open || isMobile) && (
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 17, color: 'white', letterSpacing: 1.5, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
            Bernard<span style={{ color: 'var(--amber-400)' }}>app</span>
          </span>
        )}
        {isMobile && (
          <button onClick={() => setMobile(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', display: 'flex', padding: 4 }}>
            <IconClose size={16} />
          </button>
        )}
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '8px 0' }}>
        {NAV.map(({ group, items }) => (
          <div key={group}>
            {(open || isMobile) && (
              <div style={{ padding: '14px 14px 4px', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 9, color: 'rgba(255,255,255,0.22)', textTransform: 'uppercase', letterSpacing: 2 }}>
                {group}
              </div>
            )}
            {!open && !isMobile && <div style={{ height: 10 }} />}
            {items.map(({ href, Icon, label }) => {
              const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href);
              return (
                <Link key={href} href={href} title={(!open && !isMobile) ? label : undefined} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: (open || isMobile) ? '9px 14px' : '9px 0',
                  justifyContent: (open || isMobile) ? 'flex-start' : 'center',
                  color: active ? 'var(--amber-400)' : 'rgba(255,255,255,0.42)',
                  background: active ? 'rgba(245,158,11,0.09)' : 'transparent',
                  borderLeft: active ? '2px solid var(--amber-400)' : '2px solid transparent',
                  textDecoration: 'none', fontSize: 12.5,
                  fontFamily: 'var(--font-barlow-condensed)', fontWeight: active ? 700 : 500,
                  textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap',
                }}>
                  <Icon size={16} color="currentColor" />
                  {(open || isMobile) && <span>{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '10px 12px', flexShrink: 0 }}>
        {(open || isMobile) ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 28, height: 28, background: 'var(--amber-500)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 13, color: 'var(--stone-900)', flexShrink: 0 }}>
              {prof?.full_name?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, color: 'white', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {prof?.full_name ?? 'Usuario'}
              </div>
              <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.28)', textTransform: 'uppercase', letterSpacing: 1 }}>
                {prof?.role ?? '—'}
              </div>
            </div>
            <button onClick={async () => { await signOut(); toast.success('Sesión cerrada'); router.push('/auth/login'); }}
              title="Cerrar sesión" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: 4, display: 'flex' }}>
              <IconLogout size={14} />
            </button>
          </div>
        ) : (
          <button onClick={async () => { await signOut(); router.push('/auth/login'); }}
            title="Cerrar sesión" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', width: '100%', display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
            <IconLogout size={16} />
          </button>
        )}
      </div>
    </>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

      {/* DESKTOP SIDEBAR */}
      {!isMobile && (
        <aside style={{
          width: open ? 236 : 52, background: 'var(--stone-900)',
          display: 'flex', flexDirection: 'column', flexShrink: 0,
          transition: 'width 0.18s ease', overflow: 'hidden', zIndex: 20,
          borderRight: '1px solid rgba(255,255,255,0.04)',
        }}>
          <SidebarInner />
        </aside>
      )}

      {/* MOBILE DRAWER */}
      {isMobile && (
        <>
          {mobileOpen && (
            <div onClick={() => setMobile(false)} style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
              zIndex: 28, backdropFilter: 'blur(1px)',
            }} />
          )}
          <aside style={{
            position: 'fixed', top: 0, left: 0, height: '100vh',
            width: 240, background: 'var(--stone-900)',
            display: 'flex', flexDirection: 'column',
            transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
            transition: 'transform 0.22s ease', zIndex: 29,
            boxShadow: mobileOpen ? '4px 0 24px rgba(0,0,0,0.4)' : 'none',
          }}>
            <SidebarInner />
          </aside>
        </>
      )}

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <header style={{ height: 54, background: 'white', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 14px', gap: 10, flexShrink: 0, zIndex: 10 }}>
          <button onClick={handleToggle} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--stone-400)', display: 'flex', padding: 6, flexShrink: 0 }}>
            <IconMenu size={18} />
          </button>
          <h1 style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--stone-900)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}>
            {PAGE_TITLES[pathname] ?? 'Bernardapp'}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {prof?.organization && !isMobile && (
              <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, color: 'var(--stone-400)', textTransform: 'uppercase', letterSpacing: 1, border: '1px solid var(--border)', padding: '2px 8px' }}>
                {prof.organization.plan ?? 'free'}
              </span>
            )}
            <div style={{ position: 'relative' }}>
              <button onClick={() => setNotif(!notif)} style={{ background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--stone-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, position: 'relative' }}>
                <IconAlerts size={15} />
                {unread > 0 && <span style={{ position: 'absolute', top: 5, right: 5, width: 6, height: 6, background: '#EF4444', borderRadius: '50%' }} />}
              </button>
              {notif && (
                <div style={{ position: 'fixed', top: 60, right: 10, width: 'min(360px, calc(100vw - 20px))', background: 'white', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 50 }}>
                  <div style={{ padding: '11px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
                      Alertas {unread > 0 && `· ${unread} sin leer`}
                    </span>
                    <button onClick={() => setNotif(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--stone-400)', display: 'flex' }}><IconClose size={14} /></button>
                  </div>
                  <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                    {(alerts as any[]).length === 0 ? (
                      <div style={{ padding: 28, textAlign: 'center', color: 'var(--stone-400)', fontSize: 13 }}>Sin alertas activas</div>
                    ) : (alerts as any[]).map((a: any) => (
                      <div key={a.id} style={{ padding: '11px 16px', borderBottom: '1px solid var(--stone-100)', background: a.is_read ? 'white' : 'var(--amber-50)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <div style={{ marginTop: 3, flexShrink: 0 }}><IconStatusDot color={SEV[a.severity] ?? '#3B82F6'} size={7} /></div>
                        <div>
                          <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 2 }}>{a.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--stone-500)', lineHeight: 1.4 }}>{a.message}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div style={{ width: 30, height: 30, background: 'var(--stone-900)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 12, color: 'var(--amber-400)' }}>
              {prof?.full_name?.[0]?.toUpperCase() ?? 'U'}
            </div>
          </div>
        </header>

        <main style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '12px' : '20px', background: 'var(--stone-100)' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
