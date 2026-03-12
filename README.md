# Bernardapp · Next.js + Supabase
## Plataforma SaaS de Gestión de Maquinaria Pesada — v1.1

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Estilos | CSS custom tokens + Tailwind utilities |
| Estado servidor | TanStack React Query v5 |
| Formularios | React Hook Form + Zod |
| Backend / BD | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| PDF | jsPDF + jspdf-autotable |
| Deploy | Vercel |
| Notificaciones | Sonner |
| Auth | Supabase Auth + middleware Next.js |

---

## Estructura

```
src/
├── app/
│   ├── auth/login/            ← Login con validación
│   ├── auth/register/         ← Registro 2 pasos (cuenta + empresa)
│   ├── dashboard/
│   │   ├── layout.tsx         ← Sidebar SVG + Topbar
│   │   ├── page.tsx           ← KPIs, alertas, OTs recientes
│   │   ├── equipos/           ← CRUD completo + detalle 5 tabs
│   │   ├── ordenes/           ← CRUD + checklist + cierre OT
│   │   ├── mantenimiento/     ← Planes PM + modal crear con plantillas
│   │   ├── proyectos/         ← Proyectos + asignación de equipos
│   │   ├── repuestos/         ← Inventario real Supabase + stock inline
│   │   ├── finanzas/          ← Costos y ROI desde OTs reales
│   │   ├── documentos/        ← Upload Supabase Storage + semáforo vencimientos
│   │   ├── telemetria/        ← Mapa Mapbox + Supabase Realtime
│   │   ├── analytics/         ← Recharts BI + predicción fallas
│   │   └── reportes/          ← 5 tipos PDF (Flota, OTs, Costos, Ficha, OT individual)
│   ├── globals.css            ← Design system Bernardapp
│   └── layout.tsx             ← Root layout + fuentes Google
├── components/
│   └── Icons.tsx              ← 56 íconos SVG centralizados
├── lib/
│   ├── queries.ts             ← Capa de datos completa (Supabase)
│   └── supabase/client.ts     ← Cliente browser
├── types/index.ts             ← Tipos TS completos (Equipment, WO, etc.)
└── middleware.ts              ← Protección rutas /dashboard/*
supabase/
└── bernardapp-schema.sql      ← Schema completo + spare_parts
```

---

## Setup (5 pasos)

### 1. Instalar dependencias
```bash
npm install
```

### 2. Variables de entorno
```bash
cp .env.example .env.local
# Editar .env.local con tus claves de Supabase
```

Variables requeridas:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_MAPBOX_TOKEN=pk.eyJ...   ← Solo para Telemetría
```

### 3. Base de datos
En Supabase → SQL Editor → New Query → pegar contenido de `supabase/bernardapp-schema.sql` → Run.

### 4. Storage bucket
En Supabase → Storage → New bucket → nombre: `bernardapp-docs` → Public: ON.

### 5. Levantar local
```bash
npm run dev
# → http://localhost:3000
```

Primer usuario: registrarse en `/auth/register` — crea organización y perfil automáticamente.

---

## Deploy en Vercel

```bash
# Con Vercel CLI
vercel --prod

# O conectar repositorio en vercel.com → Import Git Repository
```

Agregar variables de entorno en Vercel: Settings → Environment Variables (mismas del `.env.local`).

---

## Módulos

| Módulo | Estado | Datos |
|---|---|---|
| Dashboard KPIs | Completo | Supabase (vista v_dashboard_kpis) |
| Equipos (CRUD) | Completo | Supabase |
| Órdenes de Trabajo | Completo | Supabase |
| Mantenimiento PM | Completo | Supabase |
| Proyectos | Completo | Supabase |
| Repuestos | Completo | Supabase |
| Finanzas | Completo | Supabase (OTs cerradas) |
| Documentos | Completo | Supabase Storage |
| Telemetría GPS | Completo* | Supabase Realtime + Mapbox |
| Analytics BI | Completo* | Supabase + demo ML |
| Reportes PDF | Completo | jsPDF client-side |

*Telemetría requiere `NEXT_PUBLIC_MAPBOX_TOKEN`. ML predictions son demo (porcentajes fijos).

---

## Seguridad

- RLS habilitado en todas las tablas — aislamiento por `org_id`
- Middleware protege todas las rutas `/dashboard/*`
- Sesión verificada antes de cada mutación
- Archivos validados por tipo y tamaño (máx 20MB) antes de subir
- Alertas PM deduplicadas — no se crean duplicados
- Horómetro solo avanza, nunca retrocede

---

## Notas de arquitectura

- **Todas las queries en `src/lib/queries.ts`** — nunca llamar Supabase directamente desde páginas
- **Íconos en `src/components/Icons.tsx`** — SVG stroke-based, sin dependencias externas
- **Cache con React Query** — `staleTime: 2min`, invalidación explícita post-mutación
- **PDF generado client-side** — jsPDF + jspdf-autotable, sin servidor
