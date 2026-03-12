'use client';
import { IconDownload, IconEye, IconReports, IconEquipment, IconFinance, IconWorkOrders, IconDocuments, IconFilter, IconCheck } from '@/components/Icons';
// src/app/dashboard/reportes/page.tsx
// PDF (jsPDF + autotable) · Vista previa en pantalla
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getEquipmentList, getWorkOrders, getDocuments,
  getMaintenanceCostTrend, getDashboardKPIs,
} from '@/lib/queries';
import { format, subDays, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';

// ── helpers ──────────────────────────────────────────────────
const fmtDate  = (d?: string | null) => d ? new Date(d).toLocaleDateString('es-CO') : '—';
const fmtMoney = (n?: number | null) => n ? `$${n.toLocaleString('es-CO')}` : '$0';
const fmtNum   = (n?: number | null) => (n !== undefined && n !== null) ? n.toLocaleString('es-CO') : '—';

// ── PDF HEADER helper ─────────────────────────────────────────
async function buildPDF(orientation: 'landscape' | 'portrait' = 'landscape') {
  const { jsPDF } = await import('jspdf');
  const autoTable  = (await import('jspdf-autotable')).default;
  const doc        = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const W          = doc.internal.pageSize.getWidth();
  const today      = format(new Date(), 'dd/MM/yyyy HH:mm', { locale: es });

  // Header negro
  doc.setFillColor(28, 25, 23);
  doc.rect(0, 0, W, 28, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 28, W, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('BERNARDAPP', 12, 17);
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text('GESTIÓN DE MAQUINARIA PESADA', 12, 23);
  doc.setFontSize(7.5);
  doc.text(`Generado: ${today}`, W - 12, 22, { align: 'right' });

  return { doc, autoTable, W, today };
}

function addPageNumbers(doc: any) {
  const pages = doc.internal.getNumberOfPages();
  const W     = doc.internal.pageSize.getWidth();
  const H     = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(120, 113, 108);
    doc.text(`Bernardapp · Confidencial · Pág ${i}/${pages}`, W / 2, H - 5, { align: 'center' });
  }
}

// ── GENERADORES PDF ───────────────────────────────────────────

async function pdfFlota(data: any[]) {
  const { doc, autoTable, W } = await buildPDF('landscape');
  doc.setFontSize(14); doc.setTextColor(245, 158, 11);
  doc.text('REPORTE DE FLOTA', W - 12, 15, { align: 'right' });

  // KPI row
  const kpis = [
    { l: 'Total equipos', v: data.length.toString() },
    { l: 'En operación', v: data.filter(e => e.status === 'en_operacion').length.toString() },
    { l: 'Disponibles',  v: data.filter(e => e.status === 'disponible').length.toString() },
    { l: 'Averiados',    v: data.filter(e => e.status === 'averiado').length.toString() },
  ];
  let x = 12;
  kpis.forEach(k => {
    doc.setFillColor(245, 245, 244); doc.rect(x, 35, 60, 18, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(28, 25, 23);
    doc.text(k.v, x + 30, 46, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
    doc.text(k.l.toUpperCase(), x + 30, 50, { align: 'center' });
    x += 65;
  });

  autoTable(doc, {
    startY: 60,
    head: [['Código', 'Nombre', 'Marca / Modelo', 'Año', 'Categoría', 'Estado', 'Horómetro (h)', 'Próx. PM (h)', 'Horas rest.', 'Costo/Hora', 'Ubicación']],
    body: data.map(e => {
      const hrsLeft = e.next_pm_hours ? Math.round(e.next_pm_hours - e.hour_meter) : null;
      return [
        e.internal_code,
        e.name,
        [e.brand, e.model].filter(Boolean).join(' '),
        e.year || '—',
        e.category,
        e.status?.replace(/_/g, ' '),
        fmtNum(e.hour_meter),
        e.next_pm_hours ? fmtNum(e.next_pm_hours) : '—',
        hrsLeft !== null ? `${fmtNum(hrsLeft)} h` : '—',
        e.cost_per_hour ? `$${fmtNum(e.cost_per_hour)}` : '—',
        e.current_location || '—',
      ];
    }),
    styles: { fontSize: 7.5, cellPadding: 2.5 },
    headStyles: { fillColor: [28, 25, 23], textColor: [245, 158, 11], fontStyle: 'bold', fontSize: 7.5 },
    alternateRowStyles: { fillColor: [250, 250, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 20 } },
    didParseCell: (h: any) => {
      if (h.column.index === 5 && h.section === 'body') {
        const v = h.cell.raw;
        if (v?.includes('averiado'))      h.cell.styles.textColor = [239, 68, 68];
        else if (v?.includes('operacion')) h.cell.styles.textColor = [245, 158, 11];
        else if (v?.includes('disponible'))h.cell.styles.textColor = [16, 185, 129];
      }
      if (h.column.index === 8 && h.section === 'body') {
        const raw = parseFloat(h.cell.raw);
        if (!isNaN(raw) && raw < 0)  h.cell.styles.textColor = [239, 68, 68];
        else if (!isNaN(raw) && raw < 50) h.cell.styles.textColor = [245, 158, 11];
      }
    },
  });
  addPageNumbers(doc);
  doc.save(`Bernardapp_Flota_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

async function pdfOTs(data: any[]) {
  const { doc, autoTable, W } = await buildPDF('landscape');
  doc.setFontSize(14); doc.setTextColor(245, 158, 11);
  doc.text('HISTORIAL DE ÓRDENES DE TRABAJO', W - 12, 15, { align: 'right' });

  const totalCosto = data.reduce((a, w) => a + (w.total_cost || 0), 0);
  const cerradas   = data.filter(w => w.status === 'cerrada').length;

  let x = 12;
  [
    { l: 'Total OTs', v: data.length.toString() },
    { l: 'Cerradas',  v: cerradas.toString() },
    { l: 'Abiertas',  v: data.filter(w => w.status === 'abierta').length.toString() },
    { l: 'Costo total', v: `$${(totalCosto / 1_000_000).toFixed(1)}M` },
  ].forEach(k => {
    doc.setFillColor(245, 245, 244); doc.rect(x, 35, 60, 18, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(28, 25, 23);
    doc.text(k.v, x + 30, 46, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
    doc.text(k.l.toUpperCase(), x + 30, 50, { align: 'center' });
    x += 65;
  });

  autoTable(doc, {
    startY: 60,
    head: [['N° OT', 'Equipo', 'Tipo', 'Prioridad', 'Estado', 'Técnico', 'Título', 'Fecha', 'Cierre', 'MO (h)', 'Costo Total']],
    body: data.map(wo => [
      wo.wo_number,
      wo.equipment?.internal_code || '—',
      wo.wo_type,
      wo.priority,
      wo.status?.replace(/_/g, ' '),
      wo.technician?.full_name || '—',
      (wo.title || '').substring(0, 32),
      fmtDate(wo.reported_at),
      fmtDate(wo.closed_at),
      wo.labor_hours || '—',
      fmtMoney(wo.total_cost),
    ]),
    foot: [['', '', '', '', '', '', '', '', `Total (${data.length})`, '', fmtMoney(totalCosto)]],
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [28, 25, 23], textColor: [245, 158, 11], fontStyle: 'bold' },
    footStyles: { fillColor: [245, 158, 11], textColor: [28, 25, 23], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 250, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 22 }, 6: { cellWidth: 50 } },
    didParseCell: (h: any) => {
      if (h.column.index === 3 && h.section === 'body') {
        if (h.cell.raw === 'critica')    h.cell.styles.textColor = [239, 68, 68];
        else if (h.cell.raw === 'alta')  h.cell.styles.textColor = [249, 115, 22];
      }
    },
  });
  addPageNumbers(doc);
  doc.save(`Bernardapp_OTs_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

async function pdfCostos(data: any[]) {
  const { doc, autoTable, W } = await buildPDF('portrait');
  doc.setFontSize(14); doc.setTextColor(245, 158, 11);
  doc.text('REPORTE DE COSTOS', W - 12, 15, { align: 'right' });

  const byEquip: Record<string, any> = {};
  data.forEach(wo => {
    const k = wo.equipment?.internal_code || 'N/A';
    if (!byEquip[k]) byEquip[k] = { code: k, name: wo.equipment?.name || '—', total: 0, labor: 0, parts: 0, count: 0 };
    byEquip[k].total += wo.total_cost || 0;
    byEquip[k].labor += wo.labor_cost || 0;
    byEquip[k].parts += wo.parts_cost || 0;
    byEquip[k].count += 1;
  });
  const rows  = Object.values(byEquip).sort((a: any, b: any) => b.total - a.total);
  const grand = rows.reduce((a: number, r: any) => a + r.total, 0);

  autoTable(doc, {
    startY: 38,
    head: [['#', 'Equipo', 'Nombre', 'OTs', 'Mano de obra', 'Repuestos', 'Costo Total', '% del total']],
    body: rows.map((e: any, i: number) => [
      `${i + 1}°`,
      e.code,
      e.name.substring(0, 25),
      e.count,
      fmtMoney(e.labor),
      fmtMoney(e.parts),
      fmtMoney(e.total),
      grand > 0 ? `${Math.round((e.total / grand) * 100)}%` : '0%',
    ]),
    foot: [['', 'TOTAL', '', data.length, '', '', fmtMoney(grand), '100%']],
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [28, 25, 23], textColor: [245, 158, 11], fontStyle: 'bold' },
    footStyles: { fillColor: [245, 158, 11], textColor: [28, 25, 23], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 250, 249] },
    columnStyles: { 1: { fontStyle: 'bold' } },
  });
  addPageNumbers(doc);
  doc.save(`Bernardapp_Costos_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

// ── PDF FICHA DE EQUIPO ───────────────────────────────────────
async function pdfFichaEquipo(equip: any) {
  const { doc, W } = await buildPDF('portrait');
  const H = doc.internal.pageSize.getHeight();

  doc.setFontSize(14); doc.setTextColor(245, 158, 11);
  doc.text('FICHA TÉCNICA DE EQUIPO', W - 12, 15, { align: 'right' });

  let y = 38;

  // Hero del equipo
  doc.setFillColor(245, 245, 244);
  doc.rect(12, y, W - 24, 28, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(28, 25, 23);
  doc.text(equip.name?.toUpperCase() || '—', 20, y + 10);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(120, 113, 108);
  doc.text([equip.brand, equip.model, equip.year ? `· ${equip.year}` : ''].filter(Boolean).join(' '), 20, y + 17);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(245, 158, 11);
  doc.text(equip.internal_code || '—', 20, y + 23);

  // Estado badge
  const stColor = equip.status === 'disponible' ? [16, 185, 129] : equip.status === 'averiado' ? [239, 68, 68] : [245, 158, 11];
  doc.setFillColor(...stColor as [number, number, number]);
  doc.rect(W - 55, y + 8, 43, 10, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(255, 255, 255);
  doc.text((equip.status || '').replace(/_/g, ' ').toUpperCase(), W - 33, y + 15, { align: 'center' });

  y += 34;

  // KPI boxes
  const kpiBoxes = [
    { l: 'Horómetro', v: `${fmtNum(equip.hour_meter)} h` },
    { l: 'Próximo PM', v: equip.next_pm_hours ? `${fmtNum(equip.next_pm_hours)} h` : '—' },
    { l: 'Costo/Hora', v: equip.cost_per_hour ? fmtMoney(equip.cost_per_hour) : '—' },
    { l: 'Precio compra', v: equip.purchase_price ? `$${(equip.purchase_price / 1_000_000).toFixed(0)}M` : '—' },
  ];
  const bw = (W - 24 - (kpiBoxes.length - 1) * 3) / kpiBoxes.length;
  kpiBoxes.forEach((k, i) => {
    const bx = 12 + i * (bw + 3);
    doc.setFillColor(28, 25, 23); doc.rect(bx, y, bw, 18, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(245, 158, 11);
    doc.text(k.v, bx + bw / 2, y + 10, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(120, 113, 108);
    doc.text(k.l.toUpperCase(), bx + bw / 2, y + 15, { align: 'center' });
  });
  y += 24;

  // Dos columnas de datos
  const colW = (W - 24 - 6) / 2;
  const sections = [
    { title: 'IDENTIFICACIÓN', fields: [
      ['Código Interno', equip.internal_code],
      ['Número de Serie', equip.serial_number || '—'],
      ['Placa / Matrícula', equip.plate || '—'],
      ['Categoría', equip.category],
      ['Año fabricación', equip.year || '—'],
      ['QR Code', equip.qr_code || '—'],
    ]},
    { title: 'MOTOR', fields: [
      ['Marca Motor', equip.engine_brand || '—'],
      ['Modelo Motor', equip.engine_model || '—'],
      ['Serie Motor', equip.engine_serial || '—'],
      ['Potencia', equip.horsepower ? `${equip.horsepower} HP` : '—'],
      ['Combustible', equip.fuel_type || '—'],
      ['Cap. Tanque', equip.fuel_capacity_l ? `${equip.fuel_capacity_l} L` : '—'],
    ]},
    { title: 'OPERACIÓN', fields: [
      ['Horómetro actual', `${fmtNum(equip.hour_meter)} h`],
      ['Odómetro', equip.odometer_km ? `${fmtNum(equip.odometer_km)} km` : '—'],
      ['Ubicación actual', equip.current_location || '—'],
      ['Intervalo PM', equip.pm_interval_hours ? `Cada ${equip.pm_interval_hours} h` : '—'],
      ['Próximo PM', equip.next_pm_hours ? `${fmtNum(equip.next_pm_hours)} h` : '—'],
      ['Peso total', equip.weight_kg ? `${fmtNum(equip.weight_kg)} kg` : '—'],
    ]},
    { title: 'FINANCIERO', fields: [
      ['Precio de compra', equip.purchase_price ? fmtMoney(equip.purchase_price) : '—'],
      ['Fecha de compra', equip.purchase_date || '—'],
      ['Años depreciación', equip.depreciation_years ? `${equip.depreciation_years} años` : '—'],
      ['Valor residual', equip.residual_value ? fmtMoney(equip.residual_value) : '—'],
      ['Costo por hora', equip.cost_per_hour ? `${fmtMoney(equip.cost_per_hour)}/h` : '—'],
    ]},
  ];

  sections.forEach((sec, si) => {
    const cx = 12 + (si % 2) * (colW + 6);
    const cy = y + Math.floor(si / 2) * 58;

    doc.setFillColor(245, 245, 244); doc.rect(cx, cy, colW, 6, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(120, 113, 108);
    doc.text(sec.title, cx + 3, cy + 4.5);

    sec.fields.forEach((f, fi) => {
      const fy = cy + 6 + fi * 7.5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
      doc.text(f[0], cx + 3, fy + 5);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(28, 25, 23);
      doc.text(f[1] || '—', cx + colW - 3, fy + 5, { align: 'right' });
      if (fi < sec.fields.length - 1) {
        doc.setDrawColor(245, 245, 244); doc.line(cx, fy + 7, cx + colW, fy + 7);
      }
    });
  });

  addPageNumbers(doc);
  doc.save(`Bernardapp_Ficha_${equip.internal_code || 'equipo'}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

// ── PDF OT INDIVIDUAL ─────────────────────────────────────────
async function pdfOTIndividual(wo: any) {
  if (!wo) return;
  const { doc, W } = await buildPDF('portrait');
  const H = doc.internal.pageSize.getHeight();
  const autoTable = (await import('jspdf-autotable')).default;

  doc.setFontSize(14); doc.setTextColor(245, 158, 11);
  doc.text('ORDEN DE TRABAJO', W - 12, 15, { align: 'right' });

  let y = 36;

  // N° OT + estado
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(28, 25, 23);
  doc.text(wo.wo_number || '—', 12, y + 8);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(120, 113, 108);
  doc.text(wo.title || '—', 12, y + 15);

  const pColor: Record<string, [number, number, number]> = {
    critica: [239, 68, 68], alta: [249, 115, 22], normal: [245, 158, 11], baja: [120, 113, 108],
  };
  const pc = pColor[wo.priority] || pColor.baja;
  doc.setFillColor(...pc); doc.rect(W - 50, y + 2, 38, 10, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
  doc.text((wo.priority || '').toUpperCase(), W - 31, y + 9, { align: 'center' });

  y += 22;
  doc.setFillColor(245, 158, 11); doc.rect(12, y, W - 24, 0.5, 'F');
  y += 6;

  // Info grid 2 cols
  const infoRows = [
    [['Equipo', wo.equipment?.internal_code || '—'], ['Nombre del equipo', wo.equipment?.name || '—']],
    [['Tipo de OT', wo.wo_type || '—'], ['Estado', (wo.status || '').replace(/_/g, ' ')]],
    [['Técnico asignado', wo.technician?.full_name || '—'], ['Fecha límite', fmtDate(wo.due_date)]],
    [['Fecha de reporte', fmtDate(wo.reported_at)], ['Fecha de cierre', fmtDate(wo.closed_at)]],
  ];

  const cw = (W - 24 - 6) / 2;
  infoRows.forEach(row => {
    row.forEach(([label, value], ci) => {
      const cx = 12 + ci * (cw + 6);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
      doc.text(label, cx, y);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(28, 25, 23);
      doc.text(value, cx, y + 5);
    });
    y += 13;
  });

  y += 4;

  // Descripción
  if (wo.description) {
    doc.setFillColor(245, 245, 244); doc.rect(12, y, W - 24, 5, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(120, 113, 108);
    doc.text('DESCRIPCIÓN / FALLA REPORTADA', 15, y + 3.5);
    y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(28, 25, 23);
    const lines = doc.splitTextToSize(wo.description, W - 24);
    doc.text(lines.slice(0, 4), 12, y);
    y += lines.slice(0, 4).length * 5 + 4;
  }

  // Tareas
  const tasks = wo.work_order_tasks || [];
  if (tasks.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['#', 'Tarea / Actividad', 'Completada', 'Notas']],
      body: tasks.sort((a: any, b: any) => a.order_num - b.order_num).map((t: any) => [
        t.order_num,
        t.description,
        t.is_completed ? 'Sí' : 'No',
        t.notes || '—',
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [28, 25, 23], textColor: [245, 158, 11], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 250, 249] },
      columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 22 } },
      didParseCell: (h: any) => {
        if (h.column.index === 2 && h.section === 'body') {
          h.cell.styles.textColor = h.cell.raw === 'Sí' ? [16, 185, 129] : [239, 68, 68];
          h.cell.styles.fontStyle = 'bold';
        }
      },
      tableWidth: W - 24,
      margin: { left: 12, right: 12 },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Cierre / trabajo realizado
  if (wo.work_performed) {
    if (y > H - 60) { doc.addPage(); y = 20; }
    doc.setFillColor(236, 253, 245); doc.rect(12, y, W - 24, 5, 'F');
    doc.setFillColor(16, 185, 129); doc.rect(12, y, 3, 5, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(6, 95, 70);
    doc.text('TRABAJO REALIZADO', 18, y + 3.5);
    y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(28, 25, 23);
    const wlines = doc.splitTextToSize(wo.work_performed, W - 24);
    doc.text(wlines, 12, y);
    y += wlines.length * 5 + 4;

    if (wo.root_cause) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
      doc.text('CAUSA RAÍZ:', 12, y);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(28, 25, 23);
      doc.text(wo.root_cause, 40, y);
      y += 8;
    }
    if (wo.recommendations) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
      doc.text('RECOMENDACIONES:', 12, y);
      y += 5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(28, 25, 23);
      const rlines = doc.splitTextToSize(wo.recommendations, W - 24);
      doc.text(rlines, 12, y);
      y += rlines.length * 5 + 4;
    }
  }

  // Costos
  if (wo.total_cost) {
    if (y > H - 40) { doc.addPage(); y = 20; }
    doc.setFillColor(245, 245, 244); doc.rect(12, y, W - 24, 5, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(120, 113, 108);
    doc.text('COSTOS', 15, y + 3.5);
    y += 8;
    [
      ['Horas de mano de obra', wo.labor_hours ? `${wo.labor_hours} h` : '—'],
      ['Costo mano de obra', fmtMoney(wo.labor_cost)],
      ['Costo repuestos', fmtMoney(wo.parts_cost)],
      ['COSTO TOTAL', fmtMoney(wo.total_cost)],
    ].forEach(([l, v], i) => {
      const bold = i === 3;
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(bold ? 9.5 : 8.5);
      doc.setTextColor(bold ? 28 : 120, bold ? 25 : 113, bold ? 23 : 108);
      doc.text(l, 12, y);
      doc.setTextColor(bold ? 245 : 28, bold ? 158 : 25, bold ? 11 : 23);
      doc.text(v, W - 12, y, { align: 'right' });
      y += bold ? 8 : 6;
    });
  }

  // Firma
  const signY = Math.max(y + 10, H - 42);
  if (signY < H - 20) {
    doc.setDrawColor(180, 180, 180);
    doc.line(12, signY + 18, 75, signY + 18);
    doc.line(W / 2 + 5, signY + 18, W - 12, signY + 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120, 113, 108);
    doc.text('Técnico responsable', 43, signY + 22, { align: 'center' });
    doc.text('Supervisor / Director', W / 2 + (W / 2 - 24) / 2 + 5, signY + 22, { align: 'center' });
  }

  addPageNumbers(doc);
  doc.save(`Bernardapp_OT_${wo.wo_number || 'orden'}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

// ── TIPOS DE REPORTE ──────────────────────────────────────────
const REPORTS = [
  { id: 'flota',       icon: '', title: 'Inventario de Flota',         desc: 'Equipos, horómetros, estado PM y datos financieros.',    color: '#F59E0B' },
  { id: 'ots',         icon: '', title: 'Órdenes de Trabajo',          desc: 'Historial completo con técnico, fechas y costos.',       color: '#F97316' },
  { id: 'costos',      icon: '', title: 'Análisis de Costos',          desc: 'Ranking de costos por equipo y distribución.',          color: '#10B981' },
  { id: 'ficha_equipo',icon: '', title: 'Ficha Técnica de Equipo',     desc: 'PDF completo individual por equipo seleccionado.',      color: '#3B82F6' },
  { id: 'ot_individual',icon: '', title: 'OT Individual para imprimir', desc: 'PDF profesional de una OT con firma para archivar.',    color: '#8B5CF6' },
];

type ReportId = 'flota' | 'ots' | 'costos' | 'ficha_equipo' | 'ot_individual';

export default function ReportesPage() {
  const [preview, setPreview]               = useState<ReportId | null>(null);
  const [generating, setGenerating]         = useState<string | null>(null);
  const [selectedEquip, setSelectedEquip]   = useState('');
  const [selectedWO, setSelectedWO]         = useState('');
  const [dateFrom, setDateFrom]             = useState(format(subMonths(new Date(), 3), 'yyyy-MM-dd'));
  const [dateTo, setDateTo]                 = useState(format(new Date(), 'yyyy-MM-dd'));
  const [woTypeFilter, setWoTypeFilter]     = useState('todos');

  const { data: fleet = [] }  = useQuery({ queryKey: ['equipment', 'todos', ''],          queryFn: () => getEquipmentList() });
  const { data: allWOs = [] } = useQuery({ queryKey: ['work-orders', 'todas', 'todos'],   queryFn: () => getWorkOrders({ status: 'todas' }) });

  const filteredWOs = (allWOs as any[]).filter(wo => {
    const d = wo.reported_at ? new Date(wo.reported_at) : null;
    if (!d) return true;
    const from = new Date(dateFrom); from.setHours(0, 0, 0);
    const to   = new Date(dateTo);   to.setHours(23, 59, 59);
    const inRange  = d >= from && d <= to;
    const typeOk   = woTypeFilter === 'todos' || wo.wo_type === woTypeFilter;
    return inRange && typeOk;
  });

  const closedWOs     = filteredWOs.filter(w => w.status === 'cerrada');
  const selectedEquipObj = (fleet as any[]).find((e: any) => e.id === selectedEquip);
  const selectedWOObj    = (allWOs as any[]).find((w: any) => w.id === selectedWO);

  const handlePDF = async (id: ReportId) => {
    setGenerating(id);
    try {
      if (id === 'flota')        await pdfFlota(fleet as any[]);
      else if (id === 'ots')     await pdfOTs(filteredWOs);
      else if (id === 'costos')  await pdfCostos(closedWOs);
      else if (id === 'ficha_equipo') {
        if (!selectedEquipObj) { alert('Selecciona un equipo primero.'); setGenerating(null); return; }
        await pdfFichaEquipo(selectedEquipObj);
      }
      else if (id === 'ot_individual') {
        if (!selectedWOObj) { alert('Selecciona una OT primero.'); setGenerating(null); return; }
        await pdfOTIndividual(selectedWOObj);
      }
    } catch (e: any) { alert('Error: ' + e.message); }
    finally { setGenerating(null); }
  };

  const getCount = (id: ReportId): { n: number; label: string } => ({
    flota:        { n: (fleet as any[]).length,  label: 'equipos' },
    ots:          { n: filteredWOs.length,       label: 'OTs en rango' },
    costos:       { n: closedWOs.length,         label: 'OTs cerradas' },
    ficha_equipo: { n: selectedEquipObj ? 1 : 0, label: selectedEquipObj?.name || 'Selecciona equipo' },
    ot_individual:{ n: selectedWOObj ? 1 : 0,   label: selectedWOObj?.wo_number || 'Selecciona OT' },
  }[id] || { n: 0, label: '' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPIs */}
      <div className='grid-kpi'>
        <div className="kpi-card kpi-amber"><div className="kpi-label">Total Equipos</div><div className="kpi-value">{fleet.length}</div><div className="kpi-sub">En la flota</div></div>
        <div className="kpi-card kpi-orange"><div className="kpi-label">OTs en rango</div><div className="kpi-value">{filteredWOs.length}</div><div className="kpi-sub">Filtradas por fecha</div></div>
        <div className="kpi-card kpi-green"><div className="kpi-label">OTs cerradas</div><div className="kpi-value">{closedWOs.length}</div><div className="kpi-sub">Con costos</div></div>
        <div className="kpi-card kpi-blue"><div className="kpi-label">Costo total</div>
          <div className="kpi-value" style={{ fontSize: 24 }}>
            ${(closedWOs.reduce((a: number, w: any) => a + (w.total_cost || 0), 0) / 1_000_000).toFixed(1)}M
          </div>
          <div className="kpi-sub">COP acumulado</div></div>
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="card-title"> Filtros</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label className="form-label">Desde</label>
            <input type="date" className="form-input" style={{ width: 155 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Hasta</label>
            <input type="date" className="form-input" style={{ width: 155 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Tipo OT</label>
            <select className="form-select" style={{ width: 150 }} value={woTypeFilter} onChange={e => setWoTypeFilter(e.target.value)}>
              <option value="todos">Todos</option>
              <option value="preventivo">Preventivo</option>
              <option value="correctivo">Correctivo</option>
              <option value="predictivo">Predictivo</option>
              <option value="inspeccion">Inspección</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            {[
              { l: '7d',    f: format(subDays(new Date(), 7), 'yyyy-MM-dd') },
              { l: '30d',   f: format(subDays(new Date(), 30), 'yyyy-MM-dd') },
              { l: '3 meses', f: format(subMonths(new Date(), 3), 'yyyy-MM-dd') },
              { l: '12 meses', f: format(subMonths(new Date(), 12), 'yyyy-MM-dd') },
            ].map(p => (
              <button key={p.l} className="btn btn-secondary btn-sm" onClick={() => setDateFrom(p.f)}>{p.l}</button>
            ))}
          </div>
        </div>

        {/* Selectores para reportes individuales */}
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)', }}>
          <div>
            <label className="form-label"> Ficha Técnica — selecciona equipo</label>
            <select className="form-select" value={selectedEquip} onChange={e => setSelectedEquip(e.target.value)}>
              <option value="">— Seleccionar equipo —</option>
              {(fleet as any[]).map((e: any) => <option key={e.id} value={e.id}>{e.internal_code} · {e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label"> OT Individual — selecciona OT</label>
            <select className="form-select" value={selectedWO} onChange={e => setSelectedWO(e.target.value)}>
              <option value="">— Seleccionar OT —</option>
              {(allWOs as any[]).map((w: any) => <option key={w.id} value={w.id}>{w.wo_number} · {w.title?.substring(0, 35)}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Cards de reportes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
        {REPORTS.map(rep => {
          const { n, label } = getCount(rep.id as ReportId);
          const ready = n > 0;
          return (
            <div key={rep.id} style={{ background: 'white', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div style={{ height: 4, background: rep.color }} />
              <div style={{ padding: 18 }}>
                <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                  <div style={{ flexShrink:0, color: rep.color, display:'flex', alignItems:'center', justifyContent:'center', width:36, height:36, background: rep.color+'12', border:`1px solid ${rep.color}30` }}>
                    {rep.id==='flota' && <IconEquipment size={18} color={rep.color} />}
                    {rep.id==='ots' && <IconWorkOrders size={18} color={rep.color} />}
                    {rep.id==='costos' && <IconFinance size={18} color={rep.color} />}
                    {rep.id==='ficha_equipo' && <IconDocuments size={18} color={rep.color} />}
                    {rep.id==='ot_individual' && <IconReports size={18} color={rep.color} />}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16, textTransform: 'uppercase', letterSpacing: 0.3, lineHeight: 1.2, marginBottom: 4 }}>{rep.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--stone-500)', lineHeight: 1.5 }}>{rep.desc}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 14, padding: '7px 10px', background: 'var(--stone-50)', border: '1px solid var(--border)', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: ready ? rep.color : 'var(--stone-300)' }}>{ready ? n : '—'}</span>
                  <span style={{ fontSize: 12, color: 'var(--stone-500)' }}>{label}</span>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-sm" style={{ flex: 1, justifyContent: 'center', background: ready ? '#EF4444' : 'var(--stone-200)', color: ready ? 'white' : 'var(--stone-400)', cursor: ready ? 'pointer' : 'not-allowed' }}
                    disabled={!ready || generating === rep.id}
                    onClick={() => handlePDF(rep.id as ReportId)}>
                    {generating === rep.id ? 'Generando...' : 'Descargar PDF'}
                  </button>
                  {!['ficha_equipo', 'ot_individual'].includes(rep.id) && (
                    <button className="btn btn-secondary btn-sm"
                      disabled={!ready}
                      onClick={() => setPreview(rep.id as ReportId)}>
                       Ver
                    </button>
                  )}
                </div>
                {!ready && (
                  <div style={{ marginTop: 6, fontSize: 11, color: 'var(--stone-400)', textAlign: 'center' }}>
                    {['ficha_equipo', 'ot_individual'].includes(rep.id) ? 'Selecciona arriba' : 'Sin datos en el rango'}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Vista previa */}
      {preview && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 20, overflowY: 'auto' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: 1100, marginTop: 20, marginBottom: 20 }} className="animate-fadeIn">
            <div style={{ padding: '14px 20px', background: 'var(--stone-900)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--amber-500)', position: 'sticky', top: 0, zIndex: 10 }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 16, color: 'white', textTransform: 'uppercase' }}>
                {REPORTS.find(r => r.id === preview)?.icon} Vista Previa · {REPORTS.find(r => r.id === preview)?.title}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm" style={{ background: '#EF4444', color: 'white' }} onClick={() => handlePDF(preview)} disabled={!!generating}>
                  {generating ? 'Generando...' : ''} Descargar PDF
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setPreview(null)}>× Cerrar</button>
              </div>
            </div>
            <div style={{ padding: 20, overflowX: 'auto' }}>
              <PreviewTable type={preview} fleet={fleet as any[]} wos={preview === 'costos' ? closedWOs : filteredWOs} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── PREVIEW TABLE ─────────────────────────────────────────────
function PreviewTable({ type, fleet, wos }: { type: ReportId; fleet: any[]; wos: any[] }) {
  const today = new Date();
  if (type === 'flota') return (
    <table className="tbl">
      <thead><tr><th>Código</th><th>Nombre</th><th>Marca/Modelo</th><th>Estado</th><th>Horómetro</th><th>Próx. PM</th><th>Hrs. rest.</th><th>Costo/Hora</th><th>Ubicación</th></tr></thead>
      <tbody>
        {fleet.map(e => {
          const hL = e.next_pm_hours ? Math.round(e.next_pm_hours - e.hour_meter) : null;
          const hC = hL === null ? '' : hL < 0 ? '#EF4444' : hL < 50 ? '#F59E0B' : '#10B981';
          return (
            <tr key={e.id}>
              <td><span className="tbl-code">{e.internal_code}</span></td>
              <td style={{ fontWeight: 600, fontSize: 13 }}>{e.name}</td>
              <td style={{ fontSize: 12 }}>{[e.brand, e.model].filter(Boolean).join(' ')}</td>
              <td><div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><div style={{ width: 7, height: 7, borderRadius: '50%', background: e.status === 'disponible' ? '#10B981' : e.status === 'en_operacion' ? '#F59E0B' : e.status === 'averiado' ? '#EF4444' : '#3B82F6' }} /><span style={{ fontSize: 12 }}>{e.status?.replace(/_/g, ' ')}</span></div></td>
              <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700 }}>{fmtNum(e.hour_meter)}h</td>
              <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{e.next_pm_hours ? `${fmtNum(e.next_pm_hours)}h` : '—'}</td>
              <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, color: hC }}>{hL !== null ? `${fmtNum(hL)}h` : '—'}</td>
              <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{e.cost_per_hour ? `$${fmtNum(e.cost_per_hour)}` : '—'}</td>
              <td style={{ fontSize: 12 }}>{e.current_location || '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  if (type === 'ots') return (
    <table className="tbl">
      <thead><tr><th>N° OT</th><th>Equipo</th><th>Tipo</th><th>Prioridad</th><th>Estado</th><th>Técnico</th><th>Título</th><th>Fecha</th><th>Cierre</th><th>Costo Total</th></tr></thead>
      <tbody>{wos.map(wo => (
        <tr key={wo.id}>
          <td><span className="tbl-code">{wo.wo_number}</span></td>
          <td><div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13 }}>{wo.equipment?.internal_code}</div><div style={{ fontSize: 10, color: 'var(--stone-400)' }}>{wo.equipment?.name?.substring(0, 20)}</div></td>
          <td><span className="badge badge-gray">{wo.wo_type}</span></td>
          <td><span className={`badge priority-${wo.priority}`}>{wo.priority}</span></td>
          <td><span className={`badge ${wo.status === 'cerrada' ? 'badge-green' : wo.status === 'abierta' ? 'badge-red' : 'badge-amber'}`}>{wo.status?.replace(/_/g, ' ')}</span></td>
          <td style={{ fontSize: 12 }}>{wo.technician?.full_name || '—'}</td>
          <td style={{ fontSize: 12, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{wo.title}</td>
          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{fmtDate(wo.reported_at)}</td>
          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{fmtDate(wo.closed_at)}</td>
          <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 13 }}>{wo.total_cost ? `$${fmtNum(wo.total_cost)}` : '—'}</td>
        </tr>
      ))}</tbody>
      <tfoot><tr style={{ background: 'var(--stone-900)' }}>
        <td colSpan={9} style={{ color: 'var(--amber-400)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>TOTAL ({wos.length} OTs)</td>
        <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 15, color: 'var(--amber-400)' }}>${wos.reduce((a, w) => a + (w.total_cost || 0), 0).toLocaleString('es-CO')}</td>
      </tr></tfoot>
    </table>
  );
  if (type === 'costos') {
    const byEquip: Record<string, any> = {};
    wos.forEach(wo => {
      const k = wo.equipment?.internal_code || 'N/A';
      if (!byEquip[k]) byEquip[k] = { code: k, name: wo.equipment?.name || '—', total: 0, labor: 0, parts: 0, count: 0 };
      byEquip[k].total += wo.total_cost || 0; byEquip[k].labor += wo.labor_cost || 0;
      byEquip[k].parts += wo.parts_cost || 0; byEquip[k].count += 1;
    });
    const rows = Object.values(byEquip).sort((a: any, b: any) => b.total - a.total);
    const grand = rows.reduce((a: number, r: any) => a + r.total, 0);
    const medals = ['1°','2°','3°','4°','5°','6°','7°','8°','9°','10°'];
    return (
      <table className="tbl">
        <thead><tr><th>#</th><th>Equipo</th><th>Nombre</th><th>OTs</th><th>MO</th><th>Repuestos</th><th>Total</th><th>% del total</th></tr></thead>
        <tbody>{rows.map((e: any, i: number) => (
          <tr key={e.code}>
            <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 16 }}>{medals[i] || `${i+1}°`}</td>
            <td><span className="tbl-code">{e.code}</span></td>
            <td style={{ fontSize: 12 }}>{e.name}</td>
            <td style={{ textAlign: 'center', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700 }}>{e.count}</td>
            <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>${fmtNum(e.labor)}</td>
            <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>${fmtNum(e.parts)}</td>
            <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 15 }}>${fmtNum(e.total)}</td>
            <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div style={{ flex: 1, height: 8, background: 'var(--stone-100)', borderRadius: 4, overflow: 'hidden' }}><div style={{ height: '100%', background: '#F59E0B', width: `${grand > 0 ? (e.total / grand) * 100 : 0}%` }} /></div><span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, width: 35 }}>{grand > 0 ? Math.round((e.total / grand) * 100) : 0}%</span></div></td>
          </tr>
        ))}</tbody>
        <tfoot><tr style={{ background: 'var(--stone-900)' }}>
          <td colSpan={6} style={{ color: 'var(--amber-400)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>TOTAL GENERAL ({wos.length} OTs)</td>
          <td style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 15, color: 'var(--amber-400)' }}>${fmtNum(grand)}</td>
          <td style={{ color: 'var(--amber-400)', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700 }}>100%</td>
        </tr></tfoot>
      </table>
    );
  }
  return null;
}
