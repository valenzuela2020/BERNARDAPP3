// src/components/Icons.tsx
// Sistema de íconos SVG centralizado · Bernardapp
// Todos los íconos son 24x24 por defecto (ajustable con size prop)

import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

const ico = (path: React.ReactNode, viewBox = '0 0 24 24') =>
  ({ size = 18, color = 'currentColor', strokeWidth = 1.75, className, style }: IconProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {path}
    </svg>
  );

// ── Navegación / Shell ────────────────────────────────────────
export const IconDashboard = ico(<>
  <rect x="3" y="3" width="7" height="7" rx="1" />
  <rect x="14" y="3" width="7" height="7" rx="1" />
  <rect x="3" y="14" width="7" height="7" rx="1" />
  <rect x="14" y="14" width="7" height="7" rx="1" />
</>);

export const IconEquipment = ico(<>
  <path d="M2 17 L7 7 L12 14 L15 10 L22 17" />
  <rect x="2" y="17" width="20" height="3" rx="1" />
  <circle cx="6" cy="20" r="1.5" fill="currentColor" stroke="none" />
  <circle cx="18" cy="20" r="1.5" fill="currentColor" stroke="none" />
</>);

export const IconWorkOrders = ico(<>
  <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
  <rect x="9" y="3" width="6" height="4" rx="1" />
  <line x1="9" y1="12" x2="15" y2="12" />
  <line x1="9" y1="16" x2="13" y2="16" />
</>);

export const IconMaintenance = ico(<>
  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
</>);

export const IconProjects = ico(<>
  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
</>);

export const IconParts = ico(<>
  <rect x="3" y="3" width="6" height="6" rx="1" />
  <rect x="15" y="3" width="6" height="6" rx="1" />
  <rect x="15" y="15" width="6" height="6" rx="1" />
  <rect x="3" y="15" width="6" height="6" rx="1" />
  <line x1="9" y1="6" x2="15" y2="6" />
  <line x1="12" y1="9" x2="12" y2="15" />
  <line x1="9" y1="18" x2="15" y2="18" />
</>);

export const IconDocuments = ico(<>
  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
  <polyline points="14 2 14 8 20 8" />
  <line x1="9" y1="13" x2="15" y2="13" />
  <line x1="9" y1="17" x2="13" y2="17" />
</>);

export const IconFinance = ico(<>
  <line x1="12" y1="1" x2="12" y2="23" />
  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
</>);

export const IconTelemetry = ico(<>
  <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
  <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
  <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
  <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
</>);

export const IconAnalytics = ico(<>
  <line x1="18" y1="20" x2="18" y2="10" />
  <line x1="12" y1="20" x2="12" y2="4" />
  <line x1="6" y1="20" x2="6" y2="14" />
  <line x1="2" y1="20" x2="22" y2="20" />
</>);

export const IconReports = ico(<>
  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
  <polyline points="14 2 14 8 20 8" />
  <polyline points="8 13 10 15 15 10" />
</>);

export const IconAlerts = ico(<>
  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
</>);

// ── Acciones ──────────────────────────────────────────────────
export const IconPlus = ico(<>
  <line x1="12" y1="5" x2="12" y2="19" />
  <line x1="5" y1="12" x2="19" y2="12" />
</>);

export const IconEdit = ico(<>
  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
</>);

export const IconTrash = ico(<>
  <polyline points="3 6 5 6 21 6" />
  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  <path d="M10 11v6" />
  <path d="M14 11v6" />
  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
</>);

export const IconClose = ico(<>
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</>);

export const IconSearch = ico(<>
  <circle cx="11" cy="11" r="8" />
  <line x1="21" y1="21" x2="16.65" y2="16.65" />
</>);

export const IconFilter = ico(<>
  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
</>);

export const IconDownload = ico(<>
  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  <polyline points="7 10 12 15 17 10" />
  <line x1="12" y1="15" x2="12" y2="3" />
</>);

export const IconUpload = ico(<>
  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  <polyline points="17 8 12 3 7 8" />
  <line x1="12" y1="3" x2="12" y2="15" />
</>);

export const IconEye = ico(<>
  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
  <circle cx="12" cy="12" r="3" />
</>);

export const IconCheck = ico(<>
  <polyline points="20 6 9 17 4 12" />
</>);

export const IconCheckCircle = ico(<>
  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
  <polyline points="22 4 12 14.01 9 11.01" />
</>);

export const IconLock = ico(<>
  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
</>);

export const IconRefresh = ico(<>
  <polyline points="23 4 23 10 17 10" />
  <polyline points="1 20 1 14 7 14" />
  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
</>);

export const IconChevronLeft = ico(<>
  <polyline points="15 18 9 12 15 6" />
</>);

export const IconChevronRight = ico(<>
  <polyline points="9 18 15 12 9 6" />
</>);

export const IconChevronDown = ico(<>
  <polyline points="6 9 12 15 18 9" />
</>);

export const IconArrowLeft = ico(<>
  <line x1="19" y1="12" x2="5" y2="12" />
  <polyline points="12 19 5 12 12 5" />
</>);

export const IconMenu = ico(<>
  <line x1="3" y1="6" x2="21" y2="6" />
  <line x1="3" y1="12" x2="21" y2="12" />
  <line x1="3" y1="18" x2="21" y2="18" />
</>);

// ── Estado / Información ──────────────────────────────────────
export const IconAlert = ico(<>
  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
  <line x1="12" y1="9" x2="12" y2="13" />
  <line x1="12" y1="17" x2="12.01" y2="17" />
</>);

export const IconInfo = ico(<>
  <circle cx="12" cy="12" r="10" />
  <line x1="12" y1="16" x2="12" y2="12" />
  <line x1="12" y1="8" x2="12.01" y2="8" />
</>);

