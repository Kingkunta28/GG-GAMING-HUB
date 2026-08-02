import { formatCurrency } from "./currency";

export async function exportInventoryPdf(records, summary) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(18);
  doc.text("GG Gaming Hub Inventory", 14, 16);
  doc.setFontSize(9);
  doc.text(`Generated offline: ${new Date().toLocaleString()}`, 14, 22);
  autoTable(doc, {
    startY: 28,
    head: [["Date", "Product", "Category", "Bought", "Sold", "Remaining", "Revenue", "Profit"]],
    body: records.map((r) => [r.date, r.product, r.category, r.qty_bought, r.qty_sold, r.qty_remaining, formatCurrency(r.revenue), formatCurrency(r.profit)]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [9, 14, 27] },
  });
  const y = doc.lastAutoTable.finalY + 9;
  doc.text(`Investment: ${formatCurrency(summary.total_investment)}   Revenue: ${formatCurrency(summary.total_revenue)}   Profit: ${formatCurrency(summary.total_profit)}`, 14, y);
  doc.save(`GG_Gaming_Hub_Inventory_${new Date().toISOString().slice(0, 10)}.pdf`);
}
