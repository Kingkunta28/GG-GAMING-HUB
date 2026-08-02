import { Pencil, X } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/currency";
import { formatDate, formatDateTime } from "../utils/date";
import { getStockStatus } from "./InventoryTable";

export default function RecordModal({ record, onClose }) {
  useEffect(() => {
    const close = event => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);
  if (!record) return null;
  const stock = getStockStatus(record.qty_remaining);
  const fields = [
    ["Date", formatDate(record.date)], ["Category", record.category], ["Buying Price", formatCurrency(record.buying_price)],
    ["Quantity Bought", record.qty_bought], ["Selling Price", formatCurrency(record.selling_price)],
    ["Quantity Sold", record.qty_sold], ["Quantity Remaining", record.qty_remaining],
    ["Total Cost", formatCurrency(record.total_cost)], ["Revenue", formatCurrency(record.revenue)],
    ["Created At", formatDateTime(record.created_at)], ["Updated At", formatDateTime(record.updated_at)],
  ];
  return <div className="modal-overlay" role="presentation" onMouseDown={event => event.target===event.currentTarget&&onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="record-title">
      <header className="modal-header"><div><span className={`stock-badge ${stock.className}`}>{stock.label}</span><h2 id="record-title">{record.product}</h2><p>Complete inventory record details</p></div><button className="icon-btn ghost" aria-label="Close details" onClick={onClose}><X/></button></header>
      <div className="detail-grid">{fields.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className={`profit-panel ${Number(record.profit)>0?"good":Number(record.profit)<0?"bad":""}`}><span>Net Profit</span><strong>{formatCurrency(record.profit)}</strong></div>
      <footer className="modal-actions"><button className="btn secondary" onClick={onClose}>Close</button><Link className="btn primary" to={`/records/${record.id}/edit`}><Pencil size={16}/>Edit Record</Link></footer>
    </section>
  </div>;
}