export const IconClock = ico(<>
  <circle cx="12" cy="12" r="10" />
  <polyline points="12 6 12 12 16 14" />
</>);

export const IconCalendar = ico(<>
  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
  <line x1="16" y1="2" x2="16" y2="6" />
  <line x1="8" y1="2" x2="8" y2="6" />
  <line x1="3" y1="10" x2="21" y2="10" />
</>);

export const IconPin = ico(<>
  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
  <circle cx="12" cy="10" r="3" />
</>);

export const IconUser = ico(<>
  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
  <circle cx="12" cy="7" r="4" />
</>);

export const IconUsers = ico(<>
  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
  <circle cx="9" cy="7" r="4" />
  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
</>);

export const IconSettings = ico(<>
  <circle cx="12" cy="12" r="3" />
  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
</>);

export const IconLogout = ico(<>
  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
  <polyline points="16 17 21 12 16 7" />
  <line x1="21" y1="12" x2="9" y2="12" />
</>);

export const IconSignal = ico(<>
  <path d="M2 20h.01" />
  <path d="M7 20v-4" />
  <path d="M12 20v-8" />
  <path d="M17 20V8" />
  <path d="M22 4v16" />
</>);

// ── Equipos / Maquinaria ──────────────────────────────────────
export const IconTruck = ico(<>
  <rect x="1" y="3" width="15" height="13" rx="1" />
  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
  <circle cx="5.5" cy="18.5" r="2.5" />
  <circle cx="18.5" cy="18.5" r="2.5" />
</>);

export const IconConstruction = ico(<>
  <rect x="2" y="14" width="20" height="7" rx="1" />
  <path d="M2 14 L6 6 L10 14" />
  <path d="M14 14 L14 6" />
  <path d="M12 6 L16 6" />
  <line x1="17" y1="14" x2="22" y2="14" />
</>);

export const IconGauge = ico(<>
  <path d="M12 2C6.48 2 2 6.48 2 12c0 3.1 1.41 5.87 3.63 7.75" />
  <path d="M21.97 13A10 10 0 0 0 12 2" />
  <line x1="12" y1="12" x2="16" y2="8" />
  <circle cx="12" cy="12" r="2" />
</>);

export const IconQR = ico(<>
  <rect x="3" y="3" width="6" height="6" rx="1" />
  <rect x="15" y="3" width="6" height="6" rx="1" />
  <rect x="3" y="15" width="6" height="6" rx="1" />
  <path d="M15 15h2v2h-2z" />
  <path d="M19 15h2" />
  <path d="M19 17v4" />
  <path d="M15 19h2" />
  <path d="M15 21h6" />
</>);

// ── Finanzas ──────────────────────────────────────────────────
export const IconTrendUp = ico(<>
  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
  <polyline points="16 7 22 7 22 13" />
</>);

export const IconTrendDown = ico(<>
  <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
  <polyline points="16 17 22 17 22 11" />
</>);

export const IconPieChart = ico(<>
  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
  <path d="M22 12A10 10 0 0 0 12 2v10z" />
</>);

export const IconBarChart = ico(<>
  <line x1="18" y1="20" x2="18" y2="10" />
  <line x1="12" y1="20" x2="12" y2="4" />
  <line x1="6" y1="20" x2="6" y2="14" />
  <line x1="2" y1="20" x2="22" y2="20" />
</>);

// ── Mapas / GPS ───────────────────────────────────────────────
export const IconMap = ico(<>
  <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
  <line x1="8" y1="2" x2="8" y2="18" />
  <line x1="16" y1="6" x2="16" y2="22" />
</>);

export const IconSatellite = ico(<>
  <path d="M13 7L9.2 3.2a1 1 0 0 0-1.4 0L3.5 7.5a1 1 0 0 0 0 1.4L7.3 13" />
  <circle cx="9" cy="9" r="2" />
  <path d="M7.5 20.5 19 9" />
  <path d="M15 4 l5 5" />
  <path d="M19 4 l1 1 -5 5" />
  <circle cx="19" cy="19" r="2" />
  <path d="M14 19.5 l5.5 0" />
  <path d="M19 14 l0 5.5" />
</>);

// ── PDF / Archivos ────────────────────────────────────────────
export const IconPDF = ico(<>
  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
  <polyline points="14 2 14 8 20 8" />
  <text x="6" y="18" fontSize="6" fontFamily="helvetica" fontWeight="bold" fill="currentColor" stroke="none">PDF</text>
</>);

export const IconCamera = ico(<>
  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
  <circle cx="12" cy="13" r="4" />
</>);

export const IconClipboard = ico(<>
  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
  <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
  <line x1="9" y1="12" x2="15" y2="12" />
  <line x1="9" y1="16" x2="13" y2="16" />
</>);

export const IconStar = ico(<>
  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
</>);

// ── Íconos de estado ──────────────────────────────────────────
export const IconStatusDot = ({ color = '#10B981', size = 8 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 8 8" aria-hidden="true">
    <circle cx="4" cy="4" r="4" fill={color} />
  </svg>
);

// ── Ícono hexagonal Bernardapp ────────────────────────────────
export const IconBrandHex = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <polygon points="16,2 28,9 28,23 16,30 4,23 4,9" fill="#F59E0B" />
    <polygon points="16,7 24,11.5 24,20.5 16,25 8,20.5 8,11.5" fill="#1C1917" />
    <line x1="16" y1="10" x2="16" y2="22" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    <line x1="11" y1="13" x2="21" y2="19" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    <line x1="21" y1="13" x2="11" y2="19" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
