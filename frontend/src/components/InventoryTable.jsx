import { Eye, Minus, Pencil, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/currency";
import { formatDate } from "../utils/date";

export const getStockStatus = (remaining) => {
  const value = Number(remaining);
  if (value === 0) return { label: "Out of Stock", className: "stock-out" };
  if (value <= 5) return { label: "Low Stock", className: "stock-low" };
  return { label: "In Stock", className: "stock-good" };
};

const Profit = ({ value }) => {
  const amount = Number(value);
  const Icon = amount > 0 ? TrendingUp : amount < 0 ? TrendingDown : Minus;
  return <span className={`profit ${amount > 0 ? "positive" : amount < 0 ? "negative" : "neutral"}`}>
    <Icon size={13}/>{amount > 0 ? "+ " : amount < 0 ? "- " : ""}{formatCurrency(Math.abs(amount))}
  </span>;
};

const RowActions = ({ record, onView, onDelete }) => <div className="actions">
  <button className="icon-btn view" aria-label={`View ${record.product}`} title="View" onClick={() => onView(record)}><Eye size={16}/></button>
  <Link className="icon-btn edit" aria-label={`Edit ${record.product}`} title="Edit" to={`/records/${record.id}/edit`}><Pencil size={16}/></Link>
  <button className="icon-btn delete" aria-label={`Delete ${record.product}`} title="Delete" onClick={() => onDelete(record)}><Trash2 size={16}/></button>
</div>;

export default function InventoryTable({ records, onView, onDelete }) {
  return <>
    <div className="table-scroll"><table className="inventory-table">
      <thead><tr>{["Date","Product","Category","Buying Price","Qty Bought","Selling Price","Qty Sold","Qty Remaining","Total Cost","Revenue","Profit","Actions"].map(header=><th key={header}>{header}</th>)}</tr></thead>
      <tbody>{records.map(record => {
        const stock = getStockStatus(record.qty_remaining);
        return <tr key={record.id}>
          <td className="date-cell">{formatDate(record.date)}</td>
          <td className="product-cell">{record.product}</td>
          <td>{record.category}</td>
          <td className="money">{formatCurrency(record.buying_price)}</td><td className="quantity">{record.qty_bought}</td>
          <td className="money">{formatCurrency(record.selling_price)}</td><td className="quantity">{record.qty_sold}</td>
          <td className="quantity"><strong>{record.qty_remaining}</strong><span className={`stock-badge ${stock.className}`}>{stock.label}</span></td>
          <td className="money">{formatCurrency(record.total_cost)}</td><td className="money">{formatCurrency(record.revenue)}</td>
          <td className="money"><Profit value={record.profit}/></td><td><RowActions record={record} onView={onView} onDelete={onDelete}/></td>
        </tr>;
      })}</tbody>
    </table></div>
    <div className="record-card-list">{records.map(record => {
      const stock=getStockStatus(record.qty_remaining);
      return <article className="record-card" key={record.id}>
        <div className="record-card-head"><div><strong>{record.product}</strong><span>{record.category} · {formatDate(record.date)}</span></div><span className={`stock-badge ${stock.className}`}>{stock.label}</span></div>
        <div className="record-card-stats"><div><span>Remaining</span><strong>{record.qty_remaining}</strong></div><div><span>Revenue</span><strong>{formatCurrency(record.revenue)}</strong></div><div><span>Profit</span><Profit value={record.profit}/></div></div>
        <RowActions record={record} onView={onView} onDelete={onDelete}/>
      </article>;
    })}</div>
  </>;
}
