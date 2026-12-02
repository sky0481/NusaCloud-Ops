import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Branch, InventoryItem, SalesRecord } from '../types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function getBranchLabel(branches: Branch[], branchId: string): string {
  const found = branches.find((b) => b.id === branchId);
  return found ? `${found.code} - ${found.name}` : 'Cabang Tidak Diketahui';
}

function writePdfHeader(doc: jsPDF, subtitle: string, summaryLine: string): void {
  doc.setFontSize(16);
  doc.setTextColor(63, 30, 14);
  doc.text('PT KOPI NUSANTARA JAYA', 14, 18);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(subtitle, 14, 25);

  doc.setFontSize(9);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 31);
  doc.text(summaryLine, 14, 37);
}

export function exportSalesToPDF(sales: SalesRecord[], branches: Branch[]): void {
  const doc = new jsPDF();
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_revenue), 0);
  const totalOrders = sales.reduce((sum, s) => sum + Number(s.total_orders), 0);

  writePdfHeader(
    doc,
    'Laporan Rekapitulasi Penjualan Multi-Cabang (NusaCloud Ops)',
    `Total Transaksi: ${totalOrders.toLocaleString('id-ID')} order   |   Total Omzet: ${formatRupiah(totalRevenue)}`
  );

  autoTable(doc, {
    startY: 43,
    head: [['Tanggal', 'Cabang', 'Order', 'Total Omzet', 'Rata-rata/Order', 'Catatan']],
    body: sales.map((row) => {
      const avg = row.total_orders > 0 ? Math.round(row.total_revenue / row.total_orders) : 0;
      return [
        row.sale_date,
        getBranchLabel(branches, row.branch_id),
        row.total_orders.toLocaleString('id-ID'),
        formatRupiah(row.total_revenue),
        formatRupiah(avg),
        row.notes || '-',
      ];
    }),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [152, 80, 31], textColor: 255 },
    alternateRowStyles: { fillColor: [253, 248, 243] },
  });

  doc.save(`laporan-penjualan-nusacloud-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportExecutiveSummaryPDF(
  branches: Branch[],
  inventory: InventoryItem[],
  sales: SalesRecord[]
): void {
  const doc = new jsPDF();
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_revenue), 0);
  const totalOrders = sales.reduce((sum, s) => sum + Number(s.total_orders), 0);
  const criticalItems = inventory.filter((i) => i.stock <= i.min_stock);

  writePdfHeader(
    doc,
    'Executive Summary Operasional Cloud (NusaCloud Ops)',
    `Cabang Aktif: ${branches.filter((b) => b.status === 'active').length}/${branches.length}   |   Omzet: ${formatRupiah(totalRevenue)}   |   Stok Kritis: ${criticalItems.length} item`
  );

  autoTable(doc, {
    startY: 43,
    head: [['Ringkasan Performa Cabang', 'Kota', 'Manager', 'Total Order', 'Total Omzet']],
    body: branches.map((b) => {
      const branchSales = sales.filter((s) => s.branch_id === b.id);
      const orders = branchSales.reduce((sum, s) => sum + Number(s.total_orders), 0);
      const rev = branchSales.reduce((sum, s) => sum + Number(s.total_revenue), 0);
      return [`${b.code} - ${b.name}`, b.city, b.manager_name, orders.toLocaleString('id-ID'), formatRupiah(rev)];
    }),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [152, 80, 31], textColor: 255 },
  });

  const nextY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 100;

  autoTable(doc, {
    startY: nextY + 10,
    head: [['Daftar Stok Kritis', 'Cabang', 'Sisa Stok', 'Min. Stok']],
    body:
      criticalItems.length > 0
        ? criticalItems.map((item) => [
            `${item.sku} - ${item.name}`,
            getBranchLabel(branches, item.branch_id),
            `${item.stock} ${item.unit}`,
            `${item.min_stock} ${item.unit}`,
          ])
        : [['Seluruh stok aman di semua cabang', '-', '-', '-']],
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [185, 28, 28], textColor: 255 },
  });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Total Keseluruhan Transaksi: ${totalOrders.toLocaleString('id-ID')} order`, 14, 286);

  doc.save(`executive-summary-nusacloud-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportSalesToExcel(sales: SalesRecord[], branches: Branch[]): void {
  const rows = sales.map((row) => ({
    Tanggal: row.sale_date,
    Cabang: getBranchLabel(branches, row.branch_id),
    'Total Order': row.total_orders,
    'Total Omzet (Rp)': row.total_revenue,
    'Rata-rata Order (Rp)':
      row.total_orders > 0 ? Math.round(row.total_revenue / row.total_orders) : 0,
    Catatan: row.notes || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Penjualan Cabang');
  XLSX.writeFile(
    workbook,
    `laporan-penjualan-nusacloud-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportInventoryToPDF(inventory: InventoryItem[], branches: Branch[]): void {
  const doc = new jsPDF();
  const criticalCount = inventory.filter((i) => i.stock <= i.min_stock).length;

  writePdfHeader(
    doc,
    'Laporan Status Stok & Bahan Baku Multi-Cabang (NusaCloud Ops)',
    `Total Item: ${inventory.length}   |   Stok Kritis: ${criticalCount}`
  );

  autoTable(doc, {
    startY: 43,
    head: [['SKU', 'Nama Bahan/Produk', 'Cabang', 'Kategori', 'Stok', 'Min. Stok', 'Status']],
    body: inventory.map((item) => [
      item.sku,
      item.name,
      getBranchLabel(branches, item.branch_id),
      item.category,
      `${item.stock} ${item.unit}`,
      `${item.min_stock} ${item.unit}`,
      item.stock <= item.min_stock ? 'KRITIS' : 'AMAN',
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [152, 80, 31], textColor: 255 },
    alternateRowStyles: { fillColor: [253, 248, 243] },
  });

  doc.save(`laporan-stok-nusacloud-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportInventoryToExcel(inventory: InventoryItem[], branches: Branch[]): void {
  const rows = inventory.map((item) => ({
    SKU: item.sku,
    'Nama Item': item.name,
    Cabang: getBranchLabel(branches, item.branch_id),
    Kategori: item.category,
    Stok: item.stock,
    'Stok Minimum': item.min_stock,
    Satuan: item.unit,
    Status: item.stock <= item.min_stock ? 'KRITIS' : 'AMAN',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Stok Cabang');
  XLSX.writeFile(
    workbook,
    `laporan-stok-nusacloud-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}
