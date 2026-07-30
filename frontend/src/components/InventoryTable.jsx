import { Edit3, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/currency";

const dateText = (date) =>
  new Intl.DateTimeFormat("en-TZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
export default function InventoryTable({ records, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {[
              "Date",
              "Product",
              "Buying Price",
              "Qty Bought",
              "Selling Price",
              "Qty Sold",
              "Remaining",
              "Total Cost",
              "Revenue",
              "Profit",
              "Actions",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id}>
              <td className="nowrap">{dateText(r.date)}</td>
              <td>
                <strong>{r.product}</strong>
              </td>
              <td>{formatCurrency(r.buying_price)}</td>
              <td>{r.qty_bought}</td>
              <td>{formatCurrency(r.selling_price)}</td>
              <td>{r.qty_sold}</td>
              <td>
                <span className="qty-pill">{r.qty_remaining}</span>
              </td>
              <td>{formatCurrency(r.total_cost)}</td>
              <td>{formatCurrency(r.revenue)}</td>
              <td
                className={
                  Number(r.profit) > 0
                    ? "positive"
                    : Number(r.profit) < 0
                      ? "negative"
                      : ""
                }
              >
                <strong>{formatCurrency(r.profit)}</strong>
              </td>
              <td>
                <div className="actions">
                  <Link
                    className="icon-btn edit"
                    title="Edit"
                    to={`/records/${r.id}/edit`}
                  >
                    <Edit3 size={16} />
                  </Link>
                  <button
                    className="icon-btn delete"
                    title="Delete"
                    onClick={() => onDelete(r)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
